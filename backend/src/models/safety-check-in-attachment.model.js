import mongoose, { Schema } from 'mongoose';

const safetyCheckInAttachmentSchema = new Schema({
  checkInId: { type: Schema.Types.ObjectId, ref: 'SafetyCheckIn', required: true },
  uploadId: { type: String, required: true, maxlength: 64 },
  uploadFingerprint: { type: String, required: true, maxlength: 64 },
  metadataEncrypted: { type: String, required: true },
  payloadEncrypted: { type: String, required: true },
  size: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },
}, { timestamps: true });

safetyCheckInAttachmentSchema.index({ checkInId: 1, createdAt: 1 });
safetyCheckInAttachmentSchema.index({ checkInId: 1, uploadId: 1 }, { unique: true });

export const SafetyCheckInAttachment = mongoose.model('SafetyCheckInAttachment', safetyCheckInAttachmentSchema);
