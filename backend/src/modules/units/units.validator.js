/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Units Validators (Zod Schemas)
 * ═══════════════════════════════════════════════════════════════
 */

const { z } = require('zod');

/** POST /api/units — Create a new unit */
const createUnitSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(3, 'Unit code must be at least 3 characters')
    .max(10, 'Unit code cannot exceed 10 characters')
    .regex(/^[A-Z]{2,5}\s?\d{3,4}$/, 'Unit code format: e.g., COMP401 or ICS 2201'),

  name: z
    .string()
    .trim()
    .min(3, 'Unit name must be at least 3 characters')
    .max(200, 'Unit name cannot exceed 200 characters'),

  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot exceed 2000 characters')
    .optional()
    .default(''),

  lecturerId: z
    .string()
    .trim()
    .min(1, 'Lecturer assignment is required')
    .regex(/^[a-f\d]{24}$/i, 'Invalid lecturer ID format'),

  courseCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Course code must be at least 2 characters')
    .max(5, 'Course code cannot exceed 5 characters')
    .regex(/^[A-Z]{2,5}$/, 'Course code must be 2-5 uppercase letters (e.g., BCSC)'),

  semester: z
    .string()
    .trim()
    .optional(),
});

/** Query params for GET /api/units */
const listUnitsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().optional(),
  active: z.enum(['true', 'false']).optional(),
});

module.exports = { createUnitSchema, listUnitsQuerySchema };
