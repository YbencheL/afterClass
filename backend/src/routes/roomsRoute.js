import express from 'express';
import { param, query, body } from 'express-validator';

import { requireAuth } from '../middleware/auth.middleware.js'
import validate from '../middleware/validate.middleware.js'

import { getMessagesController, postMessageController } from '../controllers/roomController.js';

const router = express.Router();

router.get(
    '/:id/messages',
    requireAuth,
    [
        param('id')
            .isUUID()
            .withMessage('Invalid room ID'),
        
        query('before_id')
            .optional()
            .isInt({ min: 1, max: 2147483647})
            .withMessage('Invalid message ID'),
        
        query('limit')
            .optional()
            .isInt({ min:1, max: 50})
            .withMessage('Limit must be between 1 and 50')
    ],
    validate,
    getMessagesController
);

router.post(
    '/:id/messages',
    requireAuth,
    [
        //validate the room UUID
        param('id')
            .isUUID()
            .withMessage('Invalid room ID'),
        
        //validate and clean the message text.
        body('content')
            .isString()
            .withMessage('Content must be a string')
            .bail()
            .trim()
            .isLength({min: 1, max: 2000})
            .withMessage('Message must contain 1 to 2000 characters')
    ],
    validate,
    postMessageController
)

export default router;