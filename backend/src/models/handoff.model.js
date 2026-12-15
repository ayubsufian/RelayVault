import mongoose, { Schema } from 'mongoose';

const handoffSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minLength: 1,
      maxLength: 120,
    },
    instructionsEncrypted: {
      type: String,
      default: null,
    },
    sections: {
      type: [{
        _id: false,
        sectionId: { type: String, required: true, maxlength: 64 },
        recipientHashes: {
          type: [String],
          required: true,
          validate: { validator: (values) => values.length >= 1 && values.length <= 50 },
        },
        contentEncrypted: { type: String, required: true },
      }],
      default: [],
    },
    attachmentCount: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    attachmentBytes: {
      type: Number,
      min: 0,
      max: 20 * 1024 * 1024,
      default: 0,
    },
    recipientEmails: {
      type: [String],
      required: true,
      validate: { validator: (emails) => emails.length >= 1 && emails.length <= 50 },
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    maxOpenCount: {
      type: Number,
      min: 1,
      max: 50,
      default: 1,
      validate: Number.isInteger,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'active', 'viewed', 'revoked', 'expired'],
      default: 'draft',
      index: true,
    },
    viewedAt: {
      type: Date,
      default: null,
    },
    viewedRecipientIndex: {
      type: Number,
      min: 0,
      max: 49,
      default: null,
      validate: (value) => value === null || Number.isInteger(value),
    },
    openedRecipients: {
      type: [{
        _id: false,
        recipientIndex: {
          type: Number,
          min: 0,
          max: 49,
          default: null,
          validate: (value) => value === null || Number.isInteger(value),
        },
        openedAt: { type: Date, required: true },
      }],
      default: [],
    },
    recipientTrackingEnabled: {
      type: Boolean,
      default: false,
    },
    sharedAt: {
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

handoffSchema.index({ ownerId: 1, createdAt: -1 });

export const Handoff = mongoose.model('Handoff', handoffSchema);
