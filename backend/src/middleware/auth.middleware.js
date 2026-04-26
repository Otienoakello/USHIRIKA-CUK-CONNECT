/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — JWT Authentication Middleware
 * ═══════════════════════════════════════════════════════════════
 * 
 * Extracts and verifies the JWT access token from the
 * Authorization header. Attaches decoded user to req.user.
 * 
 * Usage on routes:
 *   router.get('/profile', authenticate, controller.getProfile);
 * 
 * The middleware will:
 *   1. Extract token from "Bearer <token>" header
 *   2. Verify signature and expiration
 *   3. Attach { sub, role, pseudonym, idVerified } to req.user
 *   4. Reject with 401 if token is missing/invalid/expired
 * 
 * OWASP A01:2025 — Broken Access Control
 * OWASP A07:2025 — Authentication Failures
 * ═══════════════════════════════════════════════════════════════
 */

const { verifyAccessToken } = require('../utils/token.utils');
const AppError = require('../shared/AppError');
const logger = require('../shared/logger');

/**
 * Authentication middleware — verifies JWT and attaches user to request.
 */
const authenticate = (req, _res, next) => {
  try {
    // 1. Extract token from Authorization header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication required. Please provide a valid token.');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new AppError(401, 'Authentication required. Token is empty.');
    }

    // 2. Verify token signature and expiration
    const decoded = verifyAccessToken(token);

    // 3. Attach decoded payload to request
    req.user = {
      id: decoded.sub,
      role: decoded.role,
      pseudonym: decoded.pseudonym,
      idVerified: decoded.idVerified,
    };

    next();
  } catch (error) {
    // Handle specific JWT errors with clear messages
    if (error.name === 'TokenExpiredError') {
      logger.warn('Access token expired', {
        module: 'auth-middleware',
        ip: req.ip,
      });
      return next(new AppError(401, 'Access token has expired. Please refresh your token.'));
    }

    if (error.name === 'JsonWebTokenError') {
      logger.warn('Invalid access token', {
        module: 'auth-middleware',
        ip: req.ip,
        error: error.message,
      });
      return next(new AppError(401, 'Invalid access token.'));
    }

    // If it's already an AppError, pass it through
    if (error instanceof AppError) {
      return next(error);
    }

    // Unexpected errors
    return next(new AppError(401, 'Authentication failed.'));
  }
};

module.exports = authenticate;
