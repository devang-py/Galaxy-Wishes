import app from './app.js';
import { closePool, testDbConnection } from './config/db.js';
import { env } from './config/env.js';

let isShuttingDown = false;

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

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`[server] Port ${env.port} is already in use.`);
    } else {
      console.error('[server] Failed to start server:', err.message);
    }
    process.exit(1);
  });

  const shutdown = (signal: string, exitCode = 0) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`[server] ${signal} received, shutting down gracefully...`);

    const forceExitTimer = setTimeout(() => {
      console.error('[server] Forced shutdown after timeout.');
      process.exit(exitCode || 1);
    }, 5000);
    forceExitTimer.unref();

    server.close(async () => {
      try {
        await closePool();
      } catch (err) {
        console.error('[db] Error closing pool:', err instanceof Error ? err.message : err);
      } finally {
        clearTimeout(forceExitTimer);
        process.exit(exitCode);
      }
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT', 0));
  process.on('SIGTERM', () => shutdown('SIGTERM', 0));

  process.on('unhandledRejection', (reason) => {
    console.error('[server] Unhandled promise rejection:', reason);
  });

  process.on('uncaughtException', (err) => {
    console.error('[server] Uncaught exception:', err);
    shutdown('uncaughtException', 1);
  });
}

start().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
