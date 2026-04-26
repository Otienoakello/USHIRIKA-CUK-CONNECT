/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — 404 Not Found Handler
 * ═══════════════════════════════════════════════════════════════
 * 
 * Catches any request that doesn't match a registered route.
 * Must be placed AFTER all route registrations.
 * ═══════════════════════════════════════════════════════════════
 */

const AppError = require('../shared/AppError');

const notFoundHandler = (req, _res, next) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

module.exports = notFoundHandler;
