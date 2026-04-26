/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Units Service (Business Logic)
 * ═══════════════════════════════════════════════════════════════
 *
 * - Only admin can create units
 * - Units belong to a course (courseCode)
 * - Students can only enroll in units matching their course
 * - Lecturers are assigned to units by admin
 * ═══════════════════════════════════════════════════════════════
 */

const { Unit, Enrollment } = require('./units.model');
const User = require('../auth/auth.model');
const AppError = require('../../shared/AppError');
const logger = require('../../shared/logger');
const { escapeRegex } = require('../../utils/sanitize.utils');

const log = logger.child({ module: 'units-service' });

/**
 * Extract course code from registration number.
 * e.g., "BCSC01/0049/2021" → "BCSC"
 */
const extractCourseCode = (regNumber) => {
  if (!regNumber) return null;
  const match = regNumber.match(/^([A-Z]{2,5})/);
  return match ? match[1] : null;
};

/**
 * Create a new unit (admin only).
 * Assigns a lecturer and auto-enrolls them.
 */
const createUnit = async (data, adminId) => {
  // Check for duplicate unit code
  const existing = await Unit.findOne({ code: data.code });
  if (existing) {
    throw new AppError(409, `A unit with code "${data.code}" already exists.`);
  }

  // Verify the assigned lecturer exists and is actually a lecturer
  const lecturer = await User.findById(data.lecturerId);
  if (!lecturer || lecturer.role !== 'lecturer') {
    throw new AppError(400, 'The assigned user is not a valid lecturer.');
  }

  const unit = await Unit.create({
    code: data.code,
    name: data.name,
    description: data.description || '',
    lecturerId: data.lecturerId,
    semester: data.semester || '',
    courseCode: data.courseCode,
  });

  // Auto-enroll the lecturer
  await Enrollment.create({ userId: data.lecturerId, unitId: unit._id });
  unit.enrollmentCount = 1;
  await unit.save();

  log.info('Unit created by admin', { unitId: unit._id, code: unit.code, lecturer: data.lecturerId });

  return unit;
};

/**
 * List all units. For students, optionally filter by their course code.
 */
const listUnits = async (query, requestingUser = null) => {
  const { page = 1, limit = 20, search, active } = query;
  const skip = (page - 1) * limit;

  const filter = {};
  if (active !== undefined) {
    filter.isActive = active === 'true';
  }
  if (search) {
    const escaped = escapeRegex(search);
    filter.$or = [
      { code: { $regex: escaped, $options: 'i' } },
      { name: { $regex: escaped, $options: 'i' } },
    ];
  }

  // If student, only show units matching their course code
  if (requestingUser && requestingUser.role === 'student' && requestingUser.registrationNumber) {
    const courseCode = extractCourseCode(requestingUser.registrationNumber);
    if (courseCode) {
      filter.courseCode = courseCode;
    }
  }

  // If lecturer, only show units assigned to them
  if (requestingUser && requestingUser.role === 'lecturer') {
    filter.lecturerId = requestingUser._id;
  }

  const [units, total] = await Promise.all([
    Unit.find(filter)
      .populate('lecturerId', 'name pseudonym role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Unit.countDocuments(filter),
  ]);

  // If we have a requesting user, check which units they are enrolled in
  let enrichedUnits = units;
  if (requestingUser) {
    const unitIds = units.map((u) => u._id);
    const enrollments = await Enrollment.find({
      userId: requestingUser._id,
      unitId: { $in: unitIds },
    }).lean();

    const enrolledSet = new Set(enrollments.map((e) => e.unitId.toString()));
    enrichedUnits = units.map((u) => ({
      ...u,
      isEnrolled: enrolledSet.has(u._id.toString()),
    }));
  }

  return {
    units: enrichedUnits,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Get a single unit by ID.
 */
const getUnitById = async (unitId) => {
  const unit = await Unit.findById(unitId)
    .populate('lecturerId', 'name pseudonym role')
    .lean();

  if (!unit) {
    throw new AppError(404, 'Unit not found.');
  }

  return unit;
};

/**
 * Enroll a user in a unit.
 * Students can only enroll if their course matches the unit's courseCode.
 */
const enrollUser = async (userId, unitId) => {
  const unit = await Unit.findById(unitId);
  if (!unit) {
    throw new AppError(404, 'Unit not found.');
  }
  if (!unit.isActive) {
    throw new AppError(400, 'This unit is no longer active.');
  }

  // Check course match for students
  const user = await User.findById(userId);
  if (user.role === 'student') {
    const studentCourse = extractCourseCode(user.registrationNumber);
    if (studentCourse && unit.courseCode && studentCourse !== unit.courseCode) {
      throw new AppError(403, `This unit is for ${unit.courseCode} students. Your course is ${studentCourse}.`);
    }
  }

  // Check if already enrolled
  const existing = await Enrollment.findOne({ userId, unitId });
  if (existing) {
    throw new AppError(409, 'You are already enrolled in this unit.');
  }

  const enrollment = await Enrollment.create({ userId, unitId });

  await Unit.findByIdAndUpdate(unitId, { $inc: { enrollmentCount: 1 } });

  log.info('User enrolled in unit', { userId, unitId, unitCode: unit.code });

  return enrollment;
};

/**
 * Check if a user is enrolled in a unit.
 */
const isUserEnrolled = async (userId, unitId) => {
  const enrollment = await Enrollment.findOne({ userId, unitId });
  return !!enrollment;
};

/**
 * Get members of a unit.
 */
const getUnitMembers = async (unitId, requestingUserRole) => {
  const enrollments = await Enrollment.find({ unitId })
    .populate('userId', 'name pseudonym role reputationScore')
    .lean();

  return enrollments.map((e) => {
    const member = {
      pseudonym: e.userId.pseudonym,
      role: e.userId.role,
      reputationScore: e.userId.reputationScore,
      enrolledAt: e.enrolledAt,
    };

    if (requestingUserRole === 'lecturer' || requestingUserRole === 'admin') {
      member.name = e.userId.name;
      member.userId = e.userId._id;
    }

    return member;
  });
};

/**
 * Check if a user is the assigned lecturer for a unit.
 */
const isAssignedLecturer = async (userId, unitId) => {
  const unit = await Unit.findById(unitId);
  if (!unit) return false;
  return unit.lecturerId.toString() === userId;
};

module.exports = {
  createUnit,
  listUnits,
  getUnitById,
  enrollUser,
  isUserEnrolled,
  getUnitMembers,
  isAssignedLecturer,
  extractCourseCode,
};
