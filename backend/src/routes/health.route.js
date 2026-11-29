import { Router } from 'express';
import mongoose from 'mongoose';
import redisClient from '../config/redis.js';

const router = Router();
router.get('/live', (req, res) => res.status(200).json({ status: 'ok' }));
router.get('/ready', (req, res) => {
  const worker = req.app.locals.emailOutboxWorker;
  const ready = mongoose.connection.readyState === 1 && redisClient.isReady && worker && !worker.isStopping();
  return res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'not-ready' });
});
export default router;
