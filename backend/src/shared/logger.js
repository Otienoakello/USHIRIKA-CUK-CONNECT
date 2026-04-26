/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Winston Logger
 * ═══════════════════════════════════════════════════════════════
 * 
 * Structured JSON logging for the entire application.
 * 
 * Fields per log entry:
 *   timestamp, level, module, message, correlationId, ip, ...meta
 * 
 * Transports:
 *   - Console (colorized in dev, JSON in prod)
 *   - File: logs/error.log (errors only)
 *   - File: logs/combined.log (all levels)
 * 
 * SECURITY: Sensitive fields (password, token, secret) are
 * automatically redacted from log output.
 * 
 * OWASP A09:2025 — Security Logging & Alerting Failures
 * ═══════════════════════════════════════════════════════════════
 */

const winston = require('winston');
const path = require('path');

// ── Sensitive field redaction ──
const REDACTED_FIELDS = ['password', 'hashedPassword', 'token', 'refreshToken', 'secret', 'authorization', 'cookie'];

const redactSensitive = winston.format((info) => {
  if (info && typeof info === 'object') {
    for (const field of REDACTED_FIELDS) {
      if (info[field]) {
        info[field] = '[REDACTED]';
      }
    }
  }
  return info;
});

// ── Logger instance ──
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'debug',
  
  format: winston.format.combine(
    redactSensitive(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),

  defaultMeta: { service: 'cuk-connect' },

  transports: [
    // ── Error log file ──
    new winston.transports.File({
      filename: path.join(__dirname, '../../logs/error.log'),
      level: 'error',
      maxsize: 5 * 1024 * 1024, // 5 MB
      maxFiles: 5,
    }),

    // ── Combined log file ──
    new winston.transports.File({
      filename: path.join(__dirname, '../../logs/combined.log'),
      maxsize: 10 * 1024 * 1024, // 10 MB
      maxFiles: 10,
    }),
  ],
});

// ── Console transport (colorized in development) ──
if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, module, ...meta }) => {
          const mod = module ? `[${module}]` : '';
          const metaStr = Object.keys(meta).length > 1 // 'service' is always present
            ? ` ${JSON.stringify(meta)}`
            : '';
          return `${timestamp} ${level} ${mod} ${message}${metaStr}`;
        })
      ),
    })
  );
}

/**
 * Create a child logger scoped to a specific module.
 * Usage: const log = require('../shared/logger').child('auth');
 *        log.info('User registered', { userId: '...' });
 */
const _originalChild = logger.child.bind(logger);
logger.child = (moduleName) => {
  if (typeof moduleName === 'string') {
    return _originalChild({ module: moduleName });
  }
  return _originalChild(moduleName);
};

module.exports = logger;
