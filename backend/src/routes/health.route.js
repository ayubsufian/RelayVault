import { Router } from 'express';
import mongoose from 'mongoose';
import redisClient from '../config/redis.js';
import { snapshotMetrics } from '../utils/metrics.js';
import { env } from '../config/env.js';

const router = Router();
router.get('/live', (req, res) => res.status(200).json({ status: 'ok' }));
router.get('/metrics', async (req, res) => {
  if (env.metricsToken && req.get('authorization') !== `Bearer ${env.metricsToken}`) return res.sendStatus(401);
  return res.status(200).json(await snapshotMetrics());
});
router.get('/ready', (req, res) => {
  const worker = req.app.locals.emailOutboxWorker;
  const safetyCheckInWorker = req.app.locals.safetyCheckInWorker;
  const ready = mongoose.connection.readyState === 1
    && redisClient.isReady
    && worker
    && !worker.isStopping()
    && safetyCheckInWorker
    && !safetyCheckInWorker.isStopping();
  return res.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'not-ready' });
});
export default router;
