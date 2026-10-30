import express from 'express';
import {requireAuth} from './../middleware/auth.middleware.js';
import { exportController, deleteController } from './../controllers/gdprController.js';
import { body } from 'express-validator'
import validate from '../middleware/validate.middleware.js';

const router = express.Router();

const deleteRules = [
    body('password')
        .isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 charachters')
        .optional(),
    body('code')
        .trim()
        .matches(/^\d{6}$/).withMessage('code must be exactly 6 digits')
]

router.get('/export', requireAuth, exportController);

router.delete('/delete', requireAuth, deleteController, validate, deleteController);

export default router;
