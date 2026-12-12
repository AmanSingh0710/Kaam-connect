
const mongoose = require('mongoose');
const env = require('./env');

async function connectDatabase() {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI is not configured');
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(env.mongoUri, {
    maxPoolSize: env.mongoMaxPoolSize,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    heartbeatFrequencyMS: 10000,
    retryWrites: true,
  });

  console.log('MongoDB connected successfully');
}

function registerDatabaseEvents() {
  mongoose.connection.on('disconnected', () => {
    console.error('MongoDB disconnected');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected');
  });

  mongoose.connection.on('error', error => {
    console.error('MongoDB connection error:', error.message);
  });
}

async function disconnectDatabase() {
  await mongoose.disconnect();
  console.log('MongoDB disconnected gracefully');
}

module.exports = {
  connectDatabase,
  registerDatabaseEvents,
  disconnectDatabase,
};
