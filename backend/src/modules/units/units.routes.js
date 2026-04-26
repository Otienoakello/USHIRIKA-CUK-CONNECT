/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Units Routes
 * ═══════════════════════════════════════════════════════════════
 */

const express = require('express');
const router = express.Router();
const unitsController = require('./units.controller');
const authenticate = require('../../middleware/auth.middleware');
const requireRole = require('../../middleware/role.middleware');
const validate = require('../../middleware/validate.middleware');
const { createLimiter } = require('../../middleware/rate-limiter.middleware');
const { createUnitSchema, listUnitsQuerySchema } = require('./units.validator');

// All unit routes require authentication
router.use(authenticate);

// GET /api/units — List all units
router.get(
  '/',
  createLimiter('read'),
  validate({ query: listUnitsQuerySchema }),
  unitsController.listUnits
);

// POST /api/units — Create a unit (admin only)
router.post(
  '/',
  requireRole('admin'),
  validate({ body: createUnitSchema }),
  unitsController.createUnit
);

// GET /api/units/:unitId — Get unit details
router.get(
  '/:unitId',
  createLimiter('read'),
  unitsController.getUnit
);

// POST /api/units/:unitId/enroll — Enroll in a unit
router.post(
  '/:unitId/enroll',
  createLimiter('write'),
  unitsController.enrollInUnit
);

// GET /api/units/:unitId/members — List unit members
router.get(
  '/:unitId/members',
  createLimiter('read'),
  unitsController.getMembers
);

module.exports = router;
