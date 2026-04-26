/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Auth Service (Business Logic)
 * ═══════════════════════════════════════════════════════════════
 *
 * - Registration (students only, email OTP verification)
 * - Login (password-based, admin gets OTP 2FA)
 * - Lecturer account creation (by admin)
 * - Password reset (for lecturer first login)
 * ═══════════════════════════════════════════════════════════════
 */

const User = require('./auth.model');
const { hashPassword, comparePassword } = require('../../utils/password.utils');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../../utils/token.utils');
const { hashSHA256, generatePseudonym } = require('../../utils/crypto.utils');
const AppError = require('../../shared/AppError');
const config = require('../../config');
const logger = require('../../shared/logger');
const emailService = require('../../services/email.service');

const log = logger.child({ module: 'auth-service' });

// ── Helper: generate 6-digit OTP ──
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// ── Helper: generate unique pseudonym ──
const _generateUniquePseudonym = async () => {
  let pseudonym;
  let isUnique = false;
  let attempts = 0;
  while (!isUnique && attempts < 10) {
    pseudonym = generatePseudonym();
    const exists = await User.findOne({ pseudonym });
    if (!exists) isUnique = true;
    attempts++;
  }
  if (!isUnique) {
    throw new AppError(500, 'Failed to generate unique pseudonym. Please try again.');
  }
  return pseudonym;
};

/**
 * Register a new student.
 * Creates account with pending status → sends OTP email.
 */
const register = async (userData) => {
  // Check duplicate email
  const existingUser = await User.findOne({ email: userData.email });
  if (existingUser) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  // Hash password
  const hashedPwd = await hashPassword(userData.password);

  // Generate pseudonym
  const pseudonym = await _generateUniquePseudonym();

  // Generate OTP
  const otp = generateOTP();

  // Create user (status: pending, emailVerified: false)
  const user = await User.create({
    name: userData.name,
    email: userData.email,
    hashedPassword: hashedPwd,
    role: 'student',
    pseudonym,
    registrationNumber: userData.registrationNumber,
    emailOtp: otp,
    status: 'pending',
    emailVerified: false,
  });

  // Send verification email
  try {
    await emailService.sendVerificationOTP(user.email, otp, user.name);
  } catch (err) {
    log.error('Failed to send verification email', { email: user.email, error: err.message });
  }

  log.info('Student registered — OTP sent', { userId: user._id, email: user.email });

  return {
    message: 'Registration successful. Please check your email for the verification code.',
    email: user.email,
  };
};

/**
 * Verify email OTP (registration completion).
 */
const verifyEmailOtp = async (email, otp) => {
  const user = await User.findOne({ email }).select('+emailOtp +emailOtpExpiresAt');
  if (!user) {
    throw new AppError(404, 'No account found with this email.');
  }

  if (user.emailVerified && user.status === 'active') {
    throw new AppError(400, 'Email is already verified.');
  }

  if (!user.emailOtp || user.emailOtp !== otp) {
    throw new AppError(400, 'Invalid verification code.');
  }

  // Activate account
  user.emailVerified = true;
  user.status = 'active';
  user.emailOtp = undefined;
  await user.save();

  log.info('Email verified — account activated', { userId: user._id });

  return { message: 'Email verified successfully! You can now log in.' };
};

/**
 * Resend verification OTP.
 */
const resendOtp = async (email) => {
  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError(404, 'No account found with this email.');
  }

  if (user.emailVerified && user.status === 'active' && user.role !== 'admin') {
    throw new AppError(400, 'Email is already verified.');
  }

  const otp = generateOTP();

  user.emailOtp = otp;
  await user.save();

  try {
    if (user.role === 'admin') {
      await emailService.sendLoginOTP(email, otp);
    } else {
      await emailService.sendVerificationOTP(email, otp, user.name);
    }
  } catch (err) {
    log.error('Failed to resend OTP', { email, error: err.message });
  }

  return { message: 'A new verification code has been sent to your email.' };
};

/**
 * Login.
 * - Students/Lecturers: direct login (if email verified)
 * - Admin: password check → send OTP → require second step
 */
const login = async (email, password, meta = {}) => {
  const user = await User.findOne({ email }).select('+hashedPassword');
  if (!user) {
    throw new AppError(401, 'Invalid credentials.');
  }

  // Check account status
  if (user.status === 'suspended') {
    throw new AppError(403, 'Your account has been suspended. Contact an administrator.');
  }

  // Check email verification (students must verify; lecturers/admin are pre-verified)
  if (!user.emailVerified && user.role === 'student') {
    throw new AppError(403, 'Please verify your email before logging in. Check your inbox for the verification code.');
  }

  // Verify password
  const isPasswordCorrect = await comparePassword(password, user.hashedPassword);
  if (!isPasswordCorrect) {
    throw new AppError(401, 'Invalid credentials.');
  }

  // ── Admin 2FA: send OTP, don't issue tokens yet ──
  if (user.role === 'admin') {
    const otp = generateOTP();
    user.emailOtp = otp;
    await user.save();

    try {
      await emailService.sendLoginOTP(email, otp);
    } catch (err) {
      log.error('Failed to send admin login OTP', { email, error: err.message });
    }

    log.info('Admin login — OTP sent for 2FA', { userId: user._id });

    return {
      requiresOtp: true,
      message: 'Verification code sent to your email.',
      email: user.email,
    };
  }

  // ── Students / Lecturers: direct login ──
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user._id.toString());
  await _storeRefreshToken(user, refreshToken, meta);

  log.info('User logged in', { userId: user._id, role: user.role });

  return {
    requiresOtp: false,
    user: _sanitizeUser(user),
    accessToken,
    refreshToken,
  };
};

/**
 * Verify admin login OTP (completes 2FA).
 */
const verifyLoginOtp = async (email, otp, meta = {}) => {
  const user = await User.findOne({ email }).select('+emailOtp +emailOtpExpiresAt');
  if (!user || user.role !== 'admin') {
    throw new AppError(401, 'Invalid request.');
  }

  if (!user.emailOtp || user.emailOtp !== otp) {
    throw new AppError(400, 'Invalid verification code.');
  }

  // Clear OTP
  user.emailOtp = undefined;
  await user.save();

  // Issue tokens
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user._id.toString());
  await _storeRefreshToken(user, refreshToken, meta);

  log.info('Admin login verified via OTP', { userId: user._id });

  return {
    user: _sanitizeUser(user),
    accessToken,
    refreshToken,
  };
};

/**
 * Logout — revoke refresh token.
 */
const logout = async (userId, refreshToken) => {
  const tokenHash = hashSHA256(refreshToken);
  await User.findByIdAndUpdate(userId, {
    $pull: { refreshTokens: { tokenHash } },
  });
  log.info('User logged out', { userId });
};

/**
 * Refresh token rotation.
 */
const refreshAccessToken = async (oldRefreshToken, meta = {}) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(oldRefreshToken);
  } catch (error) {
    throw new AppError(401, 'Invalid or expired refresh token.');
  }

  const tokenHash = hashSHA256(oldRefreshToken);
  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError(401, 'User not found.');
  }

  const tokenEntry = user.refreshTokens.find((t) => t.tokenHash === tokenHash);
  if (!tokenEntry) {
    log.error('Refresh token reuse detected', { userId: user._id, ip: meta.ip });
    user.refreshTokens = [];
    await user.save();
    throw new AppError(401, 'Refresh token has been revoked. Please login again.');
  }

  user.refreshTokens = user.refreshTokens.filter((t) => t.tokenHash !== tokenHash);

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user._id.toString());
  await _storeRefreshToken(user, newRefreshToken, meta);

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

/**
 * Get current user profile.
 */
const getProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(404, 'User not found.');
  }
  return _sanitizeUser(user);
};

/**
 * Create a lecturer account (admin only).
 * Generates temp password, sends credentials via email.
 */
const createLecturerAccount = async (data) => {
  // Reject student emails — lecturers must not use @student.cuk.ac.ke
  if (data.email.toLowerCase().endsWith('@student.cuk.ac.ke')) {
    throw new AppError(400, 'A student email (@student.cuk.ac.ke) cannot be used for a lecturer account.');
  }

  // Check duplicate
  const existing = await User.findOne({ email: data.email });
  if (existing) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  // Generate temp password
  const tempPassword = 'Lect@' + Math.random().toString(36).substring(2, 8).toUpperCase() + '1';
  const hashedPwd = await hashPassword(tempPassword);
  const pseudonym = await _generateUniquePseudonym();

  const user = await User.create({
    name: data.name,
    email: data.email,
    hashedPassword: hashedPwd,
    role: 'lecturer',
    pseudonym,
    status: 'active',
    emailVerified: true,
    mustResetPassword: true,
  });

  // Send credentials email
  try {
    await emailService.sendLecturerCredentials(data.email, data.name, tempPassword);
  } catch (err) {
    log.error('Failed to send lecturer credentials email', { email: data.email, error: err.message });
  }

  log.info('Lecturer account created by admin', { lecturerId: user._id, email: data.email });

  return {
    lecturer: _sanitizeUser(user),
    tempPasswordForDevOnly: config.isDevelopment ? tempPassword : undefined,
  };
};

/**
 * Reset password (for lecturer first login or user-initiated).
 */
const resetPassword = async (userId, newPassword) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(404, 'User not found.');
  }

  const hashedPwd = await hashPassword(newPassword);
  user.hashedPassword = hashedPwd;
  user.mustResetPassword = false;
  await user.save();

  log.info('Password reset', { userId });

  return { message: 'Password updated successfully.' };
};

/**
 * List all users (admin only).
 */
const listUsers = async (query = {}) => {
  const { role, page = 1, limit = 50 } = query;
  const filter = {};
  if (role) filter.role = role;

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return { users, total, page, totalPages: Math.ceil(total / limit) };
};

/**
 * Get platform statistics (admin dashboard).
 */
const getAdminStats = async () => {
  const { Unit } = require('../units/units.model');
  const Question = require('../questions/questions.model');
  const Answer = require('../answers/answers.model');

  const [
    totalUsers,
    totalStudents,
    totalLecturers,
    totalUnits,
    totalQuestions,
    totalAnswers,
    recentUsers,
    recentQuestions,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'lecturer' }),
    Unit.countDocuments(),
    Question.countDocuments(),
    Answer.countDocuments(),
    User.find().sort({ createdAt: -1 }).limit(5).lean(),
    Question.find()
      .populate('authorId', 'pseudonym role')
      .populate('unitId', 'code name')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  return {
    counts: {
      totalUsers,
      totalStudents,
      totalLecturers,
      totalUnits,
      totalQuestions,
      totalAnswers,
    },
    recentUsers: recentUsers.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      createdAt: u.createdAt,
    })),
    recentQuestions: recentQuestions.map((q) => ({
      id: q._id,
      title: q.title,
      author: q.authorId?.pseudonym || 'Unknown',
      authorRole: q.authorId?.role || 'unknown',
      unit: q.unitId?.code || 'N/A',
      unitName: q.unitId?.name || 'N/A',
      createdAt: q.createdAt,
    })),
  };
};

// ══════════════════════════════════════════════════════════════
// PRIVATE HELPERS
// ══════════════════════════════════════════════════════════════

const _storeRefreshToken = async (user, refreshToken, meta = {}) => {
  const tokenHash = hashSHA256(refreshToken);

  const match = config.jwt.refreshExpiresIn.match(/^(\d+)([dhms])$/);
  let expiresMs = 7 * 24 * 60 * 60 * 1000;
  if (match) {
    const [, num, unit] = match;
    const multipliers = { d: 86400000, h: 3600000, m: 60000, s: 1000 };
    expiresMs = parseInt(num, 10) * (multipliers[unit] || 86400000);
  }

  const tokenEntry = {
    tokenHash,
    userAgent: meta.userAgent || 'unknown',
    ip: meta.ip || 'unknown',
    expiresAt: new Date(Date.now() + expiresMs),
  };

  const freshUser = await User.findById(user._id);
  freshUser.refreshTokens.push(tokenEntry);

  if (freshUser.refreshTokens.length > config.maxRefreshTokens) {
    freshUser.refreshTokens.sort((a, b) => a.createdAt - b.createdAt);
    freshUser.refreshTokens = freshUser.refreshTokens.slice(-config.maxRefreshTokens);
  }

  freshUser.refreshTokens = freshUser.refreshTokens.filter(
    (t) => t.expiresAt > new Date()
  );

  await freshUser.save();
};

const _sanitizeUser = (user) => {
  const obj = typeof user.toJSON === 'function' ? user.toJSON() : user;
  return {
    id: obj._id,
    name: obj.name,
    email: obj.email,
    role: obj.role,
    pseudonym: obj.pseudonym,
    status: obj.status,
    emailVerified: obj.emailVerified,
    mustResetPassword: obj.mustResetPassword,
    registrationNumber: obj.registrationNumber,
    reputationScore: obj.reputationScore,
    createdAt: obj.createdAt,
  };
};

module.exports = {
  register,
  verifyEmailOtp,
  resendOtp,
  login,
  verifyLoginOtp,
  logout,
  refreshAccessToken,
  getProfile,
  createLecturerAccount,
  resetPassword,
  listUsers,
  getAdminStats,
};
