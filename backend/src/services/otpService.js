
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const env = require('../config/env');

function generateNumericOtp(digits = 6) {
  if (!Number.isInteger(digits) || digits < 4 || digits > 9) {
    throw new Error('OTP digits must be between 4 and 9.');
  }

  const min = 10 ** (digits - 1);
  const max = 10 ** digits - 1;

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
  const { msg91AuthKey, msg91TemplateId, msg91BaseUrl, otpExpiryMinutes } = env;

  if (!msg91AuthKey || !msg91TemplateId) {
    throw new Error('MSG91 configuration is missing.');
  }

  const mobile = String(phone).replace(/\D/g, '');
  const formattedMobile = mobile.startsWith('91') ? mobile : `91${mobile}`;

  if (!/^91[6-9]\d{9}$/.test(formattedMobile)) {
    throw new Error('Invalid Indian mobile number.');
  }

  const url = new URL(`${msg91BaseUrl}/otp`);

  url.searchParams.set('template_id', msg91TemplateId);
  url.searchParams.set('mobile', formattedMobile);
  url.searchParams.set('otp', otp);
  url.searchParams.set('otp_length', purpose === 'work_completion' ? '4' : '6');
  url.searchParams.set('otp_expiry', String(otpExpiryMinutes));

  const response = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      authkey: msg91AuthKey,
      'Content-Type': 'application/json',
    },
  });

  const result = await response.json();

  if (!response.ok || String(result.type).toLowerCase() !== 'success') {
    console.error('MSG91 delivery failed:', {
      status: response.status,
      type: result.type,
      message: result.message,
    });

    throw new Error('MSG91 failed to send OTP.');
  }

  return {
    sent: true,
    provider: 'msg91',
    requestId: result.request_id,
    purpose,
  };
}

module.exports = {
  generateNumericOtp,
  hashOtp,
  verifyOtpHash,
  sendSmsOtp,
};
