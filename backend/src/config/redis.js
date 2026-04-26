/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Redis Client
 * ═══════════════════════════════════════════════════════════════
 * 
 * Initializes and exports a Redis client using ioredis.
 * Used for: rate-limit counters, session store,
 * and Socket.IO adapter (future).
 * 
 * Gracefully degrades if Redis is unavailable in development.
 * ═══════════════════════════════════════════════════════════════
 */

const Redis = require('ioredis');
const config = require('./index');
const logger = require('../shared/logger');

let redisClient = null;

/**
 * Create and return a Redis client instance.
 * Reuses existing connection if already established.
 */
const getRedisClient = () => {
  if (redisClient) return redisClient;

  try {
    redisClient = new Redis(config.redisUrl, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        // Exponential backoff: 200ms, 400ms, 800ms... up to 3s
        const delay = Math.min(times * 200, 3000);
        logger.warn(`Redis retry attempt ${times}, retrying in ${delay}ms`);
        return delay;
      },
      lazyConnect: false,
    });

    redisClient.on('connect', () => {
      logger.info('Redis client connected.');
    });

    redisClient.on('error', (err) => {
      logger.error('Redis client error:', { error: err.message });
    });

    redisClient.on('close', () => {
      logger.warn('Redis connection closed.');
    });

    return redisClient;
  } catch (error) {
    logger.error('Failed to create Redis client:', { error: error.message });

    // In development, return a null-safe stub so the app doesn't crash
    if (config.isDevelopment) {
      logger.warn('Running without Redis — rate limiting and caching disabled.');
      return null;
    }
    throw error;
  }
};

module.exports = getRedisClient;
