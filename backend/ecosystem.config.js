
module.exports = {
  apps: [
    {
      name: 'kaamconnect-api',
      script: './server.js',

      instances: process.env.PM2_INSTANCES || 'max',
      exec_mode: 'cluster',

      autorestart: true,
      watch: false,

      max_memory_restart: '750M',

      min_uptime: '10s',
      max_restarts: 10,

      kill_timeout: 30000,
      listen_timeout: 15000,
      wait_ready: true,

      merge_logs: true,
      time: true,

      env_production: {
        NODE_ENV: 'production',
      },
    },
  ],
};
