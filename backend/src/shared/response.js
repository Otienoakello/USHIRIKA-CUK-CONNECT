/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Standardized API Response Formatter
 * ═══════════════════════════════════════════════════════════════
 * 
 * Every API response follows this exact shape:
 * 
 *   Success:
 *   {
 *     status: "success",
 *     data: { ... },
 *     message: "Resource created successfully",
 *     meta: { requestId: "uuid", timestamp: "ISO8601" }
 *   }
 * 
 *   Error:
 *   {
 *     status: "error" | "fail",
 *     message: "What went wrong",
 *     errors: [{ field: "email", message: "Invalid format" }],
 *     meta: { requestId: "uuid", timestamp: "ISO8601" }
 *   }
 * 
 * FRONTEND CONTRACT: The frontend API client (Axios) should parse
 * responses expecting this exact shape. See shared/contracts.js.
 * ═══════════════════════════════════════════════════════════════
 */

/**
 * Send a success response.
 * @param {Object} res - Express response object
 * @param {number} statusCode - HTTP status (200, 201, etc.)
 * @param {string} message - Human-readable message
 * @param {*} data - Response payload
 */
const success = (res, statusCode, message, data = null) => {
  const response = {
    status: 'success',
    message,
    data,
    meta: {
      requestId: res.req.requestId || null,
      timestamp: new Date().toISOString(),
    },
  };

  return res.status(statusCode).json(response);
};

/**
 * Send an error response.
 * @param {Object} res - Express response object
 * @param {number} statusCode - HTTP status (400, 401, 403, 404, 500, etc.)
 * @param {string} message - Error message
 * @param {Array} [errors] - Field-level validation errors
 */
const error = (res, statusCode, message, errors = null) => {
  const response = {
    status: statusCode >= 500 ? 'error' : 'fail',
    message,
    meta: {
      requestId: res.req.requestId || null,
      timestamp: new Date().toISOString(),
    },
  };

  if (errors) {
    response.errors = errors;
  }

  return res.status(statusCode).json(response);
};

module.exports = { success, error };
