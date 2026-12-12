const mongoose = require('mongoose');

const accountDeletionRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['customer', 'labour'],
      required: true,
    },
    reason: {
      type: String,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: [
        'pending',
        'under_review',
        'cancelled',
        'completed',
        'rejected',
      ],
      default: 'pending',
      index: true,
    },
    requestedAt: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    processedAt: {
      type: Date,
      default: null,
    },
    activeRequestKey: {
      type: String,
      unique: true,
      sparse: true,
    },
    adminNote: {
      type: String,
      maxlength: 1000,
      default: '',
      select: false,
    },
  },
  { timestamps: true }
);

accountDeletionRequestSchema.index({ userId: 1, requestedAt: -1 });

module.exports = mongoose.model(
  'AccountDeletionRequest',
  accountDeletionRequestSchema
);