/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Auth Controller
 * ═══════════════════════════════════════════════════════════════
 */

const authService = require('./auth.service');
const catchAsync = require('../../shared/catchAsync');
const { success } = require('../../shared/response');
const config = require('../../config');

/** POST /api/auth/register — Register a new student */
const register = catchAsync(async (req, res) => {
  const result = await authService.register(req.body);
  success(res, 201, result.message, { email: result.email });
});

/** POST /api/auth/verify-otp — Verify email OTP */
const verifyOtp = catchAsync(async (req, res) => {
  const result = await authService.verifyEmailOtp(req.body.email, req.body.otp);
  success(res, 200, result.message);
});

/** POST /api/auth/resend-otp — Resend verification OTP */
const resendOtp = catchAsync(async (req, res) => {
  const result = await authService.resendOtp(req.body.email);
  success(res, 200, result.message);
});

/** POST /api/auth/login — Login */
const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const meta = { ip: req.ip, userAgent: req.headers['user-agent'] };
  const result = await authService.login(email, password, meta);

  if (result.requiresOtp) {
    // Admin needs 2FA — don't issue tokens yet
    return success(res, 200, result.message, {
      requiresOtp: true,
      email: result.email,
    });
  }

  // Normal login — set refresh cookie and return tokens
  _setRefreshCookie(res, result.refreshToken);
  success(res, 200, 'Login successful.', {
    requiresOtp: false,
    user: result.user,
    accessToken: result.accessToken,
  });
});

/** POST /api/auth/verify-login-otp — Admin 2FA verification */
const verifyLoginOtp = catchAsync(async (req, res) => {
  const meta = { ip: req.ip, userAgent: req.headers['user-agent'] };
  const result = await authService.verifyLoginOtp(req.body.email, req.body.otp, meta);

  _setRefreshCookie(res, result.refreshToken);
  success(res, 200, 'Login verified.', {
    user: result.user,
    accessToken: result.accessToken,
  });
});

/** POST /api/auth/logout — Logout */
const logout = catchAsync(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;
  if (refreshToken) {
    await authService.logout(req.user.id, refreshToken);
  }

  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'strict',
  });

  success(res, 200, 'Logged out successfully.');
});

/** POST /api/auth/refresh — Refresh access token */
const refreshToken = catchAsync(async (req, res) => {
  const oldRefreshToken = req.cookies?.refreshToken;
  if (!oldRefreshToken) {
    return res.status(401).json({ status: 'fail', message: 'No refresh token provided.' });
  }

  const meta = { ip: req.ip, userAgent: req.headers['user-agent'] };
  const result = await authService.refreshAccessToken(oldRefreshToken, meta);

  _setRefreshCookie(res, result.refreshToken);
  success(res, 200, 'Token refreshed.', { accessToken: result.accessToken });
});

/** GET /api/auth/me — Get profile */
const getMe = catchAsync(async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  success(res, 200, 'Profile retrieved.', { user });
});

/** POST /api/auth/create-lecturer — Admin creates lecturer account */
const createLecturer = catchAsync(async (req, res) => {
  const result = await authService.createLecturerAccount(req.body);
  success(res, 201, 'Lecturer account created. Credentials sent via email.', result);
});

/** POST /api/auth/reset-password — Reset own password */
const resetPassword = catchAsync(async (req, res) => {
  const result = await authService.resetPassword(req.user.id, req.body.newPassword);
  success(res, 200, result.message);
});

/** GET /api/auth/users — Admin: list all users */
const listUsers = catchAsync(async (req, res) => {
  const result = await authService.listUsers(req.query);
  success(res, 200, 'Users retrieved.', result);
});

/** GET /api/auth/stats — Admin: platform statistics */
const getAdminStats = catchAsync(async (req, res) => {
  const result = await authService.getAdminStats();
  success(res, 200, 'Stats retrieved.', result);
});

// ── Private Helper ──
const _setRefreshCookie = (res, token) => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
};

module.exports = {
  register,
  verifyOtp,
  resendOtp,
  login,
  verifyLoginOtp,
  logout,
  refreshToken,
  getMe,
  createLecturer,
  resetPassword,
  listUsers,
  getAdminStats,
};
