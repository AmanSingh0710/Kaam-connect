const mongoose = require('mongoose');

const walletTopupSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amountInr: {
      type: Number,
      required: true,
      min: 10,
      max: 10000,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1000,
    },
    currency: {
      type: String,
      enum: ['INR'],
      default: 'INR',
    },
    paymentMethod: {
      type: String,
      enum: ['upi', 'card'],
      default: 'upi',
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
    },
    razorpayOrderId: {
      type: String,
      unique: true,
      sparse: true,
    },
    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true,
    },
    status: {
      type: String,
      enum: ['creating', 'created', 'authorized', 'captured', 'failed'],
      default: 'creating',
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WalletTopup', walletTopupSchema);
