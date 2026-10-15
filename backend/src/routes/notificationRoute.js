const express = require('express');
const {
    notificationsController,
    unreadNotifController,
    notifReadController,
    notifReadAllController
} = require('./../controllers/notificationController');
const {requireAuth} = require('./../middleware/auth.middleware');

const router = express.Router();

router.get('/', requireAuth, notificationsController);

router.get('/unread-count', requireAuth, unreadNotifController);

router.patch('/:id/read', requireAuth, notifReadController);

router.patch('/read-all', requireAuth, notifReadAllController);

module.exports = router;
