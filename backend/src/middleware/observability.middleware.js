import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';
import { observeRequest } from '../utils/metrics.js';
import { recordAuditEvent } from '../services/audit.service.js';

const observability = (req, res, next) => {
  const startedAt = performance.now();
  res.on('finish', () => {
    observeRequest(req, res).catch((error) => logger.error('Metric write failed', { error, requestId: req.requestId }));
    if (req.path.startsWith('/health') || mongoose.connection.readyState !== 1) return;
    recordAuditEvent({ requestId: req.requestId, actorId: req.userId || null, action: `${req.method} ${req.route?.path || req.path}`, metadata: { method: req.method, path: req.originalUrl.slice(0, 512), statusCode: res.statusCode, ip: req.ip || null } })
      .catch((error) => logger.error('Audit event write failed', { error, requestId: req.requestId }));
  });
  next();
};
export default observability;
