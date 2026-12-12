
const http = require('http');

const app = require('./app');
const env = require('./src/config/env');

const {connectDatabase,registerDatabaseEvents,disconnectDatabase,} = require('./src/config/db');

const {connectRedis,disconnectRedis,} = require('./src/config/redis');

const { initializeSocket } = require('./src/config/socket');

const server = http.createServer(app);

let io;
let shuttingDown = false;

async function startServer() {
  try {
    registerDatabaseEvents();

    await connectDatabase();
    await connectRedis();

    io = await initializeSocket(server);

    app.set('io', io);

    await new Promise((resolve, reject) => {
      server.once('error', reject);

      server.listen(env.port, '0.0.0.0', () => {
        server.removeListener('error', reject);
        resolve();
      });
    });

    console.log(
      `KaamConnect API running on port ${env.port} (${env.nodeEnv})`
    );

    if (process.send) {
      process.send('ready');
    }
  } catch (error) {
    console.error('Server startup failed:', error.message);
    await shutdown('STARTUP_FAILURE');
    process.exit(1);
  }
}

async function shutdown(signal) {
  if (shuttingDown) return;

  shuttingDown = true;

  console.log(`${signal}: graceful shutdown started`);

  const forceExit = setTimeout(() => {
    console.error('Graceful shutdown timed out');
    process.exit(1);
  }, 25000);

  forceExit.unref();

  try {
    if (io) {
      await new Promise(resolve => io.close(resolve));
    }

    if (server.listening) {
      await new Promise(resolve => server.close(resolve));
    }

    await disconnectRedis();
    await disconnectDatabase();

    console.log('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    console.error('Shutdown error:', error.message);
    process.exit(1);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', error => {
  console.error('Unhandled rejection:', error);
  shutdown('UNHANDLED_REJECTION');
});

process.on('uncaughtException', error => {
  console.error('Uncaught exception:', error);
  shutdown('UNCAUGHT_EXCEPTION');
});

startServer();
