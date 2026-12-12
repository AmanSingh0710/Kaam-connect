
require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';

function required(name, value) {
  if (!value && isProduction) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value || '';
}

const jwtSecret = required('JWT_SECRET', process.env.JWT_SECRET);

if (isProduction && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production');
}

const corsOrigin = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(value => value.trim())
  .filter(Boolean);

if (isProduction && (!corsOrigin.length || corsOrigin.includes('*'))) {
  throw new Error('Production CORS_ORIGIN must contain explicit allowed origins');
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT) || 5000,

  mongoUri: required('MONGODB_URI', process.env.MONGODB_URI),
  mongoMaxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE) || 20,

  jwtSecret: jwtSecret || 'local-development-secret-change-this',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',

  corsOrigin: corsOrigin.length ? corsOrigin : ['http://localhost:3000'],

  redisUrl: process.env.REDIS_URL || '',
  redisRequired: isProduction,

  otpExpiryMinutes: Number(process.env.OTP_EXPIRY_MINUTES) || 10,
  completionOtpExpiryMinutes:
    Number(process.env.COMPLETION_OTP_EXPIRY_MINUTES) || 240,

  platformCommissionInr:
    Number(process.env.PLATFORM_COMMISSION_INR) || 10,

  smsProviderApiKey: process.env.SMS_PROVIDER_API_KEY || '',
  smsSenderId: process.env.SMS_SENDER_ID || 'KAAMCN',

  msg91AuthKey: process.env.MSG91_AUTH_KEY || '',
  msg91TemplateId: process.env.MSG91_TEMPLATE_ID || '',
  msg91BaseUrl: process.env.MSG91_BASE_URL || 'https://control.msg91.com/api/v5',

  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',

  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL || '',
  firebasePrivateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),

  logLevel: process.env.LOG_LEVEL || 'info',
};

module.exports = env;
