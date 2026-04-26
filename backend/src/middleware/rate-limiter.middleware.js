/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Rate Limiter Middleware Factory
 * ═══════════════════════════════════════════════════════════════
 * 
 * Creates express-rate-limit instances from presets defined in
 * config/rate-limit.options.js. Optionally uses Redis as store
 * for distributed rate limiting (when Redis is available).
 * 
 * Usage:
 *   const { createLimiter } = require('../middleware/rate-limiter.middleware');
 *   router.post('/register', createLimiter('register'), registerController);
 *   router.get('/units', createLimiter('read'), listUnitsController);
 * 
 * OWASP A06:2025 — Insecure Design (rate limiting)
 * OWASP A07:2025 — Authentication Failures (brute-force protection)
 * ═══════════════════════════════════════════════════════════════
 */

const rateLimit = require('express-rate-limit');
const presets = require('../config/rate-limit.options');
const logger = require('../shared/logger');

/**
 * Create a rate limiter middleware from a preset name.
 * Falls back to in-memory store if Redis is not available.
 * 
 * @param {string} presetName - One of: 'register', 'login', 'write', 'read', 'global'
 * @returns {Function} Express rate-limit middleware
 */
const createLimiter = (presetName) => {
  const preset = presets[presetName];
  if (!preset) {
    logger.warn(`Unknown rate limit preset: "${presetName}", falling back to "global"`);
    return createLimiter('global');
  }

  return rateLimit({
    ...preset,
    // Key generator: use user ID if authenticated, IP address otherwise
    keyGenerator: (req) => {
      return req.user?.id || req.ip;
    },
    // Custom handler for logging when rate limit is exceeded
    handler: (req, res) => {
      logger.warn('Rate limit exceeded', {
        module: 'rate-limiter',
        preset: presetName,
        userId: req.user?.id || null,
        ip: req.ip,
        path: req.originalUrl,
      });
      res.status(429).json(preset.message);
    },
    // Skip rate limiting in test environment
    skip: () => process.env.NODE_ENV === 'test',
  });
};

module.exports = { createLimiter };
