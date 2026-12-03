import express from "express";
import { requireAuth  } from "../middleware/auth.middleware.js";
import { 
    addFriendController,
    DeleteFirendController,
    friendsController,
    friendsInviteController
} from "../controllers/friendsController.js"
import validate from "../middleware/validate.middleware.js";
import { body, param, query } from "express-validator";

const router = express.Router();

const friendsRule = [
    param('userId')
        .isUUID().withMessage('The friend id must be written as a UUID'),
]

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

router.post('/:userId', requireAuth, friendsRule, validate, addFriendController);

router.delete('/:userId', requireAuth, friendsRule, validate, DeleteFirendController);

router.get('/', requireAuth, listRule, validate, friendsController);

router.post('/:userId/invite', requireAuth, inviteRule, validate, friendsInviteController);

export default router;