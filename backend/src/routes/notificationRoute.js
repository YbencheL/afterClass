import express from 'express';
import {
    notificationsController,
    unreadNotifController,
    notifReadController,
    notifReadAllController
} from './../controllers/notificationController.js';
import {requireAuth} from './../middleware/auth.middleware.js';

const router = express.Router();

router.get('/', requireAuth, notificationsController);

router.get('/unread-count', requireAuth, unreadNotifController);

router.patch('/:id/read', requireAuth, notifReadController);

router.patch('/read-all', requireAuth, notifReadAllController);

export default router;
