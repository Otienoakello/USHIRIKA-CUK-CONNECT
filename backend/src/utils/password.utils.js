/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Password Utilities
 * ═══════════════════════════════════════════════════════════════
 * 
 * Bcrypt password hashing and comparison.
 * Cost factor: 12 rounds (balances security vs performance).
 * 
 * SECURITY:
 *   - Passwords are NEVER stored in plaintext
 *   - Passwords are NEVER logged or returned in API responses
 *   - bcrypt includes salt automatically, preventing rainbow table attacks
 * 
 * OWASP A04:2025 — Cryptographic Failures
 * OWASP A07:2025 — Authentication Failures
 * ═══════════════════════════════════════════════════════════════
 */

const bcrypt = require('bcryptjs');
const config = require('../config');

/**
 * Hash a plaintext password using bcrypt.
 * 
 * @param {string} password - Plaintext password
 * @returns {Promise<string>} Bcrypt hash
 */
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(config.bcryptRounds);
  return bcrypt.hash(password, salt);
};

/**
 * Compare a plaintext password against a bcrypt hash.
 * Uses constant-time comparison to prevent timing attacks.
 * 
 * @param {string} password - Plaintext password attempt
 * @param {string} hash - Stored bcrypt hash
 * @returns {Promise<boolean>} True if password matches
 */
const comparePassword = async (password, hash) => {
  return bcrypt.compare(password, hash);
};

module.exports = { hashPassword, comparePassword };
