/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — User Model (Mongoose Schema)
 * ═══════════════════════════════════════════════════════════════
 */

const mongoose = require('mongoose');
const { ROLES, USER_STATUS } = require('../../shared/constants');

const userSchema = new mongoose.Schema(
  {
    // ── Identity ──
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        'Please provide a valid email address',
      ],
    },

    registrationNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    // ── Authentication ──
    hashedPassword: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },

    role: {
      type: String,
      enum: Object.values(ROLES),
      required: [true, 'Role is required'],
      default: ROLES.STUDENT,
    },

    status: {
      type: String,
      enum: Object.values(USER_STATUS),
      default: USER_STATUS.PENDING,
    },

    // ── Anonymity ──
    pseudonym: {
      type: String,
      unique: true,
      required: [true, 'Pseudonym is required'],
    },

    // ── Email Verification ──
    emailVerified: {
      type: Boolean,
      default: false,
    },

    emailOtp: {
      type: String,
      select: false,
    },

    emailOtpExpiresAt: {
      type: Date,
      select: false,
    },

    // ── Lecturer: first-login password reset ──
    mustResetPassword: {
      type: Boolean,
      default: false,
    },

    // ── Sessions: Refresh tokens (max 5 active) ──
    refreshTokens: [
      {
        tokenHash: { type: String, required: true },
        userAgent: { type: String },
        ip: { type: String },
        expiresAt: { type: Date, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],

    // ── Reputation ──
    reputationScore: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.hashedPassword;
        delete ret.refreshTokens;
        delete ret.emailOtp;
        delete ret.emailOtpExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// ── Indexes ──
// Note: email, pseudonym, registrationNumber already have indexes via `unique: true`
userSchema.index({ role: 1, status: 1 });

const User = mongoose.model('User', userSchema);

module.exports = User;
