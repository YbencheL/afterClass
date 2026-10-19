import express from 'express';
import {requireAuth} from './../middleware/auth.middleware.js';
import { exportController, deleteController } from './../controllers/gdprController.js';

const router = express.Router();

router.get('/export', requireAuth, exportController);

router.delete('/delete', requireAuth, deleteController);

export default router;
