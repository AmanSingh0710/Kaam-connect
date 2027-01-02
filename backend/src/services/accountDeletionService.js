const fs = require('fs/promises');
const path = require('path');

const AccountDeletionRequest = require('../models/AccountDeletionRequest');
const Booking = require('../models/Booking');
const Complaint = require('../models/Complaint');
const CustomerProfile = require('../models/CustomerProfile');
const IdentityVerification = require('../models/IdentityVerification');
const LabourProfile = require('../models/LabourProfile');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const { PRIVATE_DOC_DIR } = require('../config/privateStorage');

const ACTIVE_BOOKING_STATUSES = [
  'pending',
  'accepted',
  'confirmed',
  'in_progress',
  'disputed',
];
const PROCESSING_LEASE_MS = 15 * 60 * 1000;

function deletionError(statusCode, message, blockers) {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (blockers) error.blockers = blockers;
  return error;
}

async function removeFileIfPresent(filePath) {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

async function removeProfileImage(user) {
  const profileImage = user.profileImage;
  if (!profileImage) return;

  const localMatch = String(profileImage).match(/\/?uploads\/profiles\/([^/?#]+)$/);
  if (localMatch) {
    const uploadDir = path.resolve(__dirname, '../../uploads/profiles');
    const filePath = path.resolve(uploadDir, path.basename(localMatch[1]));
    if (path.dirname(filePath) !== uploadDir) {
      throw new Error('Profile image path is invalid');
    }
    await removeFileIfPresent(filePath);
    return;
  }

  if (!/^https:\/\/res\.cloudinary\.com\//i.test(String(profileImage))) {
    throw new Error('Profile image storage is not supported for automated deletion');
  }

  const cloudinary = require('../config/cloudinary');
  const publicIds = [
    `kaamconnect/${user.role}-profiles/user_${user._id}`,
  ];

  for (const publicId of publicIds) {
    const result = await cloudinary.uploader.destroy(publicId, {
      invalidate: true,
      resource_type: 'image',
    });
    if (!['ok', 'not found'].includes(result.result)) {
      throw new Error('Cloudinary profile image deletion failed');
    }
  }
}

async function removeIdentityDocument(userId) {
  const identity = await IdentityVerification.findOne({ labourId: userId })
    .select('+secureDocumentReference')
    .lean();

  if (identity?.secureDocumentReference) {
    await removeFileIfPresent(
      path.join(PRIVATE_DOC_DIR, path.basename(identity.secureDocumentReference))
    );
  }

  await IdentityVerification.deleteOne({ labourId: userId });
}

async function findDeletionBlockers(userId) {
  const [activeBooking, pendingPayment, openDispute, wallet] = await Promise.all([
    Booking.exists({
      $or: [
        { customerId: userId, bookingStatus: { $in: ACTIVE_BOOKING_STATUSES } },
        { labourId: userId, bookingStatus: { $in: ACTIVE_BOOKING_STATUSES } },
      ],
    }),
    Payment.exists({
      $or: [{ customerId: userId }, { labourId: userId }],
      status: { $in: ['created', 'authorized'] },
    }),
    Complaint.exists({
      $or: [{ raisedBy: userId }, { againstUser: userId }],
      status: { $in: ['open', 'investigating'] },
    }),
    Wallet.findOne({ userId }).select('balance').lean(),
  ]);

  return [
    activeBooking && 'active_booking',
    pendingPayment && 'pending_payment',
    openDispute && 'open_dispute',
    wallet && wallet.balance > 0 && 'nonzero_wallet_balance',
  ].filter(Boolean);
}

async function setRequestStatus(requestId, status, adminId, action, note) {
  return AccountDeletionRequest.findOneAndUpdate(
    { _id: requestId },
    {
      $set: { status, adminNote: note || '' },
      $unset: { processingStartedAt: 1 },
      $push: {
        auditTrail: {
          actorId: adminId,
          action,
          note: note || '',
          at: new Date(),
        },
      },
    },
    { returnDocument: 'after' }
  );
}

async function reviewDeletionRequest({ requestId, adminId, action, note = '' }) {
  if (!['under_review', 'rejected'].includes(action)) {
    throw deletionError(400, 'Unsupported account deletion review action');
  }

  const request = await AccountDeletionRequest.findOneAndUpdate(
    { _id: requestId, status: 'pending' },
    {
      $set: {
        status: action,
        adminNote: note,
        ...(action === 'rejected' ? { processedAt: new Date() } : {}),
        ...(action === 'under_review' ? { processingStartedAt: null } : {}),
      },
      ...(action === 'rejected'
        ? { $unset: { activeRequestKey: 1, processingStartedAt: 1 } }
        : {}),
      $push: {
        auditTrail: {
          actorId: adminId,
          action: action === 'rejected' ? 'rejected' : 'reviewed',
          note,
          at: new Date(),
        },
      },
    },
    { returnDocument: 'after', runValidators: true }
  );

  if (!request) {
    throw deletionError(409, 'Only pending deletion requests can be reviewed');
  }
  return request;
}

async function processDeletionRequest({ requestId, adminId }) {
  const existing = await AccountDeletionRequest.findById(requestId);
  if (!existing) throw deletionError(404, 'Account deletion request not found');
  if (existing.status === 'completed') {
    return { request: existing, idempotentReplay: true };
  }

  const staleProcessingBefore = new Date(Date.now() - PROCESSING_LEASE_MS);
  const request = await AccountDeletionRequest.findOneAndUpdate(
    {
      _id: requestId,
      $or: [
        { status: { $in: ['pending', 'under_review'] } },
        { status: 'processing', processingStartedAt: { $lt: staleProcessingBefore } },
        { status: 'processing', processingStartedAt: null },
      ],
    },
    {
      $set: {
        status: 'processing',
        adminNote: '',
        processingStartedAt: new Date(),
      },
      $push: {
        auditTrail: {
          actorId: adminId,
          action: 'processing_started',
          at: new Date(),
        },
      },
    },
    { returnDocument: 'after' }
  );
  if (!request) {
    throw deletionError(409, 'Deletion request is not available for processing');
  }

  let user;
  try {
    user = await User.findById(request.userId);
  } catch (error) {
    await setRequestStatus(
      request._id,
      'under_review',
      adminId,
      'processing_failed',
      'Account lookup failed; retry after resolving the service issue'
    );
    throw error;
  }
  if (!user || user.role !== request.role || !['customer', 'labour'].includes(user.role)) {
    await setRequestStatus(
      request._id,
      'under_review',
      adminId,
      'processing_failed',
      'Account identity could not be verified'
    );
    throw deletionError(409, 'Account identity could not be verified');
  }

  const wasActive = user.isActive;
  let deactivated;
  try {
    deactivated = await User.findOneAndUpdate(
      { _id: user._id, role: request.role },
      { $set: { isActive: false } },
      { returnDocument: 'after' }
    );
  } catch (error) {
    await setRequestStatus(
      request._id,
      'under_review',
      adminId,
      'processing_failed',
      'Account could not be deactivated safely'
    );
    throw error;
  }
  if (!deactivated) {
    await setRequestStatus(
      request._id,
      'under_review',
      adminId,
      'processing_failed',
      'Account could not be deactivated safely'
    );
    throw deletionError(409, 'Account could not be deactivated safely');
  }

  let blockers;
  try {
    blockers = await findDeletionBlockers(user._id);
  } catch (error) {
    await User.updateOne({ _id: user._id }, { $set: { isActive: wasActive } });
    await setRequestStatus(
      request._id,
      'under_review',
      adminId,
      'processing_failed',
      'Safety checks failed; retry after resolving the service issue'
    );
    throw error;
  }
  if (blockers.length) {
    await User.updateOne({ _id: user._id }, { $set: { isActive: wasActive } });
    const note = `Processing blocked: ${blockers.join(', ')}`;
    await AccountDeletionRequest.findOneAndUpdate(
      { _id: request._id, status: 'processing' },
      {
        $set: { status: 'under_review', adminNote: note },
        $unset: { processingStartedAt: 1 },
        $push: {
          auditTrail: {
            actorId: adminId,
            action: 'processing_blocked',
            note,
            at: new Date(),
          },
        },
      }
    );
    throw deletionError(409, 'Account deletion is blocked by active records', blockers);
  }

  try {
    await removeProfileImage(user);
    await removeIdentityDocument(user._id);

    await Promise.all([
      CustomerProfile.deleteOne({ userId: user._id }),
      LabourProfile.deleteOne({ userId: user._id }),
      Review.updateMany(
        { customerId: user._id },
        { $set: { comment: '' } }
      ),
      user.role === 'customer'
        ? Booking.updateMany(
            { customerId: user._id },
            {
              $set: {
                workAddress: '[redacted]',
                jobDescription: '[redacted]',
              },
              $unset: { workCoordinates: 1 },
            }
          )
        : Promise.resolve(),
    ]);

    const deletedPhone = `deleted_${user._id.toString()}`;
    const userUpdateResult = await User.updateOne(
      { _id: user._id, role: request.role },
      {
        $set: {
          name: 'Deleted KaamConnect account',
          phone: deletedPhone,
          profileImage: '',
          preferredLanguage: 'en',
          fcmTokens: [],
          isPhoneVerified: false,
          isActive: false,
          isSuspended: true,
          suspensionReason: 'Account deleted',
        },
        $unset: {
          email: 1,
          passwordHash: 1,
          loginOtpHash: 1,
          loginOtpExpiresAt: 1,
          loginOtpAttempts: 1,
        },
      }
    );

    if (userUpdateResult.matchedCount === 0) {
      throw new Error('Account could not be anonymized');
    }

    const completed = await AccountDeletionRequest.findOneAndUpdate(
      { _id: request._id, status: 'processing' },
      {
        $set: {
          status: 'completed',
          processedAt: new Date(),
          adminNote: 'Account data anonymized; financial and audit records retained',
        },
        $unset: { activeRequestKey: 1 },
        $push: {
          auditTrail: {
            actorId: adminId,
            action: 'completed',
            note: 'Account data anonymized; financial and audit records retained',
            at: new Date(),
          },
        },
      },
      { returnDocument: 'after' }
    );

    if (!completed) {
      throw new Error('Deletion request completion state could not be saved');
    }

    return { request: completed, idempotentReplay: false };
  } catch (error) {
    await setRequestStatus(
      request._id,
      'under_review',
      adminId,
      'processing_failed',
      'Processing failed; retry after resolving the reported issue'
    );
    error.statusCode = error.statusCode || 503;
    throw error;
  }
}

module.exports = {
  processDeletionRequest,
  reviewDeletionRequest,
};
