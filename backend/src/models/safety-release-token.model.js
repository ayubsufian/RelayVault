import mongoose, { Schema } from 'mongoose';

const safetyReleaseTokenSchema = new Schema({
  checkInId: { type: Schema.Types.ObjectId, ref: 'SafetyCheckIn', required: true, index: true },
  contactId: { type: Schema.Types.ObjectId, required: true },
  tokenHash: { type: String, required: true, unique: true },
  cycleId: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
}, { timestamps: true });

safetyReleaseTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
safetyReleaseTokenSchema.index({ checkInId: 1, cycleId: 1 });

export const SafetyReleaseToken = mongoose.model('SafetyReleaseToken', safetyReleaseTokenSchema);
