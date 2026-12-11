import express from 'express';
import { requireAdmin } from './../middleware/auth.middleware.js';
import { 
    adminController,
    deleteUserController,
    userlistController,
    userEditController
} from '../controllers/adminController.js';
import validate from '../middleware/validate.middleware.js';
import { body } from 'express-validator';

const router = express.Router();

const infoRules = [
    body('username')
        .isString().withMessage('Only a string is valid').bail()
        .trim()
        .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters').bail()
        .matches(/^[A-Za-z0-9_]+$/).withMessage('Username can only contain letters, digits and underscore')
        .optional(),

    body('display_name')
        .isString().withMessage('Only a string is valid').bail()
        .trim()
        .isLength({ min: 2, max: 100 }).withMessage('Display name must be 2-100 charachters')
        .optional(),

    body('bio')
        .isString().withMessage('Only a string is valid').bail()
        .isLength({ max: 500 }).withMessage('bio can not exceed 500 charachters')
        .optional(),

    body('role')
        .isIn(['user', 'admin']).withMessage('Invalid role')
        .optional()
];

router.get('/users', requireAdmin, adminController);

router.get('/users/:userId', requireAdmin, userlistController);

router.delete('/users/:userId', requireAdmin, deleteUserController);

router.patch('/users/:userId', requireAdmin, infoRules, validate, userEditController);

export default router;