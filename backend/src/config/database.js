import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

const connectDB = async () => {
  const connectionInstance = await mongoose.connect(env.mongodbUri);
  logger.info('MongoDB connected', { host: connectionInstance.connection.host });
};

export default connectDB;
