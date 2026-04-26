/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Async Error Wrapper
 * ═══════════════════════════════════════════════════════════════
 * 
 * Wraps async controller/middleware functions to automatically
 * catch rejected promises and forward them to Express's error
 * handler. Eliminates the need for try/catch in every controller.
 * 
 * Usage:
 *   router.get('/users', catchAsync(async (req, res) => {
 *     const users = await userService.findAll();
 *     res.json(users);
 *   }));
 * 
 * OWASP A10:2025 — Mishandling of Exceptional Conditions
 * ═══════════════════════════════════════════════════════════════
 */

/**
 * Wraps an async function in try/catch and forwards errors to next().
 * @param {Function} fn - Async Express handler (req, res, next)
 * @returns {Function} Wrapped handler
 */
const catchAsync = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = catchAsync;
