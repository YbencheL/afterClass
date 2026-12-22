import express from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
    addFriendController,
    acceptFriendRequestController,
    declineFriendRequestController,
    DeleteFirendController,
    friendsController,
    friendRequestsController,
    friendshipStatusController,
    friendsInviteController,
} from "../controllers/friendsController.js";
import validate from "../middleware/validate.middleware.js";
import { body, param, query } from "express-validator";

const router = express.Router();

const friendsRule = [
    param('userId')
        .isUUID().withMessage('The friend id must be written as a UUID'),
];

const listRule = [
    query('eventId')
        .optional()
        .isString().withMessage('The event id must be a string').bail()
        .isUUID().withMessage('The event id must be a UUID'),
];

const inviteRule = [
    param('userId')
        .isUUID().withMessage('The friend id must be written as a UUID'),
    body('eventId')
        .isString().withMessage('The event id must be a string').bail()
        .isUUID().withMessage('The event id must be a UUID'),
];

router.get('/', requireAuth, listRule, validate, friendsController);

router.get('/requests', requireAuth, friendRequestsController);

router.get('/status/:userId', requireAuth, friendsRule, validate, friendshipStatusController);

router.post('/:userId', requireAuth, friendsRule, validate, addFriendController);

router.post('/:userId/accept', requireAuth, friendsRule, validate, acceptFriendRequestController);

router.post('/:userId/decline', requireAuth, friendsRule, validate, declineFriendRequestController);

router.delete('/:userId', requireAuth, friendsRule, validate, DeleteFirendController);

router.post('/:userId/invite', requireAuth, inviteRule, validate, friendsInviteController);

export default router;
