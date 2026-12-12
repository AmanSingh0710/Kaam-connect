
const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    labourId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
    },

    razorpayPaymentId: {
      type: String,
      default: undefined,
    },

    workerAmount: {
      type: Number,
      required: true,
      min: 1,
    },

    platformFee: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      default: 'INR',
      enum: ['INR'],
    },

    status: {
      type: String,
      enum: [
        'created',
        'authorized',
        'captured',
        'failed',
        'refunded',
        'partially_refunded',
      ],
      default: 'created',
      index: true,
    },

    transferStatus: {
      type: String,
      enum: [
        'not_started',
        'pending',
        'processed',
        'failed',
      ],
      default: 'not_started',
    },

    razorpayTransferId: {
      type: String,
      default: null,
    },

    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index(
  { razorpayPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      razorpayPaymentId: { $type: 'string' },
    },
  }
);

paymentSchema.index({
  bookingId: 1,
  customerId: 1,
  status: 1,
});

module.exports = mongoose.model('Payment', paymentSchema);
