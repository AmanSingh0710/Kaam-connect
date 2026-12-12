
const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
      index: true,
    },

    transactionType: {
      type: String,
      enum: [
        'wallet_topup',
        'booking_commission',
        'commission_refund',
        'admin_adjustment',
      ],
      required: true,
      index: true,
    },

    amount: {
      type: Number,
      required: true,
    },

    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
    },

    referenceId: {
      type: String,
      required: true,
      unique: true,
    },

    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
    },

    description: {
      type: String,
      required: true,
    },

    paymentMethod: {
      type: String,
      enum: [
        'wallet',
        'upi',
        'card',
        'admin',
        'razorpay',
      ],
      default: 'wallet',
    },

    status: {
      type: String,
      enum: [
        'pending',
        'completed',
        'failed',
        'reversed',
      ],
      default: 'completed',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Transaction', transactionSchema);
