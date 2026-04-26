/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Zod Validation Middleware
 * ═══════════════════════════════════════════════════════════════
 * 
 * Generic middleware factory that validates request body, query,
 * and/or params against Zod schemas. Returns 422 with field-level
 * errors on validation failure.
 * 
 * Usage:
 *   const { registerSchema } = require('../modules/auth/auth.validator');
 *   router.post('/register', validate({ body: registerSchema }), registerController);
 * 
 * OWASP A05:2025 — Injection Prevention (input validation)
 * ═══════════════════════════════════════════════════════════════
 */

const AppError = require('../shared/AppError');

/**
 * Creates a validation middleware for the specified schema(s).
 * 
 * @param {Object} schemas - Object with optional body, query, params Zod schemas
 * @param {import('zod').ZodSchema} [schemas.body] - Schema for req.body
 * @param {import('zod').ZodSchema} [schemas.query] - Schema for req.query
 * @param {import('zod').ZodSchema} [schemas.params] - Schema for req.params
 * @returns {Function} Express middleware
 */
const validate = (schemas) => {
  return (req, _res, next) => {
    const errors = [];

    // Validate each provided schema (body, query, params)
    for (const [source, schema] of Object.entries(schemas)) {
      if (!schema) continue;

      const result = schema.safeParse(req[source]);

      if (!result.success) {
        // Map Zod errors to our standard format
        const fieldErrors = result.error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
          source, // 'body', 'query', or 'params'
        }));
        errors.push(...fieldErrors);
      } else {
        // Replace raw input with validated + transformed data
        // This strips unknown fields and applies transforms (trim, lowercase, etc.)
        req[source] = result.data;
      }
    }

    if (errors.length > 0) {
      return next(
        new AppError(422, 'Validation failed. Please check your input.', { errors })
      );
    }

    next();
  };
};

module.exports = validate;
