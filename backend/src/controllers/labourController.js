
const mongoose = require('mongoose');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const LabourProfile = require('../models/LabourProfile');
const IdentityVerification = require('../models/IdentityVerification');
const User = require('../models/User');
const Review = require('../models/Review');
const { PRIVATE_DOC_DIR } = require('../config/privateStorage');
const env = require('../config/env');
const { encryptDocument } = require('../utils/documentEncryption');

const ALLOWED_DOCUMENT_TYPES = [
  'aadhaar_masked',
  'masked_aadhaar',
  'pan',
  'pan_card',
  'voter_id',
  'driving_license',
  'other',
];

function calculateAge(dob) {
  const birth = new Date(dob);
  const now = new Date();

  let age = now.getFullYear() - birth.getFullYear();

  if (
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() &&
      now.getDate() < birth.getDate())
  ) {
    age--;
  }

  return age;
}

function validDate(value) {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date < new Date();
}

function validTime(value) {
  return typeof value === 'string' &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validFileSignature(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer)) return false;

  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    return buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
      );
  }

  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString() === '%PDF-';
  }

  return false;
}

function documentExtension(mimeType) {
  const extensions = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'application/pdf': '.pdf',
  };

  return extensions[mimeType];
}

function parseNumber(value, name, min, max) {
  const number = Number(value);

  if (
    value === undefined ||
    value === null ||
    value === '' ||
    !Number.isFinite(number) ||
    number < min ||
    number > max
  ) {
    throw new Error(`Invalid ${name}`);
  }

  return number;
}

function parseBoolean(value) {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return null;
}

function validWorkingHours(start, end) {
  if (!validTime(start) || !validTime(end)) return false;

  const toMinutes = value => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  };

  return toMinutes(start) < toMinutes(end);
}

async function upsertLabourProfile(req, res, next) {
  try {
    const {
      name,
      skills,
      primaryCategory,
      experience,
      hourlyRate,
      dailyRate,
      bio,
      dateOfBirth,
      longitude,
      latitude,
      address,
      city,
      pincode,
      workingDays,
      startHour = '08:00',
      endHour = '20:00',
    } = req.body;

    if (
      !dateOfBirth ||
      !validDate(dateOfBirth) ||
      calculateAge(dateOfBirth) < 18 ||
      calculateAge(dateOfBirth) > 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid date of birth and minimum age of 18 are required',
      });
    }

    if (!Array.isArray(skills) || skills.length < 1 || skills.length > 20) {
      return res.status(400).json({
        success: false,
        message: 'Provide between 1 and 20 skills',
      });
    }

    const normalizedSkills = [
      ...new Set(
        skills
          .filter(s => typeof s === 'string')
          .map(s => s.trim())
          .filter(s => s.length >= 2 && s.length <= 50)
      ),
    ];

    if (normalizedSkills.length !== skills.length) {
      return res.status(400).json({
        success: false,
        message: 'Skills must be valid and unique',
      });
    }

    if (
      typeof primaryCategory !== 'string' ||
      primaryCategory.trim().length < 2 ||
      primaryCategory.trim().length > 50
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid primary category is required',
      });
    }

    if (
      typeof address !== 'string' ||
      address.trim().length < 5 ||
      address.trim().length > 250
    ) {
      return res.status(400).json({
        success: false,
        message: 'A valid address is required',
      });
    }

    const lng = parseNumber(longitude, 'longitude', -180, 180);
    const lat = parseNumber(latitude, 'latitude', -90, 90);

    const exp = parseNumber(experience, 'experience', 0, 60);
    const hourRate = parseNumber(hourlyRate, 'hourly rate', 50, 100000);
    const dayRate = parseNumber(dailyRate, 'daily rate', 200, 1000000);

    if (!validWorkingHours(startHour, endHour)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid working hours',
      });
    }

    const validDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    const days = workingDays === undefined
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      : workingDays;

    if (
      !Array.isArray(days) ||
      days.some(day => !validDays.includes(day)) ||
      new Set(days).size !== days.length
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid working days',
      });
    }

    if (
      bio !== undefined &&
      (typeof bio !== 'string' || bio.length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Bio must not exceed 500 characters',
      });
    }

    if (
      name !== undefined &&
      (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid name',
      });
    }

    const userId = req.user._id;

    const existing = await LabourProfile.findOne({ userId });

    const profile = await LabourProfile.findOneAndUpdate(
      { userId },
      {
        $set: {
          skills: normalizedSkills,
          primaryCategory: primaryCategory.trim(),
          experience: exp,
          hourlyRate: hourRate,
          dailyRate: dayRate,
          bio: bio === undefined ? (existing?.bio || '') : bio.trim(),
          dateOfBirth: new Date(dateOfBirth),

          location: {
            type: 'Point',
            coordinates: [lng, lat],
            address: address.trim(),
            city: typeof city === 'string' ? city.trim().slice(0, 100) : '',
            pincode: pincode || '',
          },

          availability: {
            isOnline: existing?.availability?.isOnline ?? true,
            workingDays: days,
            startHour,
            endHour,
          },
        },
      },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    if (name !== undefined) {
      await User.findByIdAndUpdate(
        userId,
        { $set: { name: name.trim() } },
        { runValidators: true }
      );
    }

    return res.status(existing ? 200 : 201).json({
      success: true,
      message: existing ? 'Labour profile updated' : 'Labour profile created',
      profile,
    });
  } catch (err) {
    if (err.message.startsWith('Invalid ')) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    next(err);
  }
}

async function submitIdentityDocument(req, res, next) {
  let savedFilePath;

  try {
    const {
      documentType,
      maskedIdLast4,
      declaredAge18Plus,
      consentAccepted,
    } = req.body;

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: 'Identity document is required',
      });
    }

    if (!ALLOWED_DOCUMENT_TYPES.includes(documentType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document type',
      });
    }

    if (
      declaredAge18Plus !== true &&
      declaredAge18Plus !== 'true'
    ) {
      return res.status(400).json({
        success: false,
        message: '18+ eligibility confirmation is required',
      });
    }

    if (
      consentAccepted !== true &&
      consentAccepted !== 'true'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Privacy consent is required',
      });
    }

    if (!/^\d{4}$/.test(String(maskedIdLast4 || ''))) {
      return res.status(400).json({
        success: false,
        message: 'Provide only the last four digits of the masked ID',
      });
    }

    if (!validFileSignature(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'File content does not match an allowed document format',
      });
    }

    const profile = await LabourProfile.findOne({
      userId: req.user._id,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Create your labour profile before submitting identity verification',
      });
    }

    if (profile.identityVerificationStatus === 'approved') {
      return res.status(409).json({
        success: false,
        message: 'Identity verification is already approved',
      });
    }

    const existingVerification = await IdentityVerification.findOne({
      labourId: req.user._id,
    }).lean();

    if (existingVerification?.verificationStatus === 'pending') {
      return res.status(409).json({
        success: false,
        message: 'An identity verification request is already pending',
      });
    }

    const filename =
      crypto.randomUUID() +
      documentExtension(req.file.mimetype);

    savedFilePath = path.join(PRIVATE_DOC_DIR, filename);

    const documentBuffer = encryptDocument(req.file.buffer, env.documentEncryptionKey);
    await fs.writeFile(savedFilePath, documentBuffer, {
      flag: 'wx',
      mode: 0o600,
    });

    const verification = await IdentityVerification.findOneAndUpdate(
      { labourId: req.user._id },
      {
        $set: {
          documentType,
          maskedIdLast4: String(maskedIdLast4),
          secureDocumentReference: filename,
          declaredAge18Plus: true,
          consentAcceptedAt: new Date(),
          verificationStatus: 'pending',
          rejectionReason: '',
        },
      },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    profile.identityVerificationStatus = 'pending';
    profile.isApproved = false;

    await profile.save();

    // Remove the previous document only after the new record is saved.
    if (
      existingVerification?.secureDocumentReference &&
      existingVerification.secureDocumentReference !== filename
    ) {
      const oldName = path.basename(
        existingVerification.secureDocumentReference
      );

      await fs.unlink(path.join(PRIVATE_DOC_DIR, oldName)).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message: 'Identity document submitted for admin review',
      verificationStatus: verification.verificationStatus,
    });
  } catch (err) {
    if (savedFilePath) {
      await fs.unlink(savedFilePath).catch(() => {});
    }

    next(err);
  }
}

async function toggleAvailability(req, res, next) {
  try {
    const isOnline = parseBoolean(req.body.isOnline);

    if (isOnline === null) {
      return res.status(400).json({
        success: false,
        message: 'isOnline must be a boolean',
      });
    }

    const profile = await LabourProfile.findOneAndUpdate(
      { userId: req.user._id },
      {
        $set: {
          'availability.isOnline': isOnline,
        },
      },
      {
        returnDocument: 'after',
        runValidators: true,
      }
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Labour profile not found',
      });
    }

    res.json({
      success: true,
      isOnline: profile.availability.isOnline,
    });
  } catch (err) {
    next(err);
  }
}

async function searchNearbyLabourers(req, res, next) {
  try {
    const {
      lat,
      lng,
      radiusKm = '15',
      category,
      search,
      rateType = 'hourly',
      maxRate,
      minRating,
      onlyAvailable = 'true',
      page = '1',
      limit = '20',
    } = req.query;

    const pageNumber = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 50
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters',
      });
    }

    const hasLat = lat !== undefined && lat !== '';
    const hasLng = lng !== undefined && lng !== '';

    if (hasLat !== hasLng) {
      return res.status(400).json({
        success: false,
        message: 'Both latitude and longitude are required',
      });
    }

    const query = { isApproved: true };

    if (category && category !== 'All') {
      query.$or = [
        { primaryCategory: category },
        { skills: category },
      ];
    }

    if (onlyAvailable !== 'true' && onlyAvailable !== 'false') {
      return res.status(400).json({
        success: false,
        message: 'Invalid onlyAvailable parameter',
      });
    }

    if (onlyAvailable === 'true') {
      query['availability.isOnline'] = true;
    }

    if (maxRate !== undefined) {
      if (!['hourly', 'daily'].includes(rateType)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid rate type',
        });
      }

      query[rateType === 'daily' ? 'dailyRate' : 'hourlyRate'] = {
        $lte: parseNumber(maxRate, 'maximum rate', 1, 1000000),
      };
    }

    if (minRating !== undefined) {
      query.averageRating = {
        $gte: parseNumber(minRating, 'minimum rating', 0, 5),
      };
    }

    if (search !== undefined) {
      if (
        typeof search !== 'string' ||
        search.trim().length < 1 ||
        search.length > 80
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid search query',
        });
      }
    }

    const skip = (pageNumber - 1) * pageSize;

    let profiles;
    let total;

    if (hasLat) {
      const userLat = parseNumber(lat, 'latitude', -90, 90);
      const userLng = parseNumber(lng, 'longitude', -180, 180);
      const radius = parseNumber(radiusKm, 'radius', 1, 100);

      const pipeline = [
        {
          $geoNear: {
            near: {
              type: 'Point',
              coordinates: [userLng, userLat],
            },
            distanceField: 'distanceMeters',
            maxDistance: radius * 1000,
            spherical: true,
            query,
          },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'userId',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: '$user' },
        {
          $match: {
            'user.isActive': true,
            'user.isSuspended': false,
          },
        },
      ];

      if (search) {
        const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');

        pipeline.push({
          $match: {
            $or: [
              { 'user.name': regex },
              { primaryCategory: regex },
              { skills: regex },
            ],
          },
        });
      }

      const countResult = await LabourProfile.aggregate([
        ...pipeline,
        { $count: 'total' },
      ]);

      total = countResult[0]?.total || 0;

      profiles = await LabourProfile.aggregate([
        ...pipeline,
        { $sort: { distanceMeters: 1, averageRating: -1 } },
        { $skip: skip },
        { $limit: pageSize },
        {
          $project: {
            userId: 1,
            skills: 1,
            primaryCategory: 1,
            experience: 1,
            hourlyRate: 1,
            dailyRate: 1,
            availability: 1,
            averageRating: 1,
            totalReviews: 1,
            completedJobsCount: 1,
            'location.city': 1,
            distanceKm: {
              $round: [{ $divide: ['$distanceMeters', 1000] }, 1],
            },
            workerName: '$user.name',
            profileImage: '$user.profileImage',
          },
        },
      ]);
    } else {
      const users = await User.find({
        isActive: true,
        isSuspended: false,
      }).select('_id').lean();

      query.userId = { $in: users.map(user => user._id) };

      if (search) {
        const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(escaped, 'i');

        query.$and = [
          {
            $or: [
              { primaryCategory: regex },
              { skills: regex },
            ],
          },
        ];
      }

      total = await LabourProfile.countDocuments(query);

      profiles = await LabourProfile.find(query)
        .select('-location.coordinates -location.address')
        .populate('userId', 'name profileImage')
        .sort({ averageRating: -1, totalReviews: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean();
    }

    return res.json({
      success: true,
      count: profiles.length,
      total,
      page: pageNumber,
      totalPages: Math.ceil(total / pageSize),
      hasNextPage: pageNumber * pageSize < total,
      labourers: profiles,
    });
  } catch (err) {
    if (err.message.startsWith('Invalid ')) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    next(err);
  }
}

async function getLabourPublicProfile(req, res, next) {
  try {
    const { labourId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(labourId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid labour ID',
      });
    }

    const profile = await LabourProfile.findOne({
      userId: labourId,
      isApproved: true,
    })
      .select(
        'userId skills primaryCategory experience hourlyRate dailyRate bio location.city availability averageRating totalReviews completedJobsCount createdAt'
      )
      .populate({
        path: 'userId',
        select: 'name profileImage createdAt isActive isSuspended',
        match: {
          isActive: true,
          isSuspended: false,
        },
      })
      .lean();

    if (!profile || !profile.userId) {
      return res.status(404).json({
        success: false,
        message: 'Approved labour profile not found',
      });
    }

    const reviews = await Review.find({
      labourId,
    })
      .populate('customerId', 'name')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return res.json({
      success: true,
      profile,
      reviews,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  upsertLabourProfile,
  submitIdentityDocument,
  toggleAvailability,
  searchNearbyLabourers,
  getLabourPublicProfile,
};
