const crypto = require('crypto');
const bcrypt = require('bcryptjs');

function generateNumericOtp(digits = 4) {
  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits) - 1;
  return String(crypto.randomInt(min, max + 1));
}

async function hashOtp(otp) {
  return bcrypt.hash(String(otp), 10);
}

async function verifyOtpHash(otp, hash) {
  if (!otp || !hash) return false;
  return bcrypt.compare(String(otp), hash);
}

async function sendSmsOtp(phone, otp, purpose = 'login') {
  // Production: integrate MSG91 / Twilio / Kaleyra using process.env.SMS_PROVIDER_API_KEY
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[DEV SMS - ${purpose.toUpperCase()}] To ${phone}: OTP is ${otp}`);
  }
  return { sent: true, provider: process.env.SMS_PROVIDER_API_KEY ? 'sms_gateway' : 'dev_console' };
}

module.exports = { generateNumericOtp, hashOtp, verifyOtpHash, sendSmsOtp };
