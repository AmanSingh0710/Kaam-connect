const LabourProfile = require('../models/LabourProfile');
const IdentityVerification = require('../models/IdentityVerification');
const User = require('../models/User');
const Review = require('../models/Review');

function calculateAge(dob) {
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
  return age;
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
      startHour,
      endHour,
    } = req.body;

    if (!dateOfBirth || calculateAge(dateOfBirth) < 18) {
      return res.status(400).json({
        success: false,
        message: 'Workers must be at least 18 years old to register on KaamConnect',
      });
    }

    if (name) {
      await User.findByIdAndUpdate(req.user._id, { name });
    }

    const profile = await LabourProfile.findOneAndUpdate(
      { userId: req.user._id },
      {
        $set: {
          skills,
          primaryCategory,
          experience,
          hourlyRate,
          dailyRate,
          bio: bio || '',
          dateOfBirth: new Date(dateOfBirth),
          location: {
            type: 'Point',
            coordinates: [Number(longitude), Number(latitude)],
            address,
            city: city || '',
            pincode: pincode || '',
          },
          availability: {
            isOnline: true,
            workingDays: workingDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            startHour: startHour || '08:00',
            endHour: endHour || '20:00',
          },
        },
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, profile });
  } catch (err) {
    next(err);
  }
}

async function submitIdentityDocument(req, res, next) {
  try {
    const { documentType, maskedIdLast4, declaredAge18Plus, consentAccepted } = req.body;
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Identity document file is required' });
    }
    if (declaredAge18Plus !== 'true' && declaredAge18Plus !== true) {
      return res.status(400).json({ success: false, message: 'Worker must confirm 18+ age eligibility' });
    }
    if (consentAccepted !== 'true' && consentAccepted !== true) {
      return res.status(400).json({ success: false, message: 'Informed privacy consent is required' });
    }
    if (!/^\d{4}$/.test(String(maskedIdLast4))) {
      return res.status(400).json({
        success: false,
        message: 'Provide only the last 4 digits of masked ID (never full Aadhaar)',
      });
    }

    const verification = await IdentityVerification.findOneAndUpdate(
      { labourId: req.user._id },
      {
        $set: {
          documentType,
          maskedIdLast4: String(maskedIdLast4),
          secureDocumentReference: req.file.filename,
          declaredAge18Plus: true,
          consentAcceptedAt: new Date(),
          verificationStatus: 'pending',
          rejectionReason: '',
        },
      },
      { upsert: true, new: true }
    );

    await LabourProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { identityVerificationStatus: 'pending', isApproved: false } }
    );

    res.status(201).json({
      success: true,
      message: 'Identity verification submitted securely for admin review',
      verificationStatus: verification.verificationStatus,
    });
  } catch (err) {
    next(err);
  }
}

async function toggleAvailability(req, res, next) {
  try {
    const { isOnline } = req.body;
    const profile = await LabourProfile.findOneAndUpdate(
      { userId: req.user._id },
      { $set: { 'availability.isOnline': Boolean(isOnline) } },
      { new: true }
    );
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Labour profile not found' });
    }
    res.json({ success: true, isOnline: profile.availability.isOnline });
  } catch (err) {
    next(err);
  }
}

async function searchNearbyLabourers(req, res, next) {
  try {
    const {
      lat,
      lng,
      radiusKm = 15,
      category,
      search,
      rateType = 'hourly',
      maxRate,
      minRating,
      onlyAvailable = 'true',
    } = req.query;

    const query = { isApproved: true };
    if (category && category !== 'All') {
      query.$or = [{ primaryCategory: category }, { skills: category }];
    }
    if (onlyAvailable === 'true') {
      query['availability.isOnline'] = true;
    }
    if (maxRate) {
      const rateField = rateType === 'daily' ? 'dailyRate' : 'hourlyRate';
      query[rateField] = { $lte: Number(maxRate) };
    }
    if (minRating) {
      query.averageRating = { $gte: Number(minRating) };
    }

    let profiles;
    if (lat && lng) {
      profiles = await LabourProfile.aggregate([
        {
          $geoNear: {
            near: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
            distanceField: 'distanceMeters',
            maxDistance: Number(radiusKm) * 1000,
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
        { $match: { 'user.isActive': true, 'user.isSuspended': false } },
        {
          $project: {
            userId: 1,
            skills: 1,
            primaryCategory: 1,
            experience: 1,
            hourlyRate: 1,
            dailyRate: 1,
            availability: 1,
            isApproved: 1,
            averageRating: 1,
            totalReviews: 1,
            completedJobsCount: 1,
            'location.address': 1,
            'location.city': 1,
            distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 1] },
            workerName: '$user.name',
            profileImage: '$user.profileImage',
          },
        },
      ]);
    } else {
      profiles = await LabourProfile.find(query)
        .populate('userId', 'name profileImage isActive isSuspended')
        .lean();
    }

    if (search) {
      const q = String(search).toLowerCase();
      profiles = profiles.filter(
        (p) =>
          (p.workerName || p.userId?.name || '').toLowerCase().includes(q) ||
          p.primaryCategory.toLowerCase().includes(q) ||
          p.skills.some((s) => s.toLowerCase().includes(q))
      );
    }

    res.json({ success: true, count: profiles.length, labourers: profiles });
  } catch (err) {
    next(err);
  }
}

async function getLabourPublicProfile(req, res, next) {
  try {
    const profile = await LabourProfile.findOne({ userId: req.params.labourId })
      .populate('userId', 'name profileImage createdAt')
      .lean();
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Labour profile not found' });
    }
    const reviews = await Review.find({ labourId: req.params.labourId })
      .populate('customerId', 'name')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({ success: true, profile, reviews });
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
