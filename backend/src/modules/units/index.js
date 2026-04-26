/**
 * CUK CONNECT — Units Module Barrel Export
 */
const router = require('./units.routes');
const unitsService = require('./units.service');
const { Unit, Enrollment } = require('./units.model');

module.exports = { router, unitsService, Unit, Enrollment };
