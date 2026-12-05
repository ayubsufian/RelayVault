import { env } from './config/env.js';
import connectDB from './config/database.js';
import { connectRedis } from './config/redis.js';
import { initializeRateLimiters } from './middleware/rate-limit.middleware.js';
import app from './app.js';
import { startEmailOutboxWorker, stopEmailOutboxWorker } from './services/email-outbox.service.js';
import mongoose from 'mongoose';
import redisClient from './config/redis.js';
import { logger } from './utils/logger.js';

const createServer = async ({
  port = env.port,
  listen = true,
  startWorker = true,
} = {}) => {
  await connectDB();
  await connectRedis();
  initializeRateLimiters();
  const worker = startWorker ? startEmailOutboxWorker() : null;
  app.locals.emailOutboxWorker = worker;
  const server = listen ? await new Promise((resolve, reject) => {
    const instance = app.listen(port, () => resolve(instance));
    instance.once('error', reject);
  }) : null;
  const stop = async () => {
    await stopEmailOutboxWorker(worker);
    if (server) await new Promise((resolve) => server.close(resolve));
    await Promise.allSettled([
      mongoose.connection.readyState === 0 ? Promise.resolve() : mongoose.disconnect(),
      redisClient.isOpen ? redisClient.quit() : Promise.resolve(),
    ]);
  };
  return { app, server, stop };
};

const startServer = async () => {
  const runtime = await createServer();
  logger.info('Server is running', { port: runtime.server.address().port });
  return runtime;
};
export { createServer, startServer };
