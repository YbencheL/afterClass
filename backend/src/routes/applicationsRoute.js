import express from 'express';
import { param } from 'express-validator';

import { requireAuth } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { applyToEventController } from '../controllers/applicationController.js';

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

export default router;