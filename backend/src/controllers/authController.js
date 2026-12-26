const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const cloudinary = require('../config/cloudinary');
const { Readable } = require('stream');
const { generateNumericOtp, hashOtp, verifyOtpHash, sendSmsOtp } = require('../services/otpService');

function signToken(user) {
  return jwt.sign({ userId: user._id.toString(), role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

async function requestLoginOtp(req, res, next) {
  try {
    const { phone, role, name, preferredLanguage } = req.body;
    if (!phone || !['customer', 'labour'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Valid phone and role (customer or labour) required' });
    }

    let user = await User.findOne({ phone });
    if (!user) {
      user = await User.create({
        name: name || (role === 'labour' ? 'KaamConnect Worker' : 'KaamConnect Customer'),
        phone,
        role,
        preferredLanguage: preferredLanguage || 'en',
      });
      if (role === 'labour') {
        await Wallet.create({ userId: user._id, balance: 0, currency: 'INR' });
      }
    } else if (user.role !== role) {
      return res.status(409).json({
        success: false,
        message: `Phone number is already registered as ${user.role}`,
      });
    }

    const otp = generateNumericOtp(6);
    user.loginOtpHash = await hashOtp(otp);
    user.loginOtpExpiresAt = new Date(Date.now() + env.otpExpiryMinutes * 60 * 1000);
    user.loginOtpAttempts = 0;
    await user.save();

    try {
      await sendSmsOtp(phone, otp, 'login');
    } catch (smsError) {
      user.loginOtpHash = undefined;
      user.loginOtpExpiresAt = undefined;
      user.loginOtpAttempts = 0;

      await user.save();

      return res.status(503).json({
        success: false,
        message: 'Unable to send OTP right now. Please try again later.',
      });
    }

    res.json({
      success: true,
      message: 'Login OTP sent successfully',
      expiresInMinutes: env.otpExpiryMinutes,
      devOtp: env.nodeEnv !== 'production' ? otp : undefined,
    });
  } catch (err) {
    next(err);
  }
}

async function verifyLoginOtp(req, res, next) {
  try {
    const { phone, otp, fcmToken } = req.body;
    const user = await User.findOne({ phone }).select('+loginOtpHash +loginOtpExpiresAt +loginOtpAttempts');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    if (user.isSuspended) {
      return res.status(403).json({ success: false, message: 'Account suspended. Contact support.' });
    }
    if (!user.loginOtpExpiresAt || user.loginOtpExpiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP expired. Please request a new one.' });
    }
    if (user.loginOtpAttempts >= 5) {
      return res.status(429).json({ success: false, message: 'Too many failed OTP attempts. Request a new OTP.' });
    }
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Account is inactive. Please contact support.',
      });
    }

    const isMatch = await verifyOtpHash(otp, user.loginOtpHash);
    if (!isMatch) {
      user.loginOtpAttempts += 1;
      await user.save();
      return res.status(401).json({ success: false, message: 'Invalid OTP' });
    }

    user.isPhoneVerified = true;
    user.loginOtpHash = undefined;
    user.loginOtpExpiresAt = undefined;
    user.loginOtpAttempts = 0;
    if (fcmToken && !user.fcmTokens.includes(fcmToken)) {
      user.fcmTokens.push(fcmToken);
    }
    await user.save();

    const token = signToken(user);
    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage,
        preferredLanguage: user.preferredLanguage,
        isPhoneVerified: user.isPhoneVerified,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    const admin = await User.findOne({ email: String(email).toLowerCase(), role: 'admin' }).select('+passwordHash');
    if (!admin || !admin.passwordHash) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
    }
    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid admin credentials' });
    }
    const token = signToken(admin);
    res.json({
      success: true,
      token,
      admin: { id: admin._id, name: admin.name, email: admin.email, role: admin.role, profileImage: admin.profileImage || '', },
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res) {
  const user = req.user;

  return res.json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      phone: user.phone,
      email: user.email || '',
      role: user.role,
      profileImage: user.profileImage || '',
      preferredLanguage: user.preferredLanguage,
      isPhoneVerified: user.isPhoneVerified,
      isActive: user.isActive,
      createdAt: user.createdAt,
    },
  });
}

async function updateProfile(req, res, next) {
  try {
    const { name, email, profileImage, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found',
      });
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Name must be between 2 and 100 characters',
        });
      }
      user.name = name.trim();
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Valid email is required',
        });
      }

      const existingEmail = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      });
      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: 'Email is already registered',
        });
      }

      user.email = normalizedEmail;
    }

    if (profileImage !== undefined) {
      user.profileImage = profileImage;
    }

    if (newPassword) {
      if (!currentPassword || !user.passwordHash) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required',
        });
      }

      const validPassword = await bcrypt.compare(
        currentPassword,
        user.passwordHash
      );
      if (!validPassword) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect',
        });
      }

      if (String(newPassword).length < 8) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 8 characters',
        });
      }

      user.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profileImage: user.profileImage,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function uploadAdminProfileImage(req, res, next) {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Admin access required' });
    if (!req.file || !req.file.buffer) return res.status(400).json({ success: false, message: 'Please select an image' });
    const user = await User.findById(req.user._id);
    if (!user || user.role !== 'admin') return res.status(404).json({ success: false, message: 'Admin not found' });
    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream({ folder: 'kaamconnect/admin-profiles', public_id: `admin_${user._id}`, resource_type: 'image', overwrite: true, invalidate: true, transformation: [{ width: 500, height: 500, crop: 'fill', gravity: 'face' }, { quality: 'auto', fetch_format: 'auto' }] }, (error, result) => { if (error) return reject(error); resolve(result); });
      Readable.from(req.file.buffer).pipe(uploadStream);
    });
    if (!uploadResult || !uploadResult.secure_url) throw new Error('Cloudinary image upload failed');
    user.profileImage = uploadResult.secure_url;
    await user.save();
    return res.json({ success: true, message: 'Admin profile picture updated successfully', user: { id: user._id, name: user.name, email: user.email, role: user.role, profileImage: user.profileImage } });
  } catch (err) { next(err); }
}


module.exports = { requestLoginOtp, verifyLoginOtp, adminLogin, getMe, updateProfile, uploadAdminProfileImage };
