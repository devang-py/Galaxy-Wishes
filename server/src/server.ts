import app from './app.js';
import { closePool, testDbConnection } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  if (env.isProduction && env.jwtSecret === 'dev-insecure-secret-change-me') {
    console.error('[server] JWT_SECRET must be set in production.');
    process.exit(1);
  }

  await testDbConnection();

  const server = app.listen(env.port, () => {
    console.log(
      `[server] Wish Galaxy API running on port ${env.port} (${env.nodeEnv})`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`[server] ${signal} received, shutting down gracefully...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
