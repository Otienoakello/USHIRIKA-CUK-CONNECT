const router = require('./notifications.routes');
const notificationsService = require('./notifications.service');
const Notification = require('./notifications.model');
module.exports = { router, notificationsService, Notification };
