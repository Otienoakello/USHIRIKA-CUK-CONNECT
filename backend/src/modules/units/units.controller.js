/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Units Controller
 * ═══════════════════════════════════════════════════════════════
 */

const unitsService = require('./units.service');
const User = require('../auth/auth.model');
const catchAsync = require('../../shared/catchAsync');
const { success } = require('../../shared/response');

/** POST /api/units — Create a new unit (admin only) */
const createUnit = catchAsync(async (req, res) => {
  const unit = await unitsService.createUnit(req.body, req.user.id);
  success(res, 201, 'Unit created successfully.', { unit });
});

/** GET /api/units — List all units (course-filtered for students) */
const listUnits = catchAsync(async (req, res) => {
  // Get full user to check role and registration number
  const user = await User.findById(req.user.id);
  const result = await unitsService.listUnits(req.query, user);
  success(res, 200, 'Units retrieved.', result);
});

/** GET /api/units/:unitId — Get unit details */
const getUnit = catchAsync(async (req, res) => {
  const unit = await unitsService.getUnitById(req.params.unitId);
  success(res, 200, 'Unit retrieved.', { unit });
});

/** POST /api/units/:unitId/enroll — Enroll in a unit */
const enrollInUnit = catchAsync(async (req, res) => {
  const enrollment = await unitsService.enrollUser(req.user.id, req.params.unitId);
  success(res, 201, 'Enrolled successfully.', { enrollment });
});

/** GET /api/units/:unitId/members — List unit members */
const getMembers = catchAsync(async (req, res) => {
  const members = await unitsService.getUnitMembers(req.params.unitId, req.user.role);
  success(res, 200, 'Members retrieved.', { members });
});

module.exports = { createUnit, listUnits, getUnit, enrollInUnit, getMembers };
