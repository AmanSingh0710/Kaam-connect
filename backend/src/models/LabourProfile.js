const mongoose = require('mongoose');

const labourProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    skills: [{ type: String, required: true, trim: true }],
    primaryCategory: { type: String, required: true, index: true },
    experience: { type: Number, required: true, min: 0, max: 60 },
    hourlyRate: { type: Number, required: true, min: 50 },
    dailyRate: { type: Number, required: true, min: 200 },
    bio: { type: String, maxlength: 500, default: '' },
    dateOfBirth: { type: Date, required: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
      address: { type: String, required: true },
      city: { type: String, default: '' },
      pincode: { type: String, default: '' },
    },
    availability: {
      isOnline: { type: Boolean, default: true, index: true },
      workingDays: [{ type: String, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] }],
      startHour: { type: String, default: '08:00' },
      endHour: { type: String, default: '20:00' },
    },
    identityVerificationStatus: {
      type: String,
      enum: ['not_submitted', 'pending', 'approved', 'rejected'],
      default: 'not_submitted',
      index: true,
    },
    isApproved: { type: Boolean, default: false, index: true },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    completedJobsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

labourProfileSchema.index({ location: '2dsphere' });
labourProfileSchema.index({ primaryCategory: 1, isApproved: 1, 'availability.isOnline': 1 });

module.exports = mongoose.model('LabourProfile', labourProfileSchema);
