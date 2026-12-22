const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const LabourProfile = require('../models/LabourProfile');
const User = require('../models/User');
const env = require('../config/env');
const { confirmBookingWithCommission } = require('../services/commissionService');
const { generateNumericOtp, hashOtp, verifyOtpHash, sendSmsOtp } = require('../services/otpService');
const { notifyUser } = require('../services/notificationService');

async function createBooking(req, res, next) {
  try {
    const { labourId, category, bookingDate, startTime, duration, rateType, workAddress, jobDescription, lat, lng } =
      req.body;

    const labourProfile = await LabourProfile.findOne({ userId: labourId, isApproved: true }).lean();
    if (!labourProfile) {
      return res.status(404).json({ success: false, message: 'Verified labourer not found' });
    }

    const agreedRate = rateType === 'daily' ? labourProfile.dailyRate : labourProfile.hourlyRate;
    const estimatedTotal = agreedRate * Number(duration);

    const booking = await Booking.create({
      customerId: req.user._id,
      labourId,
      category,
      bookingDate,
      startTime,
      duration: Number(duration),
      rateType,
      agreedRate,
      estimatedTotal,
      platformFeeInr: 10,
      workAddress,
      ...(lat !== undefined && lng !== undefined
        ? {
            workCoordinates: {
              type: 'Point',
              coordinates: [Number(lng), Number(lat)],
            },
          }
        : {}),
      jobDescription,
      bookingStatus: 'pending',
      commissionStatus: 'not_applicable',
    });

    const io = req.app.get('io');
    await notifyUser(io, {
      userId: labourId,
      event: 'booking:new_request',
      title: 'New Work Request',
      body: `New ${category} job at ${workAddress} (${duration} ${rateType === 'daily' ? 'day(s)' : 'hr(s)'})`,
      data: { bookingId: booking._id.toString() },
    });

    res.status(201).json({ success: true, booking });
  } catch (err) {
    next(err);
  }
}

async function acceptBooking(req, res, next) {
  try {
    const idempotencyKey = req.headers['x-idempotency-key'] || `comm_${req.params.id}`;
    const result = await confirmBookingWithCommission({
      bookingId: req.params.id,
      labourId: req.user._id,
      idempotencyKey,
    });

    if (!result.idempotentReplay) {
      const io = req.app.get('io');
      await notifyUser(io, {
        userId: result.booking.customerId,
        event: 'booking:confirmed',
        title: 'Booking Confirmed',
        body: 'Your worker accepted the booking. Calling is now enabled.',
        data: { bookingId: result.booking._id.toString() },
      });
    }

    res.json({
      success: true,
      message: result.idempotentReplay
        ? 'Booking already confirmed (duplicate request prevented)'
        : 'Booking confirmed and ₹10 platform fee processed',
      booking: result.booking,
      commissionTransaction: result.transaction,
      walletBalance: result.wallet?.balance,
      idempotentReplay: result.idempotentReplay,
    });
  } catch (err) {
    next(err);
  }
}

async function rejectBooking(req, res, next) {
  try {
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, labourId: req.user._id, bookingStatus: 'pending' },
      {
        $set: {
          bookingStatus: 'rejected',
          commissionStatus: 'not_applicable',
          rejectionReason: req.body.reason || 'Unavailable for requested slot',
        },
      },
      { returnDocument: 'after' }
    );
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Pending booking not found' });
    }

    const io = req.app.get('io');
    await notifyUser(io, {
      userId: booking.customerId,
      event: 'booking:rejected',
      title: 'Booking Declined',
      body: 'The worker declined this request. No commission was charged.',
      data: { bookingId: booking._id.toString() },
    });

    res.json({ success: true, message: 'Booking rejected. No commission charged.', booking });
  } catch (err) {
    next(err);
  }
}

async function cancelBooking(req, res, next) {
  try {
    const activePayment = await Payment.exists({
      bookingId: req.params.id,
      customerId: req.user._id,
      status: { $in: ['created', 'authorized'] },
    });
    if (activePayment) {
      return res.status(409).json({
        success: false,
        message: 'Payment is being processed. Please check payment status before cancelling.',
      });
    }

    const booking = await Booking.findOneAndUpdate(
      {
        _id: req.params.id,
        customerId: req.user._id,
        bookingStatus: { $nin: ['completed', 'cancelled', 'rejected'] },
        paymentStatus: { $nin: ['payment_pending', 'paid_online'] },
      },
      {
        $set: {
          bookingStatus: 'cancelled',
          cancellationReason: req.body.reason || 'Cancelled by customer',
          canCall: false,
        },
      },
      { returnDocument: 'after' }
    );

    if (!booking) {
      const existingBooking = await Booking.exists({
        _id: req.params.id,
        customerId: req.user._id,
      });
      if (!existingBooking) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
      }
      return res.status(409).json({ success: false, message: 'Booking cannot be cancelled in current state' });
    }

    res.json({
      success: true,
      message:
        booking.commissionStatus === 'not_applicable'
          ? 'Booking cancelled before confirmation. Zero commission charged.'
          : 'Booking cancelled.',
      booking,
    });
  } catch (err) {
    next(err);
  }
}

async function startWorkAndGenerateCompletionOtp(req, res, next) {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      labourId: req.user._id,
      bookingStatus: 'confirmed',
    });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Confirmed booking not found' });
    }

    const completionOtp = generateNumericOtp(4);
    booking.bookingStatus = 'in_progress';
    booking.startedAt = new Date();
    booking.completionOtpHash = await hashOtp(completionOtp);
    booking.completionOtpExpiresAt = new Date(Date.now() + env.completionOtpExpiryMinutes * 60 * 1000);
    booking.completionOtpAttempts = 0;
    await booking.save();

    const customer = await User.findById(booking.customerId).lean();
    if (customer) {
      await sendSmsOtp(customer.phone, completionOtp, 'work_completion');
    }

    const io = req.app.get('io');
    await notifyUser(io, {
      userId: booking.customerId,
      event: 'booking:in_progress',
      title: 'Work Started',
      body: `Share completion OTP ${completionOtp} with your worker only after work is done.`,
      data: { bookingId: booking._id.toString(), completionOtp },
    });

    res.json({
      success: true,
      message: 'Work marked in progress and completion OTP sent to customer',
      booking,
    });
  } catch (err) {
    next(err);
  }
}

async function verifyWorkCompletionOtp(req, res, next) {
  try {
    const { otp } = req.body;
    const booking = await Booking.findOne({
      _id: req.params.id,
      labourId: req.user._id,
      bookingStatus: 'in_progress',
    }).select('+completionOtpHash +completionOtpExpiresAt +completionOtpAttempts');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Active in-progress booking not found' });
    }
    if (!booking.completionOtpExpiresAt || booking.completionOtpExpiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'Completion OTP expired' });
    }
    if (booking.completionOtpAttempts >= 5) {
      return res.status(429).json({ success: false, message: 'Maximum OTP verification attempts exceeded' });
    }

    const isValid = await verifyOtpHash(otp, booking.completionOtpHash);
    if (!isValid) {
      booking.completionOtpAttempts += 1;
      await booking.save();
      return res.status(401).json({ success: false, message: 'Invalid completion OTP' });
    }

    booking.bookingStatus = 'completed';
    booking.completedAt = new Date();
    booking.completionOtpHash = undefined;
    booking.completionOtpExpiresAt = undefined;
    booking.canCall = false;
    await booking.save();

    await LabourProfile.findOneAndUpdate({ userId: req.user._id }, { $inc: { completedJobsCount: 1 } });

    const io = req.app.get('io');
    await notifyUser(io, {
      userId: booking.customerId,
      event: 'booking:completed',
      title: 'Work Completed',
      body: 'Your booking is complete. Please rate your worker.',
      data: { bookingId: booking._id.toString() },
    });

    res.json({ success: true, message: 'Work verified and booking completed', booking });
  } catch (err) {
    next(err);
  }
}

async function getPermittedContact(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customerId', 'name phone')
      .populate('labourId', 'name phone')
      .lean();
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    const requesterId = req.user._id.toString();
    const isParticipant =
      booking.customerId._id.toString() === requesterId || booking.labourId._id.toString() === requesterId;
    if (!isParticipant) {
      return res.status(403).json({ success: false, message: 'Not authorized for this booking' });
    }
    if (!booking.canCall || !['confirmed', 'in_progress'].includes(booking.bookingStatus)) {
      return res.status(403).json({
        success: false,
        message: 'Calling is enabled only after booking confirmation and before completion',
      });
    }

    const target =
      booking.customerId._id.toString() === requesterId ? booking.labourId : booking.customerId;
    res.json({ success: true, contact: { name: target.name, phone: target.phone } });
  } catch (err) {
    next(err);
  }
}

async function getMyBookings(req, res, next) {
  try {
    const filter = req.user.role === 'labour' ? { labourId: req.user._id } : { customerId: req.user._id };
    const bookings = await Booking.find(filter)
      .populate('customerId', 'name profileImage')
      .populate('labourId', 'name profileImage')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, bookings });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createBooking,
  acceptBooking,
  rejectBooking,
  cancelBooking,
  startWorkAndGenerateCompletionOtp,
  verifyWorkCompletionOtp,
  getPermittedContact,
  getMyBookings,
};
