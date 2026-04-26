/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Custom Application Error
 * ═══════════════════════════════════════════════════════════════
 * 
 * Extends the built-in Error class to carry HTTP status codes
 * and distinguish operational errors (expected) from programming
 * errors (unexpected bugs).
 * 
 * Operational:  "User not found" (404), "Invalid password" (401)
 * Programming:  TypeError, ReferenceError — these are bugs.
 * 
 * The centralized error handler treats them differently:
 *   - Operational: send the error message to the client
 *   - Programming: log the error, send generic "Internal Server Error"
 * ═══════════════════════════════════════════════════════════════
 */

class AppError extends Error {
  /**
   * @param {number} statusCode - HTTP status code (e.g., 400, 401, 403, 404, 409, 422, 429, 500)
   * @param {string} message - Human-readable error message
   * @param {Object} [options] - Additional options
   * @param {boolean} [options.isOperational=true] - Whether this is an expected error
   * @param {Array} [options.errors] - Field-level validation errors
   */
  constructor(statusCode, message, options = {}) {
    super(message);

    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = options.isOperational !== undefined ? options.isOperational : true;
    this.errors = options.errors || null; // For validation errors

    // Capture stack trace (excludes constructor from trace)
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = AppError;
