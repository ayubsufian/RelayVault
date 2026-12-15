import mongoose, { Schema } from 'mongoose';

const handoffAttachmentTokenSchema = new Schema(
  {
    handoffId: {
      type: Schema.Types.ObjectId,
      ref: 'Handoff',
      required: true,
      index: true,
    },
    attachmentId: {
      type: Schema.Types.ObjectId,
      ref: 'HandoffAttachment',
      required: true,
    },
    recipientIndex: {
      type: Number,
      required: true,
      min: 0,
      max: 49,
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
  },
  { timestamps: true },
);

handoffAttachmentTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const HandoffAttachmentToken = mongoose.model(
  'HandoffAttachmentToken',
  handoffAttachmentTokenSchema,
);
