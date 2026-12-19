import express from 'express';
import { param } from 'express-validator';

import { requireAuth } from '../middleware/auth.middleware.js';
import { receiveImage } from '../middleware/upload.middleware.js';
import validate from '../middleware/validate.middleware.js';

import { uploadAvatarController, deleteAvatarController,
    getUploadFileController, uploadEventCoverController,
    deleteEventCoverController, addEventImageController,
    deleteEventImageController
 } from '../controllers/uploadController.js';

const router = express.Router();

router.post(
    '/avatar',
    requireAuth,
    receiveImage,
    uploadAvatarController
);

router.delete(
    '/avatar',
    requireAuth,
    deleteAvatarController
);

router.get(
    '/files/:kind/:name',
    requireAuth,
    getUploadFileController
);

router.post(
    '/events/:eventId/cover',
    requireAuth,
    [
        param('eventId')
            .isUUID()
            .withMessage('Invalid event ID')
    ],
    validate,
    receiveImage,
    uploadEventCoverController
);

router.delete(
    '/events/:eventId/cover',
    requireAuth,
    [
        param('eventId')
            .isUUID()
            .withMessage('Invalid event ID')
    ],
    validate,
    deleteEventCoverController
);

router.post(
    '/events/:eventId/images',
    requireAuth,
    [
        param('eventId')
            .isUUID()
            .withMessage('Invalid event ID')
    ],
    validate,
    receiveImage,
    addEventImageController
);

router.delete(
    '/events/:eventId/images/:imageId',
    requireAuth,
    [
        param('eventId')
            .isUUID()
            .withMessage('Invalid event ID'),
        param('imageId')
            .isUUID()
            .withMessage('Invalid image ID')
    ],
    validate,
    deleteEventImageController
);

export default router;