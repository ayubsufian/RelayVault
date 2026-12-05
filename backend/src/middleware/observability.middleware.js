import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';
import { observeRequest } from '../utils/metrics.js';
import { recordAuditEvent } from '../services/audit.service.js';
import { safeRequestPath } from '../utils/safe-request-path.js';

const observability = (req, res, next) => {
  const startedAt = performance.now();
  res.on('finish', () => {
    observeRequest(req, res).catch((error) => logger.error('Metric write failed', { error, requestId: req.requestId }));
    if (req.path.startsWith('/health') || mongoose.connection.readyState !== 1) return;
    const path = safeRequestPath(req);
    recordAuditEvent({ requestId: req.requestId, actorId: req.userId || null, action: `${req.method} ${path}`, metadata: { method: req.method, path, statusCode: res.statusCode, ip: req.ip || null } })
      .catch((error) => logger.error('Audit event write failed', { error, requestId: req.requestId }));
  });
  next();
};
export default observability;
