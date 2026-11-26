import express from 'express';
import { body, param } from 'express-validator';

import { requireAuth } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { createRatingController, getEventRatingsController } from '../controllers/ratingController.js';

const router = express.Router();

const createRatingRules = [
    param('id')
        .isUUID()
        .withMessage('Invalid event ID'),
    body('score')
        .isInt({min: 1, max: 5})
        .withMessage('Score must be an integer from 1 to 5'),

    body('comment')
        .optional()
        .isString().withMessage('Comment must be a string').bail()
        .trim()
        .isLength({max: 500})
        .withMessage('Comment must be at most 500 characters')
];

router.post(
    '/:id/ratings',
    requireAuth,
    createRatingRules,
    validate,
    createRatingController
);

const getRatingRules = [
    param('id')
        .isUUID()
        .withMessage('Invalid event ID')
];

router.get(
    '/:id/ratings',
    requireAuth, 
    getRatingRules,
    validate,
    getEventRatingsController
);

export default router;