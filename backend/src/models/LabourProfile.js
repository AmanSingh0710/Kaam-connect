
const mongoose = require('mongoose');

const WORKING_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const labourProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },

    skills: {
      type: [{
        type: String,
        trim: true,
        minlength: 2,
        maxlength: 50,
      }],
      required: true,
      validate: {
        validator: (v) =>
          Array.isArray(v) &&
          v.length >= 1 &&
          v.length <= 20 &&
          v.every(Boolean) &&
          new Set(v.map(s => s.toLowerCase())).size === v.length,
        message: 'Provide 1-20 unique valid skills',
      },
    },

    primaryCategory: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50,
      index: true,
    },

    experience: {
      type: Number,
      required: true,
      min: 0,
      max: 60,
    },

    hourlyRate: {
      type: Number,
      required: true,
      min: 50,
      max: 100000,
    },

    dailyRate: {
      type: Number,
      required: true,
      min: 200,
      max: 1000000,
    },

    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },

    dateOfBirth: {
      type: Date,
      required: true,
      validate: {
        validator: value =>
          value instanceof Date &&
          !Number.isNaN(value.getTime()) &&
          value < new Date(),
        message: 'Valid date of birth is required',
      },
    },

    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },

      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: value =>
            Array.isArray(value) &&
            value.length === 2 &&
            Number.isFinite(value[0]) &&
            Number.isFinite(value[1]) &&
            value[0] >= -180 &&
            value[0] <= 180 &&
            value[1] >= -90 &&
            value[1] <= 90,
          message: 'Invalid longitude or latitude',
        },
      },

      address: {
        type: String,
        required: true,
        trim: true,
        maxlength: 250,
      },

      city: {
        type: String,
        trim: true,
        maxlength: 100,
        default: '',
      },

      pincode: {
        type: String,
        trim: true,
        match: [/^$|^\d{6}$/, 'Invalid Indian PIN code'],
        default: '',
      },
    },

    availability: {
      isOnline: {
        type: Boolean,
        default: true,
        index: true,
      },

      workingDays: {
        type: [{
          type: String,
          enum: WORKING_DAYS,
        }],
        default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      },

      startHour: {
        type: String,
        default: '08:00',
        match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid start time'],
      },

      endHour: {
        type: String,
        default: '20:00',
        match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid end time'],
      },
    },

    identityVerificationStatus: {
      type: String,
      enum: ['not_submitted', 'pending', 'approved', 'rejected'],
      default: 'not_submitted',
      index: true,
    },

    isApproved: {
      type: Boolean,
      default: false,
      index: true,
    },

    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },

    completedJobsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  }
);

labourProfileSchema.index({ location: '2dsphere' });

labourProfileSchema.index({
  primaryCategory: 1,
  isApproved: 1,
  'availability.isOnline': 1,
});

labourProfileSchema.index({
  averageRating: -1,
  totalReviews: -1,
});

module.exports = mongoose.model('LabourProfile', labourProfileSchema);
