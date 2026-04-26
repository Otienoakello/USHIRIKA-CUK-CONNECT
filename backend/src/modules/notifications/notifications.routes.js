/**
 * CUK CONNECT — Notifications Routes
 */
const express = require('express');
const router = express.Router();
const notificationsController = require('./notifications.controller');
const authenticate = require('../../middleware/auth.middleware');
const { createLimiter } = require('../../middleware/rate-limiter.middleware');

router.use(authenticate);

router.get('/', createLimiter('read'), notificationsController.listNotifications);
router.patch('/:notificationId/read', createLimiter('write'), notificationsController.markAsRead);
router.patch('/read-all', createLimiter('write'), notificationsController.markAllAsRead);

module.exports = router;
