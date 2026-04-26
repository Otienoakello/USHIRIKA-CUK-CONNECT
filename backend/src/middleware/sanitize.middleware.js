/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Input Sanitization Middleware
 * ═══════════════════════════════════════════════════════════════
 * 
 * Two-layer sanitization applied to ALL incoming requests:
 * 
 * Layer 1: express-mongo-sanitize
 *   Strips MongoDB operators ($, .) from req.body, req.query,
 *   req.params — prevents NoSQL injection like { "$gt": "" }
 * 
 * Layer 2: xss-clean  
 *   Strips <script> tags and other XSS payloads from user input.
 *   Prevents stored XSS in question/answer bodies.
 * 
 * OWASP A05:2025 — Injection Prevention
 * ═══════════════════════════════════════════════════════════════
 */

const mongoSanitize = require('express-mongo-sanitize');
const xssClean = require('xss-clean');

/**
 * Returns an array of sanitization middleware to be applied in order.
 * Usage in app.js: app.use(...sanitizationMiddleware());
 */
const sanitizationMiddleware = () => [
  // Layer 1: Strip MongoDB operators (prevents NoSQL injection)
  mongoSanitize({
    replaceWith: '_', // Replace $ and . with underscore
  }),

  // Layer 2: Strip XSS payloads (prevents stored/reflected XSS)
  xssClean(),
];

module.exports = sanitizationMiddleware;
