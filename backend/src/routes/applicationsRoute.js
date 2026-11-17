import express from 'express';
import { param } from 'express-validator';

import { requireAuth } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { applyToEventController, withdrawApplicationController,
    acceptApplicationController, rejectApplicationController,
    kickApplicationController, listEventApplicationsController } from '../controllers/applicationController.js';

const router = express.Router();

router.post(
    '/:id/applications',
    requireAuth,
    [
        param('id')
            .isUUID()
            .withMessage('Invalid event ID')
    ],
    validate,
    applyToEventController
);

router.delete(
    '/:id/applications/me',
    requireAuth,
    [
        param('id')
            .isUUID()
            .withMessage('Invalid event ID')
    ],
    validate,
    withdrawApplicationController
);

router.post(
    '/:id/accept',
    requireAuth,
    [
        param('id')
            .isUUID()
            .withMessage('Invalid application ID')
    ],
    validate,
    acceptApplicationController
);

router.post(
    '/:id/reject',
    requireAuth,
    [
        param('id')
            .isUUID()
            .withMessage('Invalid application ID')
    ],
    validate,
    rejectApplicationController
);

router.post(
    '/:id/kick',
    requireAuth,
    [
        param('id')
            .isUUID()
            .withMessage('Invalid application ID')
    ],
    validate,
    kickApplicationController
)

router.get(
    '/:id/applications',
    requireAuth,
    [
        param('id')
            .isUUID()
            .withMessage('Invalid event ID')
    ],
    validate,
    listEventApplicationsController
);

export default router;