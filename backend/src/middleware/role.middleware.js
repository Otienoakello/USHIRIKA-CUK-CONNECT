/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Role-Based Access Control (RBAC) Middleware
 * ═══════════════════════════════════════════════════════════════
 * 
 * Checks that the authenticated user has the required role(s)
 * to access a route. Must be used AFTER the auth middleware.
 * 
 * Usage:
 *   router.post('/units', authenticate, requireRole('lecturer', 'admin'), createUnit);
 *   router.patch('/endorse', authenticate, requireRole('lecturer'), endorseAnswer);
 * 
 * OWASP A01:2025 — Broken Access Control
 * ═══════════════════════════════════════════════════════════════
 */

const AppError = require('../shared/AppError');
const logger = require('../shared/logger');

/**
 * Factory that creates a middleware requiring specific role(s).
 * 
 * @param {...string} allowedRoles - Roles allowed to access this route
 * @returns {Function} Express middleware
 */
const requireRole = (...allowedRoles) => {
  return (req, _res, next) => {
    // Ensure authenticate middleware ran first
    if (!req.user) {
      return next(new AppError(401, 'Authentication required before role check.'));
    }

    // Check if user's role is in the allowed list
    if (!allowedRoles.includes(req.user.role)) {
      logger.warn('Access denied — insufficient role', {
        module: 'rbac',
        userId: req.user.id,
        userRole: req.user.role,
        requiredRoles: allowedRoles,
        path: req.originalUrl,
        method: req.method,
        ip: req.ip,
      });

      return next(new AppError(403, 'You do not have permission to perform this action.'));
    }

    next();
  };
};

module.exports = requireRole;
