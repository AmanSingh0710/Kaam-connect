const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    labourId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: { type: String, required: true },
    bookingDate: { type: String, required: true },
    startTime: { type: String, required: true },
    duration: { type: Number, required: true, min: 1 },
    rateType: { type: String, enum: ['hourly', 'daily'], required: true },
    agreedRate: { type: Number, required: true, min: 1 },
    estimatedTotal: { type: Number, required: true, min: 1 },
    platformFeeInr: { type: Number, default: 10, min: 0 },
    commissionPayer: { type: String, enum: ['labour', 'customer'], default: 'customer' },
    workAddress: { type: String, required: true, trim: true },
    workCoordinates: {
      type: { type: String, enum: ['Point'], default: undefined },
      coordinates: {
        type: [Number],
        default: undefined,
        validate: {
          validator: value =>
            Array.isArray(value) &&
            value.length === 2 &&
            value[0] >= -180 &&
            value[0] <= 180 &&
            value[1] >= -90 &&
            value[1] <= 90,
        },
      },
    },
    jobDescription: { type: String, required: true, trim: true, maxlength: 1000 },
    bookingStatus: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'confirmed', 'in_progress', 'completed', 'cancelled', 'disputed'],
      default: 'pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'payment_pending', 'paid_online', 'paid_cash', 'paid_upi', 'refunded', 'refunded', 'partially_refunded'],
      default: 'unpaid', index: true,
    },
    commissionStatus: {
      type: String,
      enum: ['not_applicable', 'pending', 'charged', 'refunded'],
      default: 'not_applicable',
      index: true,
    },
    commissionTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
    commissionIdempotencyKey: { type: String, unique: true, sparse: true },
    canCall: { type: Boolean, default: false },
    completionOtpHash: { type: String, select: false },
    completionOtpExpiresAt: { type: Date, select: false },
    completionOtpAttempts: { type: Number, default: 0, select: false },
    rejectionReason: { type: String, default: '' },
    cancellationReason: { type: String, default: '' },
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
