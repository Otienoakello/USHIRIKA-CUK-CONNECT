/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Rate Limit Presets
 * ═══════════════════════════════════════════════════════════════
 * 
 * Defines rate limit configurations for different endpoint tiers.
 * All use express-rate-limit with optional Redis-backed store.
 * 
 * Tier 1 (Ultra-strict): Auth endpoints (brute-force protection)
 * Tier 2 (Strict):       Write operations
 * Tier 3 (Standard):     Read operations
 * Global:                Safety net for all endpoints
 * ═══════════════════════════════════════════════════════════════
 */

const presets = {
  // ── Tier 1: Authentication — most restrictive ──
  register: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5,                    // 5 attempts per window
    message: {
      status: 'error',
      message: 'Too many registration attempts. Please try again in 15 minutes.',
    },
    standardHeaders: true,     // Return rate limit info in RateLimit-* headers
    legacyHeaders: false,      // Disable X-RateLimit-* headers
  },

  login: {
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: {
      status: 'error',
      message: 'Too many login attempts. Please try again in 15 minutes.',
    },
    standardHeaders: true,
    legacyHeaders: false,
  },

  // ── Tier 2: Write operations — moderate ──
  write: {
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: {
      status: 'error',
      message: 'Too many write requests. Please slow down.',
    },
    standardHeaders: true,
    legacyHeaders: false,
  },

  // ── Tier 3: Read operations — generous ──
  read: {
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
      status: 'error',
      message: 'Too many read requests.',
    },
    standardHeaders: true,
    legacyHeaders: false,
  },

  // ── Global fallback — safety net ──
  global: {
    windowMs: 15 * 60 * 1000,
    max: 500,
    message: {
      status: 'error',
      message: 'Too many requests from this IP address.',
    },
    standardHeaders: true,
    legacyHeaders: false,
  },
};

module.exports = presets;
