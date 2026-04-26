/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Express Application Factory
 * ═══════════════════════════════════════════════════════════════
 * 
 * Creates and configures the Express app with all middleware
 * and routes mounted in the correct order.
 * 
 * MIDDLEWARE EXECUTION ORDER (per request):
 * ──────────────────────────────────────────
 *  1.  helmet()                  → Security headers (17+ headers)
 *  2.  cors(corsOptions)         → Origin whitelist
 *  3.  rateLimit(globalPreset)   → Global rate limit
 *  4.  express.json({limit})     → Parse JSON, reject >10kb
 *  5.  express.urlencoded()      → Parse form data
 *  6.  cookieParser()            → Parse cookies (refresh token)
 *  7.  mongoSanitize()           → Strip NoSQL injection ops
 *  8.  xssClean()                → Strip XSS payloads
 *  9.  hpp()                     → HTTP parameter pollution
 * 10.  requestId()               → UUID per request
 * 11.  morgan(winstonStream)     → Log all HTTP requests
 * 12.  [module routes]           → Business logic
 * 13.  notFoundHandler()         → Catch unmatched → 404
 * 14.  errorHandler()            → Centralized error response
 * ──────────────────────────────────────────
 * ═══════════════════════════════════════════════════════════════
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const hpp = require('hpp');
const morgan = require('morgan');

// Config
const corsOptions = require('./config/cors.options');
const helmetOptions = require('./config/helmet.options');

// Middleware
const { createLimiter } = require('./middleware/rate-limiter.middleware');
const sanitizationMiddleware = require('./middleware/sanitize.middleware');
const requestIdMiddleware = require('./middleware/request-id.middleware');
const notFoundHandler = require('./middleware/not-found.middleware');
const errorHandler = require('./middleware/error-handler.middleware');
const logger = require('./shared/logger');

// Module routes
const authModule = require('./modules/auth');
const unitsModule = require('./modules/units');
const questionsModule = require('./modules/questions');
const answersModule = require('./modules/answers');
const notificationsModule = require('./modules/notifications');

const app = express();

// ══════════════════════════════════════════════════════════════
// GLOBAL MIDDLEWARE (order matters!)
// ══════════════════════════════════════════════════════════════

// 1. Security headers
app.use(helmet(helmetOptions));

// 2. CORS
app.use(cors(corsOptions));

// 3. Global rate limit (safety net)
app.use(createLimiter('global'));

// 4. Body parsers
app.use(express.json({ limit: '10kb' })); // Reject payloads > 10KB
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 5. Cookie parser (for refresh tokens)
app.use(cookieParser());

// 6. Input sanitization (NoSQL injection + XSS)
app.use(...sanitizationMiddleware());

// 7. HTTP Parameter Pollution protection
app.use(hpp());

// 8. Request ID for log correlation
app.use(requestIdMiddleware);

// 9. HTTP request logging via Morgan → Winston
const morganStream = {
  write: (message) => logger.info(message.trim(), { module: 'http' }),
};
app.use(
  morgan(':method :url :status :response-time ms - :remote-addr', {
    stream: morganStream,
  })
);

// ══════════════════════════════════════════════════════════════
// STATIC FILE SERVING (uploaded attachments)
// ══════════════════════════════════════════════════════════════
const uploadsDir = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// ══════════════════════════════════════════════════════════════
// HEALTH CHECK (no auth required)
// ══════════════════════════════════════════════════════════════
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Ushirika API is running.',
    data: {
      environment: process.env.NODE_ENV || 'development',
      timestamp: new Date().toISOString(),
      uptime: `${Math.floor(process.uptime())}s`,
    },
  });
});


// ══════════════════════════════════════════════════════════════
// MODULE ROUTES
// ══════════════════════════════════════════════════════════════

// Auth: /api/auth/register, /api/auth/login, etc.
app.use('/api/auth', authModule.router);

// Units: /api/units, /api/units/:unitId/enroll, etc.
app.use('/api/units', unitsModule.router);

// Questions: /api/units/:unitId/questions, /api/questions/:questionId
// Note: questions router handles both /api/units/:unitId/questions and /api/questions/:id
app.use('/api', questionsModule.router);

// Answers: /api/questions/:questionId/answers, /api/answers/:answerId
app.use('/api', answersModule.router);

// Notifications: /api/notifications
app.use('/api/notifications', notificationsModule.router);

// ══════════════════════════════════════════════════════════════
// ERROR HANDLING (must be last)
// ══════════════════════════════════════════════════════════════

// Catch any request that didn't match a route → 404
app.use(notFoundHandler);

// Centralized error handler → JSON error response
app.use(errorHandler);

module.exports = app;
