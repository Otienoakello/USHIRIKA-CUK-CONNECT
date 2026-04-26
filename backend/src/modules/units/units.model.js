/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Unit & Enrollment Models
 * ═══════════════════════════════════════════════════════════════
 * 
 * Unit: A course/subject (e.g., COMP401 — Distributed Systems)
 * Enrollment: Links a student to a unit they are enrolled in.
 * 
 * Key rules:
 *   - Only lecturers/admins can create units
 *   - Each unit has one assigned lecturer
 *   - Only enrolled users can access a unit's Q&A content
 *   - Lecturers can see real names; students see only pseudonyms
 * ═══════════════════════════════════════════════════════════════
 */

const mongoose = require('mongoose');

// ── Unit Schema ──
const unitSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Unit code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      // Format: COMP401, ICS2201, etc.
    },

    name: {
      type: String,
      required: [true, 'Unit name is required'],
      trim: true,
      maxlength: [200, 'Unit name cannot exceed 200 characters'],
    },

    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },

    // The lecturer assigned to this unit
    lecturerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'A unit must have an assigned lecturer'],
    },

    semester: {
      type: String,
      trim: true,
      // Format: "2026-S1" (Year-Semester)
    },

    // Course/program code this unit belongs to (e.g., "BCSC", "BBA")
    // Used to restrict enrollment to students in matching programs
    courseCode: {
      type: String,
      required: [true, 'Course code is required'],
      uppercase: true,
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Denormalized enrollment count for performance
    enrollmentCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes
// Note: code already has an index via `unique: true`
unitSchema.index({ lecturerId: 1 });
unitSchema.index({ isActive: 1 });

// ── Enrollment Schema ──
const enrollmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    unitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Unit',
      required: true,
    },
  },
  {
    timestamps: { createdAt: 'enrolledAt', updatedAt: false },
  }
);

// Compound unique index: a user can only enroll once per unit
enrollmentSchema.index({ userId: 1, unitId: 1 }, { unique: true });

const Unit = mongoose.model('Unit', unitSchema);
const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

module.exports = { Unit, Enrollment };
