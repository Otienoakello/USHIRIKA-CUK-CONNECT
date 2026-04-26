/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Sanitization Utilities
 * ═══════════════════════════════════════════════════════════════
 * 
 * Text sanitization helpers for user-generated content.
 * 
 * OWASP A05:2025 — Injection Prevention
 * ═══════════════════════════════════════════════════════════════
 */

/**
 * Strip all HTML tags from a string.
 * Used to sanitize user inputs before storage.
 * 
 * @param {string} str - Input string potentially containing HTML
 * @returns {string} Cleaned string
 */
const stripHtml = (str) => {
  if (typeof str !== 'string') return str;
  return str.replace(/<[^>]*>/g, '');
};

/**
 * Escape special regex characters in a string.
 * Used when user input is used in a regex (e.g., search).
 * Prevents ReDoS attacks.
 * 
 * @param {string} str - Input string
 * @returns {string} Regex-safe string
 */
const escapeRegex = (str) => {
  if (typeof str !== 'string') return str;
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Trim and collapse whitespace in a string.
 * "  hello   world  " → "hello world"
 * 
 * @param {string} str - Input string
 * @returns {string} Normalized string
 */
const normalizeWhitespace = (str) => {
  if (typeof str !== 'string') return str;
  return str.trim().replace(/\s+/g, ' ');
};

module.exports = { stripHtml, escapeRegex, normalizeWhitespace };
