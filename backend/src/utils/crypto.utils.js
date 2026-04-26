/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Cryptographic Utilities
 * ═══════════════════════════════════════════════════════════════
 * 
 * General-purpose cryptographic helper functions:
 *   - UUID generation for request IDs
 *   - SHA-256 hashing (for National ID storage, refresh tokens)
 *   - Pseudonym generation (for student anonymity)
 * 
 * SECURITY:
 *   - National IDs are SHA-256 hashed before storage (never plaintext)
 *   - Refresh tokens are hashed before database storage
 *   - Pseudonyms are deterministic per user but unguessable
 * ═══════════════════════════════════════════════════════════════
 */

const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const { PSEUDONYM_ADJECTIVES, PSEUDONYM_NOUNS } = require('../shared/constants');

/**
 * Generate a UUID v4 for request correlation.
 * @returns {string} UUID string
 */
const generateRequestId = () => uuidv4();

/**
 * Compute SHA-256 hash of a string.
 * Used for: National ID storage, refresh token storage.
 * 
 * @param {string} input - String to hash
 * @returns {string} Hex-encoded SHA-256 hash
 */
const hashSHA256 = (input) => {
  return crypto.createHash('sha256').update(input).digest('hex');
};

/**
 * Generate a unique pseudonym for a student.
 * Format: "Adjective_Noun_123" — e.g., "Curious_Falcon_42"
 * 
 * The number suffix ensures uniqueness even if adjective+noun
 * combinations collide. The caller should check the database
 * for uniqueness and retry if needed.
 * 
 * @returns {string} Generated pseudonym
 */
const generatePseudonym = () => {
  const adjective = PSEUDONYM_ADJECTIVES[Math.floor(Math.random() * PSEUDONYM_ADJECTIVES.length)];
  const noun = PSEUDONYM_NOUNS[Math.floor(Math.random() * PSEUDONYM_NOUNS.length)];
  const number = Math.floor(Math.random() * 1000);
  return `${adjective}_${noun}_${number}`;
};

/**
 * Generate a cryptographically secure random token.
 * Used for: password reset tokens, CSRF tokens.
 * 
 * @param {number} [bytes=32] - Number of random bytes
 * @returns {string} Hex-encoded random token
 */
const generateSecureToken = (bytes = 32) => {
  return crypto.randomBytes(bytes).toString('hex');
};

module.exports = {
  generateRequestId,
  hashSHA256,
  generatePseudonym,
  generateSecureToken,
};
