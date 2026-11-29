import { env } from './config/env.js';
import connectDB from './config/database.js';
import { connectRedis } from './config/redis.js';
import app from './app.js';
import { startEmailOutboxWorker } from './services/email-outbox.service.js';
import { stopEmailOutboxWorker } from './services/email-outbox.service.js';
import mongoose from 'mongoose';
import redisClient from './config/redis.js';
import { logger } from './utils/logger.js';

const startServer = async () => {
  let server;
  let workerTimer;
  let shuttingDown = false;

  const shutdown = async (signal, exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info('Shutdown requested', { signal });
    await stopEmailOutboxWorker(workerTimer);
    await Promise.race([
      new Promise((resolve) => (server ? server.close(resolve) : resolve())),
      new Promise((resolve) => setTimeout(resolve, 10_000)),
    ]);
    await Promise.allSettled([
      mongoose.connection.readyState === 0 ? Promise.resolve() : mongoose.disconnect(),
      redisClient.isOpen ? redisClient.quit() : Promise.resolve(),
    ]);
    process.exit(exitCode);
  };

  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('uncaughtException', (error) => {
    logger.error('Uncaught exception', { error });
    shutdown('uncaughtException', 1).catch(() => process.exit(1));
  });
  process.once('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', { reason });
    shutdown('unhandledRejection', 1).catch(() => process.exit(1));
  });

  try {
    await connectDB();
    await connectRedis();
    workerTimer = startEmailOutboxWorker();
    app.locals.emailOutboxWorker = workerTimer;

    server = app.listen(env.port || 8000, () => {
      logger.info('Server is running', { port: env.port || 8000 });
    });

    server.on('error', (error) => {
      logger.error('Server failed to start', { error });
      shutdown('server-error', 1).catch(() => process.exit(1));
    });
  } catch (error) {
    logger.error('Application startup failed', { error });
    await shutdown('startup-failure', 1);
  }
};

startServer();
