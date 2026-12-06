import mongoose, { Schema } from 'mongoose';

const emailChangeSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  newEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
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
}, { timestamps: true });

emailChangeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const EmailChange = mongoose.model('EmailChange', emailChangeSchema);
