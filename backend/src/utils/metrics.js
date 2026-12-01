import redisClient from '../config/redis.js';

const PREFIX = 'relayvault:metrics';
const observeRequest = async (req, res) => {
  if (!redisClient.isReady) return;
  const key = `${req.method} ${req.route?.path || req.baseUrl || req.path} ${res.statusCode}`;
  const pipeline = redisClient.multi().hIncrBy(`${PREFIX}:requests`, key, 1);
  if (res.statusCode >= 500) pipeline.hIncrBy(`${PREFIX}:errors`, key, 1);
  await pipeline.exec();
};
const setOutboxHealth = async (health) => {
  if (redisClient.isReady) await redisClient.hSet(`${PREFIX}:outbox`, health);
};
const snapshotMetrics = async () => {
  if (!redisClient.isReady) return { available: false };
  const [requests, errors, outbox] = await Promise.all([
    redisClient.hGetAll(`${PREFIX}:requests`), redisClient.hGetAll(`${PREFIX}:errors`), redisClient.hGetAll(`${PREFIX}:outbox`),
  ]);
  return { available: true, requests, errors, outbox };
};
export { observeRequest, setOutboxHealth, snapshotMetrics };
