const admin = require('firebase-admin');
const env = require('../config/env');
const User = require('../models/User');

let fcmInitialized = false;

function initFcm() {
  if (fcmInitialized || !env.firebaseProjectId || !env.firebaseClientEmail || !env.firebasePrivateKey) {
    return;
  }
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: env.firebaseProjectId,
      clientEmail: env.firebaseClientEmail,
      privateKey: env.firebasePrivateKey,
    }),
  });
  fcmInitialized = true;
}

async function notifyUser(io, { userId, title, body, event, data = {} }) {
  if (io && userId) {
    io.to(`user:${userId.toString()}`).emit(event || 'notification', { title, body, data, timestamp: new Date().toISOString() });
  }

  initFcm();
  if (!fcmInitialized) return;

  const user = await User.findById(userId).select('fcmTokens').lean();
  if (!user || !user.fcmTokens || user.fcmTokens.length === 0) return;

  await admin.messaging().sendEachForMulticast({
    tokens: user.fcmTokens,
    notification: { title, body },
    data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
  });
}

module.exports = { notifyUser };
