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
        'processing',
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
    processingStartedAt: {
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
    auditTrail: {
      type: [{
        actorId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        action: {
          type: String,
          required: true,
          enum: [
            'requested',
            'cancelled',
            'reviewed',
            'rejected',
            'processing_started',
            'processing_blocked',
            'processing_failed',
            'completed',
          ],
        },
        note: {
          type: String,
          maxlength: 500,
          default: '',
        },
        at: {
          type: Date,
          default: Date.now,
        },
      }],
      default: [],
    },
  },
  { timestamps: true }
);

accountDeletionRequestSchema.index({ userId: 1, requestedAt: -1 });

module.exports = mongoose.model(
  'AccountDeletionRequest',
  accountDeletionRequestSchema
);