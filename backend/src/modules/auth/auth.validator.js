/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Auth Validators (Zod Schemas)
 * ═══════════════════════════════════════════════════════════════
 */

const { z } = require('zod');

/**
 * POST /api/auth/register — Students only
 */
const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Must be a valid email address'),

  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password cannot exceed 128 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/\d/, 'Password must contain at least one digit'),

  registrationNumber: z
    .string()
    .trim()
    .min(1, 'Registration number is required'),
});

/**
 * POST /api/auth/login
 */
const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Must be a valid email address'),

  password: z
    .string()
    .min(1, 'Password is required'),
});

/**
 * POST /api/auth/verify-otp
 */
const verifyOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Must be a valid email address'),

  otp: z
    .string()
    .length(6, 'OTP must be exactly 6 digits')
    .regex(/^\d{6}$/, 'OTP must contain only digits'),
});

/**
 * POST /api/auth/create-lecturer (admin only)
 */
const createLecturerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Must be a valid email address'),
});

/**
 * POST /api/auth/reset-password
 */
const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password cannot exceed 128 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/\d/, 'Password must contain at least one digit'),
});

module.exports = {
  registerSchema,
  loginSchema,
  verifyOtpSchema,
  createLecturerSchema,
  resetPasswordSchema,
};
