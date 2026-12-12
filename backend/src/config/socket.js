
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { createAdapter } = require('@socket.io/redis-adapter');

const env = require('./env');
const User = require('../models/User');
const {
  getRedisPublisher,
  getRedisSubscriber,
} = require('./redis');

async function initializeSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: env.corsOrigin,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
    connectTimeout: 20000,
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  const pubClient = getRedisPublisher();
  const subClient = getRedisSubscriber();

  if (pubClient && subClient) {
    io.adapter(createAdapter(pubClient, subClient));
    console.log('Socket.IO Redis adapter enabled');
  } else if (env.isProduction) {
    throw new Error('Redis adapter required in production');
  }

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, env.jwtSecret);

      const user = await User.findById(decoded.userId)
        .select('_id role isActive isSuspended')
        .lean();

      if (!user || !user.isActive || user.isSuspended) {
        return next(new Error('Account unavailable'));
      }

      socket.userId = user._id.toString();
      socket.userRole = user.role;

      next();
    } catch {
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', socket => {
    socket.join(`user:${socket.userId}`);
    socket.join(`role:${socket.userRole}`);

    console.log(`Socket connected: ${socket.userId}`);

    socket.on('disconnect', reason => {
      console.log(`Socket disconnected: ${socket.userId}`, reason);
    });
  });

  return io;
}

module.exports = { initializeSocket };
