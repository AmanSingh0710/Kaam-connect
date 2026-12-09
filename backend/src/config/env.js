require('dotenv').config();

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  otpExpiryMinutes: Number(process.env.OTP_EXPIRY_MINUTES) || 10,
  completionOtpExpiryMinutes: Number(process.env.COMPLETION_OTP_EXPIRY_MINUTES) || 240,
  platformCommissionInr: Number(process.env.PLATFORM_COMMISSION_INR) || 10,
  corsOrigin: (process.env.CORS_ORIGIN || '*').split(',').map((s) => s.trim()),
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  smsProviderApiKey: process.env.SMS_PROVIDER_API_KEY || '',
  smsSenderId: process.env.SMS_SENDER_ID || 'KAAMCN',
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
  firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
};

module.exports = env;
