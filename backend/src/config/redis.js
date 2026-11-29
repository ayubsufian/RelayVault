import { createClient } from 'redis';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

const redisClient = createClient({
  url: env.redisUrl,
});

redisClient.on('error', (error) => {
  logger.error('Redis connection error', { error });
});

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};

export default redisClient;
