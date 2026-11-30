import express from "express";
import { requireAuth  } from "../middleware/auth.middleware.js";
import { 
    addFriendController,
    DeleteFirendController,
    friendsController,
    friendsInviteController
} from "../controllers/friendsController.js"
import validate from "../middleware/validate.middleware.js";
import { param, body } from "express-validator";

const router = express.Router();

const friendsRule = [
    param('userId')
        .isUUID().withMessage('The friend id must be written as a UUID'),
    body('eventId')
        .isUUID().withMessage('The event id must be a UUID')
        .optional()
]

const invitesRule = [
    param('userId')
        .isUUID().withMessage('The friend id must be written as a UUID'),
]

const listRule = [
    body('eventId')
    .isString().withMessage('Only a string is valid').bail()
    .notEmpty().withMessage('The event id is messing').bail()
    .isUUID().withMessage('The event id must be a UUID')
]

router.post('/:userId', requireAuth, friendsRule, validate, addFriendController);

router.delete('/:userId', requireAuth, friendsRule, validate, DeleteFirendController);

router.get('/', requireAuth, listRule, validate, friendsController);

router.post('/:userId/invite', requireAuth, invitesRule, validate, friendsInviteController);

export default router;