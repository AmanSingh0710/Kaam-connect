const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const LabourProfile = require('../models/LabourProfile');
const IdentityVerification = require('../models/IdentityVerification');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const Wallet = require('../models/Wallet');
const Category = require('../models/Category');
const Complaint = require('../models/Complaint');
const Review = require('../models/Review');
const PlatformSettings = require('../models/PlatformSettings');
const AccountDeletionRequest = require('../models/AccountDeletionRequest');
const { PRIVATE_DOC_DIR } = require('../config/privateStorage');
const { refundCommissionForBooking } = require('../services/commissionService');
const {
  processDeletionRequest,
  reviewDeletionRequest,
} = require('../services/accountDeletionService');
const env = require('../config/env');
const { decryptDocument, isEncryptedDocument } = require('../utils/documentEncryption');

async function getDashboardStats(_req, res, next) {
  try {
    const [
      totalCustomers,
      totalLabourers,
      pendingVerifications,
      approvedLabourers,
      rejectedLabourers,
      totalBookings,
      confirmedBookings,
      completedBookings,
      cancelledBookings,
      commissionAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'labour' }),
      IdentityVerification.countDocuments({ verificationStatus: 'pending' }),
      LabourProfile.countDocuments({ identityVerificationStatus: 'approved' }),
      LabourProfile.countDocuments({ identityVerificationStatus: 'rejected' }),
      Booking.countDocuments(),
      Booking.countDocuments({ bookingStatus: { $in: ['confirmed', 'in_progress'] } }),
      Booking.countDocuments({ bookingStatus: 'completed' }),
      Booking.countDocuments({ bookingStatus: 'cancelled' }),
      Transaction.aggregate([
        { $match: { transactionType: 'booking_commission', status: 'completed' } },
        { $group: { _id: null, totalCollected: { $sum: { $abs: '$amount' } }, count: { $sum: 1 } } },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        totalCustomers,
        totalLabourers,
        pendingVerifications,
        approvedLabourers,
        rejectedLabourers,
        totalBookings,
        confirmedBookings,
        completedBookings,
        cancelledBookings,
        totalCommissionCollectedInr: commissionAgg[0]?.totalCollected || 0,
        totalCommissionTransactions: commissionAgg[0]?.count || 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listPendingVerifications(_req, res, next) {
  try {
    const items = await IdentityVerification.find({ verificationStatus: 'pending' }).populate('labourId', 'name phone createdAt').sort({ createdAt: -1 }).lean();
    res.json({ success: true, verifications: items });
  } catch (err) { next(err); }
}


async function streamVerificationDocument(req, res, next) {
  try {
    const record = await IdentityVerification.findById(req.params.id).select('+secureDocumentReference').lean();
    if (!record || !record.secureDocumentReference) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }
    const safePath = path.join(PRIVATE_DOC_DIR, path.basename(record.secureDocumentReference));
    if (!fs.existsSync(safePath)) {
      return res.status(404).json({ success: false, message: 'Document file missing' });
    }
    const document = await fs.promises.readFile(safePath);

    if (isEncryptedDocument(document)) {
      if (!env.documentEncryptionKey) {
        return res.status(503).json({
          success: false,
          message: 'Document encryption key is unavailable',
        });
      }

      try {
        const plaintext = decryptDocument(document, env.documentEncryptionKey);
        const extension = path.extname(safePath).toLowerCase();
        const contentType =
          extension === '.pdf'
            ? 'application/pdf'
            : extension === '.png'
              ? 'image/png'
              : 'image/jpeg';
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'private, no-store');
        return res.send(plaintext);
      } catch (error) {
        return res.status(500).json({
          success: false,
          message: 'Unable to decrypt identity document',
        });
      }
    }

    // Existing documents remain readable until a deliberate migration is approved.
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(safePath);
  } catch (err) {
    next(err);
  }
}

async function reviewVerification(req, res, next) {
  try {
    const { decision, rejectionReason } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decision must be approved or rejected' });
    }

    const verification = await IdentityVerification.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          verificationStatus: decision,
          rejectionReason: decision === 'rejected' ? rejectionReason || 'Document unclear' : '',
          reviewedBy: req.user._id,
          reviewedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );
    if (!verification) {
      return res.status(404).json({ success: false, message: 'Verification record not found' });
    }

    await LabourProfile.findOneAndUpdate(
      { userId: verification.labourId },
      { $set: { identityVerificationStatus: decision, isApproved: decision === 'approved' } }
    );

    res.json({ success: true, verification });
  } catch (err) {
    next(err);
  }
}

async function toggleUserSuspension(req, res, next) {
  try {
    const { isSuspended, suspensionReason } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: { isSuspended: Boolean(isSuspended), suspensionReason: suspensionReason || '' } },
      { returnDocument: 'after' }
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

async function listTransactions(req, res, next) {
  try {
    const { type } = req.query;
    const filter = type ? { transactionType: type } : {};
    const transactions = await Transaction.find(filter)
      .populate('userId', 'name phone role')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, transactions });
  } catch (err) {
    next(err);
  }
}

async function resolveDispute(req, res, next) {
  try {
    const { status, resolutionNotes, refundCommission } = req.body;
    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status,
          resolutionNotes,
          refundCommission: Boolean(refundCommission),
          resolvedBy: req.user._id,
          resolvedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );
    if (!complaint) return res.status(404).json({ success: false, message: 'Dispute not found' });

    if (refundCommission) {
      await refundCommissionForBooking({
        bookingId: complaint.bookingId,
        reason: `Dispute resolved: ${resolutionNotes || 'Commission refunded by admin'}`,
      });
    }

    res.json({ success: true, complaint });
  } catch (err) {
    next(err);
  }
}

async function getPlatformSettings(req, res, next) {
  try {
    let settings = await PlatformSettings.findOne({ singletonKey: 'GLOBAL' }).lean();

    if (!settings) {
      settings = {
        commissionAmountInr: 10,
        commissionPayer: 'customer',
        allowNegativeWallet: false,
      };
    }

    res.json({
      success: true,
      settings,
    });
  } catch (err) {
    next(err);
  }
}

async function updatePlatformSettings(req, res, next) {
  try {
    const { commissionAmountInr, commissionPayer, allowNegativeWallet } = req.body;
    if (commissionPayer !== undefined && commissionPayer !== 'customer') {
      return res.status(400).json({
        success: false,
        message: 'Commission payer must be customer',
      });
    }
    const settings = await PlatformSettings.findOneAndUpdate(
      { singletonKey: 'GLOBAL' },
      {
        $set: {
          ...(commissionAmountInr !== undefined ? { commissionAmountInr: Number(commissionAmountInr) } : {}),
          ...(commissionPayer ? { commissionPayer } : {}),
          ...(allowNegativeWallet !== undefined ? { allowNegativeWallet: Boolean(allowNegativeWallet) } : {}),
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    res.json({ success: true, settings });
  } catch (err) {
    next(err);
  }
}

async function manageCategories(req, res, next) {
  try {
    if (req.method === 'GET') {
      const categories = await Category.find().sort({ name: 1 }).lean();
      return res.json({ success: true, categories });
    }
    const category = await Category.create(req.body);
    res.status(201).json({ success: true, category });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const filter = req.query.role ? { role: req.query.role } : {};
    const users = await User.find(filter).sort({ createdAt: -1 }).lean();
    const wallets = await Wallet.find().lean();
    const walletMap = Object.fromEntries(wallets.map((w) => [w.userId.toString(), w.balance]));
    res.json({
      success: true,
      users: users.map((u) => ({ ...u, walletBalance: walletMap[u._id.toString()] ?? 0 })),
    });
  } catch (err) {
    next(err);
  }
}

async function listAllBookings(_req, res, next) {
  try {
    const bookings = await Booking.find()
      .populate('customerId', 'name phone')
      .populate('labourId', 'name phone')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    res.json({ success: true, bookings });
  } catch (err) {
    next(err);
  }
}

async function listReviews(_req, res, next) {
  try {
    const reviews = await Review.find()
      .populate('customerId', 'name')
      .populate('labourId', 'name')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, reviews });
  } catch (err) {
    next(err);
  }
}

async function listAccountDeletionRequests(req, res, next) {
  try {
    const allowedStatuses = new Set([
      'pending',
      'under_review',
      'processing',
      'cancelled',
      'completed',
      'rejected',
    ]);
    const status = req.query.status || '';
    if (status && !allowedStatuses.has(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account deletion request status',
      });
    }

    const filter = status
      ? { status }
      : { status: { $in: ['pending', 'under_review', 'processing'] } };
    const requests = await AccountDeletionRequest.find(filter)
      .select('+adminNote')
      .populate('userId', 'name phone role')
      .sort({ requestedAt: -1 })
      .limit(200)
      .lean();

    return res.json({ success: true, requests });
  } catch (err) {
    next(err);
  }
}

async function reviewAccountDeletionRequest(req, res, next) {
  try {
    const request = await reviewDeletionRequest({
      requestId: req.params.id,
      adminId: req.user._id,
      action: req.body.action,
      note: req.body.note || '',
    });
    return res.json({ success: true, request });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    return next(err);
  }
}

async function processAccountDeletionRequest(req, res, next) {
  try {
    const result = await processDeletionRequest({
      requestId: req.params.id,
      adminId: req.user._id,
    });
    return res.json({
      success: true,
      request: result.request,
      idempotentReplay: result.idempotentReplay,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
        ...(err.blockers ? { blockers: err.blockers } : {}),
      });
    }
    return next(err);
  }
}

module.exports = {
  getDashboardStats,
  listPendingVerifications,
  streamVerificationDocument,
  reviewVerification,
  toggleUserSuspension,
  listTransactions,
  resolveDispute,
  getPlatformSettings,
  updatePlatformSettings,
  manageCategories,
  listUsers,
  listAllBookings,
  listReviews,
  listAccountDeletionRequests,
  reviewAccountDeletionRequest,
  processAccountDeletionRequest,
};
