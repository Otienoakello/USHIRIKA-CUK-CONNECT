/**
 * CUK CONNECT — Notifications Service
 */
const Notification = require('./notifications.model');
const AppError = require('../../shared/AppError');

/** Create a notification for a user */
const createNotification = async (userId, type, title, body = '', metadata = {}) => {
  return Notification.create({ userId, type, title, body, metadata });
};

/** Create notifications for multiple users (batch) */
const createBulkNotifications = async (userIds, type, title, body = '', metadata = {}) => {
  const docs = userIds.map((userId) => ({ userId, type, title, body, metadata }));
  return Notification.insertMany(docs);
};

/** List notifications for a user (paginated, unread first) */
const listNotifications = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find({ userId })
      .sort({ isRead: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments({ userId }),
    Notification.countDocuments({ userId, isRead: false }),
  ]);
  return { notifications, total, unreadCount, page, totalPages: Math.ceil(total / limit) };
};

/** Mark a single notification as read */
const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { isRead: true },
    { new: true }
  );
  if (!notification) throw new AppError(404, 'Notification not found.');
  return notification;
};

/** Mark all notifications as read for a user */
const markAllAsRead = async (userId) => {
  await Notification.updateMany({ userId, isRead: false }, { isRead: true });
};

module.exports = { createNotification, createBulkNotifications, listNotifications, markAsRead, markAllAsRead };
