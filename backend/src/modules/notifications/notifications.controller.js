/**
 * CUK CONNECT — Notifications Controller
 */
const notificationsService = require('./notifications.service');
const catchAsync = require('../../shared/catchAsync');
const { success } = require('../../shared/response');

const listNotifications = catchAsync(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const result = await notificationsService.listNotifications(req.user.id, page, limit);
  success(res, 200, 'Notifications retrieved.', result);
});

const markAsRead = catchAsync(async (req, res) => {
  const notification = await notificationsService.markAsRead(req.params.notificationId, req.user.id);
  success(res, 200, 'Notification marked as read.', { notification });
});

const markAllAsRead = catchAsync(async (req, res) => {
  await notificationsService.markAllAsRead(req.user.id);
  success(res, 200, 'All notifications marked as read.');
});

module.exports = { listNotifications, markAsRead, markAllAsRead };
