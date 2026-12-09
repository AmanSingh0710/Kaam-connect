const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const path = require('path');

const env = require('./src/config/env');
const { connectDatabase } = require('./src/config/db');
const { apiLimiter } = require('./src/middleware/rateLimiter');
const { notFoundHandler, errorHandler } = require('./src/middleware/errorHandler');

const authRoutes = require('./src/routes/authRoutes');
const labourRoutes = require('./src/routes/labourRoutes');
const bookingRoutes = require('./src/routes/bookingRoutes');
const walletRoutes = require('./src/routes/walletRoutes');
const reviewRoutes = require('./src/routes/reviewRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: env.corsOrigin, methods: ['GET', 'POST', 'PUT', 'PATCH'] },
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    socket.userId = decoded.userId;
    next();
  } catch {
    next();
  }
});

io.on('connection', (socket) => {
  if (socket.userId) {
    socket.join(`user:${socket.userId}`);
  }
});

app.set('io', io);

app.use(helmet({crossOriginResourcePolicy: {policy: 'cross-origin',},}));
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('tiny'));
app.use('/api', apiLimiter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'kaamconnect-backend', timestamp: new Date().toISOString() });
});
app.use('/uploads/profiles',express.static(path.resolve(__dirname, 'uploads/profiles')));

app.use('/api/auth', authRoutes);
app.use('/api/labour', labourRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);


const PORT = Number(process.env.PORT) || Number(env.port) || 5000;

connectDatabase()
  .then(() => {
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`KaamConnect backend listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database startup error:', err.message);
    process.exit(1);
  });

