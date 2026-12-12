
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const path = require('path');

const env = require('./src/config/env');
const { getRedis } = require('./src/config/redis');

const { apiLimiter } = require('./src/middleware/rateLimiter');
const {
  notFoundHandler,
  errorHandler,
} = require('./src/middleware/errorHandler');

const authRoutes = require('./src/routes/authRoutes');
const labourRoutes = require('./src/routes/labourRoutes');
const bookingRoutes = require('./src/routes/bookingRoutes');
const walletRoutes = require('./src/routes/walletRoutes');
const reviewRoutes = require('./src/routes/reviewRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const {handleWebhook,} = require('./src/controllers/paymentController');
const paymentRoutes = require('./src/routes/paymentRoutes');
const legalRoutes = require('./src/routes/legalRoutes');
const accountDeletionRoutes = require('./src/routes/accountDeletionRoutes');


const app = express();

app.disable('x-powered-by');

app.set('trust proxy', env.isProduction ? 1 : false);

app.use(helmet({
  crossOriginResourcePolicy: {
    policy: 'cross-origin',
  },
}));

app.use(cors({
  origin(origin, callback) {
    if (!origin || env.corsOrigin.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error('Origin not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Idempotency-Key',
  ],
  credentials: false,
}));

app.post('/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  handleWebhook
);

app.use(express.json({limit: '1mb',}));

app.use(express.urlencoded({
  extended: true,
  limit: '1mb',
}));

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'kaamconnect-backend',
    status: 'alive',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health/ready', async (_req, res) => {
  try {
    const mongoReady = mongoose.connection.readyState === 1;

    const redis = getRedis();
    let redisReady = !env.redisRequired && !redis;

    if (redis) {
      redisReady = (await redis.ping()) === 'PONG';
    }

    const ready = mongoReady && redisReady;

    return res.status(ready ? 200 : 503).json({
      success: ready,
      database: mongoReady ? 'connected' : 'disconnected',
      redis: redisReady ? 'connected' : 'disconnected',
    });
  } catch {
    return res.status(503).json({
      success: false,
      message: 'Service dependencies unavailable',
    });
  }
});


// Existing public profile image route
app.use('/uploads/profiles', express.static( path.resolve(__dirname, 'uploads/profiles'),
    {
      dotfiles: 'deny',
      index: false,
      maxAge: '1d',
    }
  )
);

// Global API rate limiter
app.use('/api', apiLimiter);

// Existing API routes
app.use('/api/auth', authRoutes);
app.use('/api/labour', labourRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/legal', legalRoutes);
app.use('/api/account/deletion', accountDeletionRoutes);
// Customer routes will be mounted after their controller is implemented.

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
