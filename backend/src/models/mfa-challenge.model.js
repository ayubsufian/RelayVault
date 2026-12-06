import mongoose, { Schema } from 'mongoose';

const mfaChallengeSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    challengeHash: {
      type: String,
      required: true,
      unique: true,
    },
    authMethods: {
      type: [String],
      enum: ['pwd', 'google'],
      required: true,
      default: ['pwd'],
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    usedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

mfaChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const MfaChallenge = mongoose.model('MfaChallenge', mfaChallengeSchema);
