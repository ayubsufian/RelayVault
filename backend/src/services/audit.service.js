import { AuditEvent } from '../models/audit-event.model.js';

const recordAuditEvent = async ({ actorId = null, action, requestId = 'system', metadata = {}, dbSession = null }) => {
  const event = { actorId, action, requestId, method: metadata.method || 'SYSTEM', path: metadata.path || 'system', statusCode: metadata.statusCode || 200, ip: metadata.ip || null };
  const [created] = await AuditEvent.create([event], dbSession ? { session: dbSession } : undefined);
  return created;
};
export { recordAuditEvent };
