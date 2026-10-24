import express from "express";
import { requireAuth  } from "../middleware/auth.middleware.js";
import { 
    addFriendController,
    DeleteFirendController,
    friendsController
} from "../controllers/friendsController.js"
import validate from "../middleware/validate.middleware.js";
import { param } from "express-validator";

const router = express.Router();

const friendsRule = [
    param('userId')
        .isUUID().withMessage('The friend id must be written as a UUID')
]

router.post('/:userId', requireAuth, friendsRule, validate, addFriendController);

router.delete('/:userId', requireAuth, friendsRule, validate, DeleteFirendController);

router.get('/', requireAuth, friendsController);

export default router;