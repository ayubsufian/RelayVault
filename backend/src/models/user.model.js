import mongoose, { Schema } from 'mongoose';
import bcrypt from 'bcrypt';

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: false,
      trim: true,
      minLength: 1,
      maxLength: 80,
    },
    password: {
      type: String,
      minLength: 6,
      maxLength: 72,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    sessionVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    profilePictureData: {
      type: Buffer,
      select: false,
    },
    profilePictureVersion: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

const SALT_ROUNDS = 12;

userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) {
    return;
  }

  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

export const User = mongoose.model('User', userSchema);
