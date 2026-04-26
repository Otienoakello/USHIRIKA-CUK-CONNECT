/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Token Utilities
 * ═══════════════════════════════════════════════════════════════
 * 
 * JWT creation and verification for access + refresh tokens.
 * 
 * Access Token:  Short-lived (15m), contains user ID + role + pseudonym
 * Refresh Token: Long-lived (7d), contains only user ID
 * 
 * SECURITY:
 *   - Access tokens carry minimal claims (no sensitive data)
 *   - Refresh tokens stored hashed in database
 *   - HS256 signing (symmetric) — suitable for monolith
 * 
 * OWASP A04:2025 — Cryptographic Failures
 * ═══════════════════════════════════════════════════════════════
 */

const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * Sign an access token (short-lived, used for API auth).
 * 
 * @param {Object} user - User document from MongoDB
 * @param {string} user._id - User's MongoDB ObjectId
 * @param {string} user.role - User's role (student/lecturer/admin)
 * @param {string} user.pseudonym - User's display pseudonym
 * @param {boolean} user.idVerified - Whether National ID is verified
 * @returns {string} Signed JWT
 */
const signAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      pseudonym: user.pseudonym,
      idVerified: user.idVerified || false,
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn }
  );
};

/**
 * Sign a refresh token (long-lived, stored in HttpOnly cookie).
 * Contains ONLY the user ID — minimal payload.
 * 
 * @param {string} userId - User's MongoDB ObjectId string
 * @returns {string} Signed JWT
 */
const signRefreshToken = (userId) => {
  return jwt.sign(
    { sub: userId },
    config.jwt.refreshSecret,
    { expiresIn: config.jwt.refreshExpiresIn }
  );
};

/**
 * Verify and decode an access token.
 * Throws jwt.JsonWebTokenError or jwt.TokenExpiredError on failure.
 * 
 * @param {string} token - JWT string
 * @returns {Object} Decoded payload
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, config.jwt.secret);
};

/**
 * Verify and decode a refresh token.
 * 
 * @param {string} token - JWT string
 * @returns {Object} Decoded payload
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, config.jwt.refreshSecret);
};

/**
 * Decode a token WITHOUT verification (for inspection only).
 * WARNING: Do NOT trust decoded data without verification.
 * 
 * @param {string} token - JWT string
 * @returns {Object|null} Decoded payload or null
 */
const decodeToken = (token) => {
  return jwt.decode(token);
};

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken,
};
