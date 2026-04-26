/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Question Model (Mongoose Schema)
 * ═══════════════════════════════════════════════════════════════
 * 
 * A question lives within a unit and can have up to 3 answers.
 * Supports full-text search, tagging, and endorsement tracking.
 * ═══════════════════════════════════════════════════════════════
 */

const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Question title is required'],
      trim: true,
      minlength: [10, 'Title must be at least 10 characters'],
      maxlength: [300, 'Title cannot exceed 300 characters'],
    },

    body: {
      type: String,
      required: [true, 'Question body is required'],
      trim: true,
      minlength: [20, 'Body must be at least 20 characters'],
      maxlength: [10000, 'Body cannot exceed 10,000 characters'],
    },

    // Author (student or lecturer who asked the question)
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // The unit this question belongs to
    unitId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Unit',
      required: true,
      index: true,
    },

    // Denormalized answer count (max 3 answers per question)
    answerCount: {
      type: Number,
      default: 0,
    },

    // Whether any answer has been endorsed by a lecturer
    hasEndorsedAnswer: {
      type: Boolean,
      default: false,
    },

    // Topic tags for filtering
    tags: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],

    // File attachments (images, PDFs)
    attachments: [
      {
        filename: { type: String, required: true },     // UUID filename on disk
        originalName: { type: String, required: true },  // Original upload name
        mimeType: { type: String, required: true },      // e.g. image/png, application/pdf
        size: { type: Number, required: true },           // File size in bytes
        url: { type: String, required: true },            // Public URL path
      },
    ],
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

// ── Indexes ──
questionSchema.index({ unitId: 1, createdAt: -1 });
questionSchema.index({ authorId: 1 });
questionSchema.index({ title: 'text', body: 'text' }); // Full-text search
questionSchema.index({ hasEndorsedAnswer: 1 });
questionSchema.index({ tags: 1 });

const Question = mongoose.model('Question', questionSchema);

module.exports = Question;
