import express from 'express';
import { body, param, query } from 'express-validator';
import { requireAuth } from '../middleware/auth.middleware.js';
import { receiveImage } from '../middleware/upload.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
    listMemoriesController,
    getMemoryByEventIdController,
    addMemoryPhotoController,
    deleteMemoryPhotoController,
    toggleMemoryHeartController,
    addMemoryCommentController,
} from '../controllers/memoryController.js';

const router = express.Router();

const eventIdRule = [
    param('eventId').isUUID().withMessage('Invalid event ID'),
];

router.get(
    '/',
    requireAuth,
    [
        query('filter').optional().isIn(['all', 'attended']).withMessage('Invalid filter'),
        query('sort').optional().isIn(['recent', 'rated', 'loved']).withMessage('Invalid sort'),
    ],
    validate,
    listMemoriesController,
);

router.get(
    '/:eventId',
    requireAuth,
    eventIdRule,
    validate,
    getMemoryByEventIdController,
);

router.post(
    '/:eventId/photos',
    requireAuth,
    eventIdRule,
    validate,
    receiveImage,
    addMemoryPhotoController,
);

router.delete(
    '/:eventId/photos/:photoId',
    requireAuth,
    [
        param('eventId').isUUID().withMessage('Invalid event ID'),
        param('photoId').isUUID().withMessage('Invalid photo ID'),
    ],
    validate,
    deleteMemoryPhotoController,
);

router.post(
    '/:eventId/heart',
    requireAuth,
    eventIdRule,
    validate,
    toggleMemoryHeartController,
);

router.post(
    '/:eventId/comments',
    requireAuth,
    [
        ...eventIdRule,
        body('content')
            .isString().withMessage('Comment must be a string').bail()
            .trim()
            .isLength({ min: 1, max: 500 }).withMessage('Comment must be 1 to 500 characters'),
    ],
    validate,
    addMemoryCommentController,
);

export default router;
