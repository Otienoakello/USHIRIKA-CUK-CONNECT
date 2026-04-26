/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Server Bootstrap
 * ═══════════════════════════════════════════════════════════════
 * 
 * Entry point: starts the HTTP server after connecting to
 * MongoDB (and optionally Redis). Includes graceful shutdown
 * handlers for SIGTERM/SIGINT.
 * 
 * Usage:
 *   Development: npm run dev (uses nodemon)
 *   Production:  npm start (or pm2 start src/server.js)
 * ═══════════════════════════════════════════════════════════════
 */

const http = require('http');
const app = require('./app');
const config = require('./config');
const connectDB = require('./config/db');
const seedAdmin = require('./config/seed');
const logger = require('./shared/logger');

// Create HTTP server
const server = http.createServer(app);

/**
 * Bootstrap: connect DB → start server.
 */
const startServer = async () => {
  try {
    // 1. Connect to MongoDB
    await connectDB();

    // 2. Seed super admin account (if not exists)
    await seedAdmin();

    // 2. Start listening
    server.listen(config.port, () => {
      logger.info(`
╔══════════════════════════════════════════════════════════╗
║           USHIRIKA — Backend API Server                  ║
╠══════════════════════════════════════════════════════════╣
║  Environment:  ${config.nodeEnv.padEnd(40, ' ')}║
║  Port:         ${String(config.port).padEnd(40, ' ')}║
║  MongoDB:      ${config.mongoUri.substring(0, 40).padEnd(40, ' ')}║
╚══════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
};

// ══════════════════════════════════════════════════════════════
// GRACEFUL SHUTDOWN
// ══════════════════════════════════════════════════════════════

const gracefulShutdown = (signal) => {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  server.close(() => {
    logger.info('HTTP server closed. Closing database connections...');

    const mongoose = require('mongoose');
    mongoose.connection.close(false).then(() => {
      logger.info('MongoDB connection closed. Goodbye! 👋');
      process.exit(0);
    });
  });

  // Force shutdown after 30 seconds
  setTimeout(() => {
    logger.error('Forced shutdown after 30s timeout.');
    process.exit(1);
  }, 30000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// ── Unhandled errors (last resort) ──
process.on('unhandledRejection', (reason) => {
  logger.error('UNHANDLED REJECTION! Shutting down...', {
    error: reason?.message || reason,
    stack: reason?.stack,
  });
  server.close(() => process.exit(1));
});

process.on('uncaughtException', (error) => {
  logger.error('UNCAUGHT EXCEPTION! Shutting down...', {
    error: error.message,
    stack: error.stack,
  });
  process.exit(1);
});

// ── Start ──
startServer();
