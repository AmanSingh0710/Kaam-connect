
const Redis = require('ioredis');
const env = require('./env');

let redis = null;
let redisPublisher = null;
let redisSubscriber = null;

function createRedisConnection(name) {
  const client = new Redis(env.redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    retryStrategy(times) {
      return Math.min(times * 500, 5000);
    },
    connectionName: `kaamconnect-${name}`,
  });

  client.on('connect', () => {
    console.log(`Redis ${name}: connecting`);
  });

  client.on('ready', () => {
    console.log(`Redis ${name}: ready`);
  });

  client.on('error', error => {
    console.error(`Redis ${name} error:`, error.message);
  });

  return client;
}

async function connectRedis() {
  if (!env.redisUrl) {
    if (env.redisRequired) {
      throw new Error('REDIS_URL is required in production');
    }

    console.warn('Redis not configured; development mode without Redis');
    return false;
  }

  redis = createRedisConnection('main');
  redisPublisher = createRedisConnection('socket-publisher');
  redisSubscriber = createRedisConnection('socket-subscriber');

  await Promise.all([
    redis.connect(),
    redisPublisher.connect(),
    redisSubscriber.connect(),
  ]);

  await redis.ping();

  console.log('Redis connections established');

  return true;
}

function getRedis() {
  return redis;
}

function getRedisPublisher() {
  return redisPublisher;
}

function getRedisSubscriber() {
  return redisSubscriber;
}

async function disconnectRedis() {
  const clients = [redis, redisPublisher, redisSubscriber].filter(Boolean);

  await Promise.all(
    clients.map(client => client.quit().catch(() => client.disconnect()))
  );

  redis = null;
  redisPublisher = null;
  redisSubscriber = null;

  console.log('Redis connections closed');
}

module.exports = {
  connectRedis,
  getRedis,
  getRedisPublisher,
  getRedisSubscriber,
  disconnectRedis,
};
