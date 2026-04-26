/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — MongoDB Connection
 * ═══════════════════════════════════════════════════════════════
 * 
 * Creates and manages the MongoDB connection using Mongoose.
 * Includes retry logic and event listeners for monitoring.
 * 
 * Usage:
 *   const connectDB = require('./config/db');
 *   await connectDB();
 * ═══════════════════════════════════════════════════════════════
 */

const mongoose = require('mongoose');
const config = require('./index');
const logger = require('../shared/logger');

/**
 * Connect to MongoDB with retry logic.
 * Retries up to 5 times with exponential backoff.
 */
const connectDB = async (retries = 5) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const conn = await mongoose.connect(config.mongoUri, {
        // Mongoose 8+ handles options automatically
      });

      logger.info(`MongoDB connected: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);

      // ── Connection event listeners ──
      mongoose.connection.on('error', (err) => {
        logger.error('MongoDB connection error:', { error: err.message });
      });

      mongoose.connection.on('disconnected', () => {
        logger.warn('MongoDB disconnected. Attempting reconnect...');
      });

      mongoose.connection.on('reconnected', () => {
        logger.info('MongoDB reconnected successfully.');
      });

      return conn;
    } catch (error) {
      logger.error(`MongoDB connection attempt ${attempt}/${retries} failed:`, {
        error: error.message,
      });

      if (attempt === retries) {
        logger.error('All MongoDB connection attempts exhausted. Exiting.');
        process.exit(1);
      }

      // Exponential backoff: 1s, 2s, 4s, 8s, 16s
      const delay = Math.pow(2, attempt) * 1000;
      logger.info(`Retrying in ${delay / 1000}s...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

module.exports = connectDB;
