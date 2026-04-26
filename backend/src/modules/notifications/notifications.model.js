/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Notification Model
 * ═══════════════════════════════════════════════════════════════
 */

const mongoose = require('mongoose');
const { NOTIFICATION_TYPES } = require('../../shared/constants');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPES),
      required: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 200,
    },
    body: {
      type: String,
      maxlength: 500,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed, // Flexible payload (questionId, answerId, etc.)
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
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

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);
module.exports = Notification;
