import mongoose, { Schema } from 'mongoose';

const googleLoginGrantSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    codeHash: {
      type: String,
      required: true,
      unique: true,
    },
    bindingHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    usedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

googleLoginGrantSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const GoogleLoginGrant = mongoose.model(
  'GoogleLoginGrant',
  googleLoginGrantSchema,
);
