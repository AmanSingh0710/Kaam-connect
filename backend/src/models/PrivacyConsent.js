const mongoose = require('mongoose');

const privacyConsentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    documentType: {
      type: String,
      enum: ['privacy_policy', 'terms'],
      required: true,
    },
    version: {
      type: String,
      required: true,
      trim: true,
    },
    accepted: {
      type: Boolean,
      required: true,
      validate: {
        validator: value => value === true,
        message: 'Consent must be explicitly accepted',
      },
    },
    acceptedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    userAgent: {
      type: String,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

privacyConsentSchema.index(
  { userId: 1, documentType: 1, version: 1 },
  { unique: true }
);

module.exports = mongoose.model('PrivacyConsent', privacyConsentSchema);