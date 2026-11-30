import mongoose, { Schema } from 'mongoose';

const auditEventSchema = new Schema({
  requestId: { type: String, required: true, index: true },
  actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  action: { type: String, required: true, maxlength: 120, index: true },
  method: { type: String, required: true, maxlength: 10 },
  path: { type: String, required: true, maxlength: 512 },
  statusCode: { type: Number, required: true, min: 100, max: 599, index: true },
  ip: { type: String, maxlength: 128, default: null },
}, { timestamps: true });
auditEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });
export const AuditEvent = mongoose.model('AuditEvent', auditEventSchema);
