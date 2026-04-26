/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Auth Module Barrel Export
 * ═══════════════════════════════════════════════════════════════
 * 
 * Public API of the auth module. Other modules should ONLY
 * import from this file — never from internal files directly.
 * 
 * Exports:
 *   - router: Express router for /api/auth/*
 *   - authService: For cross-module queries (e.g., checking user existence)
 *   - User: The Mongoose model (for read-only queries by other modules)
 * ═══════════════════════════════════════════════════════════════
 */

const router = require('./auth.routes');
const authService = require('./auth.service');
const User = require('./auth.model');

module.exports = {
  router,
  authService,
  User,
};
