import express from "express";
import { requireAuth  } from "../middleware/auth.middleware.js";
import { friendsController } from "../controllers/friendsController.js"

const router = express.Router();

router.post('/:id', requireAuth, friendsController);

export default router;