/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Helmet Security Headers Configuration
 * ═══════════════════════════════════════════════════════════════
 * 
 * Configures 15+ HTTP security headers via Helmet.js.
 * Mitigates: XSS, clickjacking, MIME sniffing, protocol downgrade.
 * 
 * OWASP A02:2025 — Security Misconfiguration
 * ═══════════════════════════════════════════════════════════════
 */

const helmetOptions = {
  // Content Security Policy — controls which resources the browser can load
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],                // No inline scripts allowed
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],               // API + WebSocket connections
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      objectSrc: ["'none'"],                // Block Flash/Java plugins
      frameAncestors: ["'none'"],           // Prevents clickjacking
      upgradeInsecureRequests: [],           // Auto-upgrade HTTP → HTTPS
    },
  },

  // Cross-Origin policies
  crossOriginEmbedderPolicy: false, // Disabled — interferes with font loading
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  crossOriginResourcePolicy: { policy: 'same-site' },

  // HTTP Strict Transport Security — force HTTPS for 1 year
  hsts: {
    maxAge: 31536000,           // 1 year in seconds
    includeSubDomains: true,
    preload: true,
  },

  // Prevent MIME sniffing
  noSniff: true, // X-Content-Type-Options: nosniff

  // Referrer policy — only send origin on cross-origin requests
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },

  // Remove X-Powered-By header (hides Express)
  hidePoweredBy: true,

  // X-Frame-Options — prevent clickjacking
  frameguard: { action: 'deny' },

  // X-XSS-Protection — legacy browser XSS filter
  xssFilter: true,

  // Prevent DNS prefetching (privacy)
  dnsPrefetchControl: { allow: false },

  // Don't cache sensitive responses
  noCache: false, // We handle caching per-route
};

module.exports = helmetOptions;
