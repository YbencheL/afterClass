import express from 'express';
import { requireAdmin } from './../middleware/auth.middleware.js';
import { 
    adminController,
    deleteUserController,
    userlistController
} from '../controllers/adminController.js';

const router = express.Router();

router.get('/users', requireAdmin, adminController);

router.get('/users/:userId', requireAdmin, userlistController);

router.delete('/users/:userId', requireAdmin, deleteUserController);

export default router;