const env = require('../config/env');

const sendOtpEmail = async ({ email, otp, purpose }) => {
  if (!process.env.BREVO_API_KEY) {
    throw new Error('Brevo API key is missing');
  }
  if (!process.env.BREVO_SENDER_EMAIL) {
    throw new Error('Brevo sender email is missing');
  }

  const subject =
    purpose === 'registration'
      ? 'Verify your KaamConnect account'
      : 'Your KaamConnect login OTP';

  const htmlContent = `
    <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px">
      <h2>KaamConnect</h2>
      <p>Your verification code is:</p>
      <h1 style="letter-spacing:8px">${otp}</h1>
      <p>This code expires in ${env.otpExpiryMinutes} minutes.</p>
      <p>If you did not request this code, please ignore this email.</p>
      <p>Never share your OTP with anyone.</p>
    </div>
  `;
  const textContent =
    `KaamConnect\n\nYour verification code is: ${otp}\nThis code expires in ${env.otpExpiryMinutes} minutes.\n` +
    'Never share your OTP with anyone.';

  const response = await fetch(
    'https://api.brevo.com/v3/smtp/email',
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': process.env.BREVO_API_KEY,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        sender: {
          name: env.brevoSenderName,
          email: process.env.BREVO_SENDER_EMAIL
        },
        to: [{ email }],
        subject,
        htmlContent,
        textContent
      })
    }
  );

  if (!response.ok) {
    const error = await response.text();
    console.error('Brevo email error:', response.status, error);
    throw new Error('Unable to send verification email');
  }

  return response.json();
};

module.exports = { sendOtpEmail };