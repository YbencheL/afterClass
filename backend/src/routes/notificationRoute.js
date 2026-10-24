import express from 'express';
import {
    notificationsController,
    unreadNotifController,
    notifReadController,
    notifReadAllController
} from './../controllers/notificationController.js';
import {requireAuth} from './../middleware/auth.middleware.js';
import validate from './../middleware/validate.middleware.js'
import { param } from "express-validator";

const router = express.Router();

const notifRules = [
    param('id')
        .isUUID().withMessage('The notification id must be written as a UUID')
]

router.get('/', requireAuth, notificationsController);

router.get('/unread-count', requireAuth, unreadNotifController);

router.patch('/:id/read', requireAuth, notifRules, validate, notifReadController);

router.patch('/read-all', requireAuth, notifReadAllController);

export default router;
