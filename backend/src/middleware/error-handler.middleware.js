/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Centralized Error Handler
 * ═══════════════════════════════════════════════════════════════
 * 
 * Express error-handling middleware (4 params: err, req, res, next).
 * This is the LAST middleware in the chain — catches everything.
 * 
 * Distinguishes:
 *   - Operational errors (AppError): Send message to client
 *   - Programming errors (TypeError, etc.): Log + send generic 500
 *   - Mongoose validation errors: Convert to 422 with field errors
 *   - Mongoose duplicate key errors: Convert to 409
 * 
 * SECURITY:
 *   - NEVER exposes stack traces in production
 *   - NEVER exposes file paths or query details
 *   - Logs full error internally for debugging
 * 
 * OWASP A02:2025 — Security Misconfiguration
 * OWASP A10:2025 — Mishandling of Exceptional Conditions
 * ═══════════════════════════════════════════════════════════════
 */

const AppError = require('../shared/AppError');
const logger = require('../shared/logger');
const config = require('../config');

/**
 * Centralized error handler middleware.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  // Default values
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors || null;

  // ── Mongoose Validation Error → 422 ──
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 422;
    message = 'Validation failed.';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // ── Mongoose Duplicate Key Error → 409 ──
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with this ${field} already exists.`;
    errors = [{ field, message }];
  }

  // ── Mongoose Cast Error (invalid ObjectId) → 400 ──
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}: ${err.value}`;
  }

  // ── Log the error ──
  const logPayload = {
    module: 'error-handler',
    statusCode,
    message: err.message,
    path: req.originalUrl,
    method: req.method,
    ip: req.ip,
    requestId: req.requestId,
    userId: req.user?.id || null,
  };

  if (statusCode >= 500) {
    // Programming errors — log full stack
    logger.error('Server error', { ...logPayload, stack: err.stack });
  } else {
    // Operational errors — log without stack
    logger.warn('Client error', logPayload);
  }

  // ── Build response ──
  const response = {
    status: statusCode >= 500 ? 'error' : 'fail',
    message: config.isProduction && statusCode >= 500
      ? 'An unexpected error occurred. Please try again later.'
      : message,
    meta: {
      requestId: req.requestId || null,
      timestamp: new Date().toISOString(),
    },
  };

  // Include field errors for validation failures
  if (errors) {
    response.errors = errors;
  }

  // In development, include stack trace for debugging
  if (config.isDevelopment && statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
