/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — CORS Configuration
 * ═══════════════════════════════════════════════════════════════
 * 
 * Strict CORS whitelist. Only approved origins can make requests.
 * In production, requests without an Origin header are rejected.
 * 
 * SECURITY: Never use origin: '*' with credentials: true.
 * ═══════════════════════════════════════════════════════════════
 */

const config = require('./index');
const logger = require('../shared/logger');

const corsOptions = {
  /**
   * Origin validator — checks every request against the whitelist.
   * @param {string|undefined} origin - The requesting origin
   * @param {Function} callback - CORS callback
   */
  origin: (origin, callback) => {
    // In production, block requests with no origin header
    if (!origin && config.isProduction) {
      return callback(new Error('CORS: Origin header required in production'), false);
    }

    // Allow requests with no origin in development (Postman, curl, etc.)
    if (!origin && config.isDevelopment) {
      return callback(null, true);
    }

    // Check against whitelist
    if (config.cors.origins.includes(origin)) {
      return callback(null, true);
    }

    // Log and reject unauthorized origins
    logger.warn('CORS violation attempt', { origin });
    return callback(new Error(`CORS: Origin '${origin}' not allowed`), false);
  },

  // Allow cookies (refresh tokens in HttpOnly cookies)
  credentials: true,

  // Only the HTTP methods we actually use
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],

  // Headers the client can send
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Correlation-ID', 'X-CSRF-Token'],

  // Headers the client can read from responses
  exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],

  // Cache preflight responses for 24 hours
  maxAge: 86400,

  // Some legacy browsers choke on 200 for OPTIONS
  optionsSuccessStatus: 204,
};

module.exports = corsOptions;
