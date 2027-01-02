const mongoose = require('mongoose');

const identityVerificationSchema = new mongoose.Schema(
  {
    labourId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    documentType: {
      type: String,
      enum: [
        'masked_aadhaar',
        'aadhaar_masked',
        'voter_id',
        'driving_license',
        'pan_card',
        'pan',
        'other',
      ],
      required: true,
    },
    maskedIdLast4: { type: String, required: true, minlength: 4, maxlength: 4 },
    secureDocumentReference: { type: String, required: true, select: false },
    declaredAge18Plus: { type: Boolean, required: true },
    consentAcceptedAt: { type: Date, required: true },
    verificationStatus: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    rejectionReason: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('IdentityVerification', identityVerificationSchema);
