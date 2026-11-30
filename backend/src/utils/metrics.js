const metrics = { startedAt: Date.now(), requests: new Map(), errors: new Map(), outbox: { pending: 0, failed: 0, oldestPendingMs: 0 } };

const increment = (collection, key) => collection.set(key, (collection.get(key) || 0) + 1);
const observeRequest = (req, res, durationMs) => {
  const key = `${req.method} ${req.route?.path || req.baseUrl || req.path} ${res.statusCode}`;
  increment(metrics.requests, key);
  if (res.statusCode >= 500) increment(metrics.errors, key);
  return durationMs;
};
const setOutboxHealth = (health) => { metrics.outbox = health; };
const snapshotMetrics = () => ({ uptimeSeconds: Math.floor((Date.now() - metrics.startedAt) / 1000), requests: Object.fromEntries(metrics.requests), errors: Object.fromEntries(metrics.errors), outbox: metrics.outbox });

export { observeRequest, setOutboxHealth, snapshotMetrics };
