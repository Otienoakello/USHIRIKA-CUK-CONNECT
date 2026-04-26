/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Auth Routes
 * ═══════════════════════════════════════════════════════════════
 *
 * Public:  register, login, verify-otp, resend-otp, verify-login-otp, refresh
 * Protected: logout, me, reset-password
 * Admin only: create-lecturer, users
 * ═══════════════════════════════════════════════════════════════
 */

const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const authenticate = require('../../middleware/auth.middleware');
const requireRole = require('../../middleware/role.middleware');
const validate = require('../../middleware/validate.middleware');
const {
  registerSchema,
  loginSchema,
  verifyOtpSchema,
  createLecturerSchema,
  resetPasswordSchema,
} = require('./auth.validator');

// ── Public Routes ──

// POST /api/auth/register (students only)
router.post(
  '/register',
  validate({ body: registerSchema }),
  authController.register
);

// POST /api/auth/login
router.post(
  '/login',
  validate({ body: loginSchema }),
  authController.login
);

// POST /api/auth/verify-otp (email verification after registration)
router.post(
  '/verify-otp',
  validate({ body: verifyOtpSchema }),
  authController.verifyOtp
);

// POST /api/auth/resend-otp
router.post(
  '/resend-otp',
  authController.resendOtp
);

// POST /api/auth/verify-login-otp (admin 2FA)
router.post(
  '/verify-login-otp',
  validate({ body: verifyOtpSchema }),
  authController.verifyLoginOtp
);

// POST /api/auth/refresh
router.post(
  '/refresh',
  authController.refreshToken
);

// ── Protected Routes (require JWT) ──

// POST /api/auth/logout
router.post('/logout', authenticate, authController.logout);

// GET /api/auth/me
router.get('/me', authenticate, authController.getMe);

// POST /api/auth/reset-password
router.post(
  '/reset-password',
  authenticate,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);

// ── Admin-only Routes ──

// POST /api/auth/create-lecturer
router.post(
  '/create-lecturer',
  authenticate,
  requireRole('admin'),
  validate({ body: createLecturerSchema }),
  authController.createLecturer
);

// GET /api/auth/users
router.get(
  '/users',
  authenticate,
  requireRole('admin'),
  authController.listUsers
);

// GET /api/auth/stats (admin dashboard stats)
router.get(
  '/stats',
  authenticate,
  requireRole('admin'),
  authController.getAdminStats
);

module.exports = router;
