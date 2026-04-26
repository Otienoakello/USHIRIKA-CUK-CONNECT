/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Answer Model (Mongoose Schema)
 * ═══════════════════════════════════════════════════════════════
 * 
 * Answers belong to questions. Key features:
 *   - Max 3 answers per question (enforced in service layer)
 *   - Wiki-style editing with full revision history (embedded)
 *   - Lecturer endorsement (marks answer as verified)
 *   - Lecturer upvote (locks answer from further editing)
 *   - Edit history is append-only — revisions are never deleted
 * ═══════════════════════════════════════════════════════════════
 */

const mongoose = require('mongoose');

// ── Edit History (embedded sub-document) ──
const editHistorySchema = new mongoose.Schema(
  {
    // Full content snapshot at this version
    body: {
      type: String,
      required: true,
    },

    // Who made this edit
    editorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Editor's description of what they changed
    editSummary: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },

    // Version number (sequential: 1, 2, 3...)
    version: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: { createdAt: 'editedAt', updatedAt: false },
  }
);

// ── Answer Schema ──
const answerSchema = new mongoose.Schema(
  {
    // Current answer body (latest version)
    body: {
      type: String,
      required: [true, 'Answer body is required'],
      trim: true,
      minlength: [10, 'Answer must be at least 10 characters'],
      maxlength: [10000, 'Answer cannot exceed 10,000 characters'],
    },

    // Author (student or lecturer who posted the answer)
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // The question this answer belongs to
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
      index: true,
    },

    // ── Endorsement (by assigned lecturer) ──
    endorsed: {
      type: Boolean,
      default: false,
    },
    endorsedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    endorsedAt: {
      type: Date,
      default: null,
    },

    // ── Upvote (by lecturer — locks answer from editing) ──
    upvoted: {
      type: Boolean,
      default: false,
    },
    upvotedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    upvotedAt: {
      type: Date,
      default: null,
    },

    // When true, no more edits allowed (set when upvoted)
    isLocked: {
      type: Boolean,
      default: false,
    },

    // Last person to edit this answer
    lastEditedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // Current version number
    currentVersion: {
      type: Number,
      default: 1,
    },

    // ── Wiki-style edit history (append-only) ──
    editHistory: [editHistorySchema],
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
answerSchema.index({ questionId: 1, createdAt: 1 });
answerSchema.index({ authorId: 1 });
answerSchema.index({ endorsed: 1 });
answerSchema.index({ upvoted: 1 });

const Answer = mongoose.model('Answer', answerSchema);

module.exports = Answer;
