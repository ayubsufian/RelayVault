import mongoose, { Schema } from 'mongoose';

const handoffAttachmentSchema = new Schema(
  {
    handoffId: {
      type: Schema.Types.ObjectId,
      ref: 'Handoff',
      required: true,
    },
    sectionId: {
      type: String,
      required: true,
      maxlength: 64,
    },
    uploadId: {
      type: String,
      maxlength: 64,
      default: null,
    },
    uploadFingerprint: {
      type: String,
      maxlength: 64,
      default: null,
    },
    metadataEncrypted: {
      type: String,
      required: true,
    },
    payloadEncrypted: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
      min: 1,
      max: 5 * 1024 * 1024,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true },
);

handoffAttachmentSchema.index({ handoffId: 1, sectionId: 1, createdAt: 1 });
handoffAttachmentSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
handoffAttachmentSchema.index(
  { handoffId: 1, uploadId: 1 },
  { unique: true, partialFilterExpression: { uploadId: { $type: 'string' } } },
);

export const HandoffAttachment = mongoose.model('HandoffAttachment', handoffAttachmentSchema);
