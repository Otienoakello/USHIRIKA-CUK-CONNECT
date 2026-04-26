/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Request ID Middleware
 * ═══════════════════════════════════════════════════════════════
 * 
 * Assigns a unique UUID to every incoming request for log
 * correlation. The ID is:
 *   1. Generated or extracted from X-Correlation-ID header
 *   2. Attached to req.requestId
 *   3. Set as X-Correlation-ID response header
 *   4. Included in all log entries and API responses
 * 
 * OWASP A09:2025 — Security Logging (correlation IDs)
 * ═══════════════════════════════════════════════════════════════
 */

const { generateRequestId } = require('../utils/crypto.utils');

/**
 * Request ID middleware — creates or forwards a correlation ID.
 */
const requestIdMiddleware = (req, res, next) => {
  // Use existing correlation ID from client, or generate new one
  const requestId = req.headers['x-correlation-id'] || generateRequestId();

  // Attach to request for use in controllers and services
  req.requestId = requestId;

  // Set response header so client can correlate errors
  res.setHeader('X-Correlation-ID', requestId);

  next();
};

module.exports = requestIdMiddleware;
