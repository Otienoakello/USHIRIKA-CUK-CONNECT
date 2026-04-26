/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Central Configuration
 * ═══════════════════════════════════════════════════════════════
 */

const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = (key, defaultValue = undefined) => {
  const value = process.env[key] || defaultValue;
  if (value === undefined && process.env.NODE_ENV === 'production') {
    throw new Error(`FATAL: Missing required environment variable: ${key}`);
  }
  return value;
};

const config = Object.freeze({
  // ──── Application ────
  nodeEnv: env('NODE_ENV', 'development'),
  port: parseInt(env('PORT', '4000'), 10),
  isProduction: env('NODE_ENV', 'development') === 'production',
  isDevelopment: env('NODE_ENV', 'development') === 'development',

  // ──── MongoDB ────
  mongoUri: env('MONGO_URI', 'mongodb://localhost:27017/cuk-connect'),

  // ──── Redis ────
  redisUrl: env('REDIS_URL', 'redis://localhost:6379'),

  // ──── JWT ────
  jwt: {
    secret: env('JWT_SECRET', 'dev-secret-change-in-production'),
    expiresIn: env('JWT_EXPIRES_IN', '15m'),
    refreshSecret: env('JWT_REFRESH_SECRET', 'dev-refresh-secret-change-in-production'),
    refreshExpiresIn: env('JWT_REFRESH_EXPIRES_IN', '7d'),
  },

  // ──── CORS ────
  cors: {
    origins: (env('CORS_ORIGINS', 'http://localhost:5173,http://localhost:3000')).split(',').map(o => o.trim()),
  },

  // ──── Email (Gmail SMTP) ────
  email: {
    host: env('EMAIL_HOST', 'smtp.gmail.com'),
    port: parseInt(env('EMAIL_PORT', '587'), 10),
    user: env('EMAIL_USER', ''),
    pass: env('EMAIL_PASS', ''),
    from: env('EMAIL_FROM', 'CUK Connect <noreply@cuk.ac.ke>'),
  },

  // ──── Logging ────
  logLevel: env('LOG_LEVEL', 'debug'),

  // ──── Security ────
  bcryptRounds: 12,
  maxRefreshTokens: 5,

  // ──── OTP ────
  otpExpiryMinutes: 10,

  // ──── Super Admin ────
  superAdmin: {
    email: 'akelosila@gmail.com',
    defaultPassword: 'Admin@2026!',
  },
});

module.exports = config;
