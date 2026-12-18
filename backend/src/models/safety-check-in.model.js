import mongoose, { Schema } from 'mongoose';

const contactSchema = new Schema({
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  confirmedAt: { type: Date, default: null },
  confirmationTokenHash: { type: String, default: null, select: false },
  confirmationExpiresAt: { type: Date, default: null, select: false },
}, { timestamps: true });

const safetyCheckInSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  cadence: { type: String, enum: ['daily', 'weekly'], required: true, default: 'daily' },
  dayOfWeek: { type: Number, min: 0, max: 6, default: null },
  checkInTime: { type: String, required: true, default: '09:00' },
  timeZone: { type: String, required: true, maxlength: 64 },
  gracePeriodHours: { type: Number, min: 1, max: 168, default: 24 },
  reminderIntervalHours: { type: Number, min: 1, max: 24, default: 6 },
  instructionsTitle: { type: String, required: true, trim: true, maxlength: 120 },
  instructionsEncrypted: { type: String, required: true, select: false },
  attachmentCount: { type: Number, min: 0, max: 5, default: 0 },
  attachmentBytes: { type: Number, min: 0, max: 20 * 1024 * 1024, default: 0 },
  contacts: { type: [contactSchema], default: [] },
  status: { type: String, enum: ['setup', 'active', 'grace', 'released', 'paused'], default: 'setup', index: true },
  nextCheckInAt: { type: Date, default: null },
  graceEndsAt: { type: Date, default: null },
  nextReminderAt: { type: Date, default: null },
  reminderCount: { type: Number, default: 0, min: 0 },
  lastCheckedInAt: { type: Date, default: null },
  pausedAt: { type: Date, default: null },
  resumeAt: { type: Date, default: null },
  releasedAt: { type: Date, default: null },
  releaseCycleId: { type: String, default: null },
}, { timestamps: true });

safetyCheckInSchema.index({ status: 1, nextCheckInAt: 1 });
safetyCheckInSchema.index({ status: 1, nextReminderAt: 1, graceEndsAt: 1 });
safetyCheckInSchema.index({ status: 1, resumeAt: 1 });

export const SafetyCheckIn = mongoose.model('SafetyCheckIn', safetyCheckInSchema);
