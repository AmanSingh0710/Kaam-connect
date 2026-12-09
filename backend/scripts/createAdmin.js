
require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDatabase } = require('../src/config/db');
const User = require('../src/models/User');

async function createAdmin() {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PHONE || !ADMIN_PASSWORD) {
      throw new Error('Please configure all ADMIN environment variables.');
    }

    if (ADMIN_PASSWORD.length < 12) {
      throw new Error('Admin password must be at least 12 characters.');
    }

    await connectDatabase();

    const existingAdmin = await User.findOne({
      $or: [
        { email: ADMIN_EMAIL.toLowerCase() },
        { phone: ADMIN_PHONE }
      ]
    });

    if (existingAdmin) {
      throw new Error(
        'An account with this admin email or phone already exists. No changes made.'
      );
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

    const admin = await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL.toLowerCase(),
      phone: ADMIN_PHONE,
      passwordHash,
      role: 'admin',
      isPhoneVerified: true,
      isActive: true,
      isSuspended: false
    });

  } catch (error) {
    console.error('Admin creation failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();
