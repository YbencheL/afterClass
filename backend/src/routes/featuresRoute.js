import express from 'express';
import { body, param, query } from 'express-validator';
import { requireAuth, requireAdmin } from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
    joinWaitlistController,
    leaveWaitlistController,
    listEventWaitlistController,
    toggleSavedEventController,
    listSavedEventsController,
    getEventShareQrController,
    listConversationsController,
    getOrCreateConversationController,
    listDirectMessagesController,
    getDmUnreadCountController,
    markDmReadController,
    sendDirectMessageController,
    acceptDmRequestController,
    deleteDmRequestController,
    listRoomPollsController,
    createRoomPollController,
    votePollController,
    createReportController,
    listAdminReportsController,
    resolveReportController,
} from '../controllers/featureController.js';

export const eventFeaturesRouter = express.Router();

eventFeaturesRouter.get('/me/saved', requireAuth, listSavedEventsController);

eventFeaturesRouter.post(
    '/:eventId/waitlist',
    requireAuth,
    [param('eventId').isUUID().withMessage('Invalid event ID')],
    validate,
    joinWaitlistController,
);
eventFeaturesRouter.delete(
    '/:eventId/waitlist/me',
    requireAuth,
    [param('eventId').isUUID().withMessage('Invalid event ID')],
    validate,
    leaveWaitlistController,
);
eventFeaturesRouter.get(
    '/:eventId/waitlist',
    requireAuth,
    [param('eventId').isUUID().withMessage('Invalid event ID')],
    validate,
    listEventWaitlistController,
);

eventFeaturesRouter.post(
    '/:eventId/save',
    requireAuth,
    [param('eventId').isUUID().withMessage('Invalid event ID')],
    validate,
    toggleSavedEventController,
);

eventFeaturesRouter.get(
    '/:eventId/share-qr',
    requireAuth,
    [param('eventId').isUUID().withMessage('Invalid event ID')],
    validate,
    getEventShareQrController,
);

export const dmRouter = express.Router();

dmRouter.get('/', requireAuth, listConversationsController);
dmRouter.get('/unread-count', requireAuth, getDmUnreadCountController);
dmRouter.post(
    '/:friendId',
    requireAuth,
    [param('friendId').isUUID().withMessage('Invalid friend ID')],
    validate,
    getOrCreateConversationController,
);
dmRouter.get(
    '/:conversationId/messages',
    requireAuth,
    [param('conversationId').isUUID().withMessage('Invalid conversation ID')],
    validate,
    listDirectMessagesController,
);
dmRouter.post(
    '/:conversationId/read',
    requireAuth,
    [param('conversationId').isUUID().withMessage('Invalid conversation ID')],
    validate,
    markDmReadController,
);
dmRouter.post(
    '/:conversationId/messages',
    requireAuth,
    [
        param('conversationId').isUUID().withMessage('Invalid conversation ID'),
        body('content')
            .isString().withMessage('Content must be a string').bail()
            .trim()
            .isLength({ min: 1, max: 2000 }).withMessage('Message must be 1 to 2000 characters'),
    ],
    validate,
    sendDirectMessageController,
);
dmRouter.post(
    '/:conversationId/accept',
    requireAuth,
    [param('conversationId').isUUID().withMessage('Invalid conversation ID')],
    validate,
    acceptDmRequestController,
);
dmRouter.delete(
    '/:conversationId',
    requireAuth,
    [param('conversationId').isUUID().withMessage('Invalid conversation ID')],
    validate,
    deleteDmRequestController,
);

export const pollsRouter = express.Router();

pollsRouter.get(
    '/rooms/:roomId/polls',
    requireAuth,
    [param('roomId').isUUID().withMessage('Invalid room ID')],
    validate,
    listRoomPollsController,
);
pollsRouter.post(
    '/rooms/:roomId/polls',
    requireAuth,
    [
        param('roomId').isUUID().withMessage('Invalid room ID'),
        body('question')
            .isString().withMessage('Question must be a string').bail()
            .trim()
            .isLength({ min: 3, max: 200 }).withMessage('Question must be 3 to 200 characters'),
        body('options')
            .isArray({ min: 2, max: 5 }).withMessage('Provide 2 to 5 poll options'),
        body('options.*')
            .isString().trim().isLength({ min: 1, max: 120 }).withMessage('Option must be 1 to 120 characters'),
    ],
    validate,
    createRoomPollController,
);
pollsRouter.post(
    '/polls/:pollId/vote',
    requireAuth,
    [
        param('pollId').isUUID().withMessage('Invalid poll ID'),
        body('option_id').isUUID().withMessage('Invalid option ID'),
    ],
    validate,
    votePollController,
);

export const reportsRouter = express.Router();

reportsRouter.post(
    '/',
    requireAuth,
    [
        body('target_type').isIn(['event', 'user', 'message', 'memory_comment']).withMessage('Invalid target type'),
        body('target_id').isString().trim().isLength({ min: 1, max: 100 }).withMessage('Target ID is required'),
        body('reason').isString().trim().isLength({ min: 2, max: 100 }).withMessage('Reason is required'),
        body('details').optional().isString().trim().isLength({ max: 1000 }),
    ],
    validate,
    createReportController,
);

export const adminReportsRouter = express.Router();

adminReportsRouter.get(
    '/',
    requireAdmin,
    [query('status').optional().isIn(['all', 'open', 'resolved', 'dismissed'])],
    validate,
    listAdminReportsController,
);
adminReportsRouter.patch(
    '/:reportId',
    requireAdmin,
    [
        param('reportId').isUUID().withMessage('Invalid report ID'),
        body('status').isIn(['open', 'resolved', 'dismissed']).withMessage('Invalid status'),
    ],
    validate,
    resolveReportController,
);
