const express = require('express');
const { z } = require('zod');
const { otpLimiter,otpVerifyLimiter } = require('../middleware/rateLimiter');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadProfileImage } = require('../middleware/profileUpload');
const { validateProfileImage } = require('../middleware/validateFileSignature');
const authController = require('../controllers/authController');

const router = express.Router();

const requestOtpSchema = z.object({
  body: z.object({
    phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Valid mobile number required'),
    role: z.enum(['customer', 'labour']),
    name: z.string().min(2).max(100).optional(),
    preferredLanguage: z.enum(['en', 'hi']).optional(),
  }),
});

const verifyOtpSchema = z.object({
  body: z.object({
    phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, 'Valid mobile number required'),
    otp: z.string().regex(/^\d{6}$/, 'OTP must contain exactly 6 digits'),
    fcmToken: z.string().max(512).optional(),
  }),
});

const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    email: z.string().email().max(254).optional().or(z.literal('')),
    currentPassword: z.string().min(1).max(128).optional(),
    newPassword: z.string().min(8).max(128).optional(),
  }),
});

router.post('/otp/request', otpLimiter, validate(requestOtpSchema), authController.requestLoginOtp);
router.post('/otp/verify', otpVerifyLimiter,validate(verifyOtpSchema), authController.verifyLoginOtp);
router.post('/admin/login', authController.adminLogin);
router.get('/me', authenticate, authController.getMe);
router.patch('/me', authenticate, validate(updateProfileSchema), authController.updateProfile);
router.patch('/me/profile-image', authenticate, uploadProfileImage.single('profileImage'), validateProfileImage, authController.uploadProfileImage);


module.exports = router;
