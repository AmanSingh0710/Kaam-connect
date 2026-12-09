const express = require('express');
const { z } = require('zod');
const { otpLimiter } = require('../middleware/rateLimiter');
const { validate } = require('../middleware/validate');
const { authenticate, authorize  } = require('../middleware/auth');
const { uploadProfileImage } = require('../middleware/profileUpload');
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
    phone: z.string().min(10),
    otp: z.string().length(6),
    fcmToken: z.string().optional(),
  }),
});

router.post('/otp/request', otpLimiter, validate(requestOtpSchema), authController.requestLoginOtp);
router.post('/otp/verify', validate(verifyOtpSchema), authController.verifyLoginOtp);
router.post('/admin/login', authController.adminLogin);
router.get('/me', authenticate, authController.getMe);
router.patch('/me', authenticate, authController.updateProfile);
router.patch('/me/profile-image', authenticate, authorize('admin'),uploadProfileImage.single('profileImage'), authController.uploadAdminProfileImage);


module.exports = router;
