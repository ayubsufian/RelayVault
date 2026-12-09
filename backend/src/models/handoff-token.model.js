import mongoose, { Schema } from 'mongoose';

const handoffTokenSchema = new Schema(
  {
    handoffId: {
      type: Schema.Types.ObjectId,
      ref: 'Handoff',
      required: true,
      index: true,
    },
    recipientIndex: {
      type: Number,
      min: 0,
      max: 49,
      default: null,
      validate: (value) => value === null || Number.isInteger(value),
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    usedAt: {
      type: Date,
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

handoffTokenSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 },
);
handoffTokenSchema.index(
  { handoffId: 1, recipientIndex: 1 },
  {
    unique: true,
    name: 'handoffId_1_recipientIndex_1_unique',
    partialFilterExpression: { recipientIndex: { $type: 'number' } },
  },
);

export const HandoffToken = mongoose.model('HandoffToken', handoffTokenSchema);
