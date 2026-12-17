import express from 'express';
import { requireAuth } from './../middleware/auth.middleware.js';
import {
        generate2Fa,
        verifyQrcode,
        verify2Fa,
        disable2Fa,
        searchUsers,
        findingUser,
} from '../controllers/userController.js';
import validate from './../middleware/validate.middleware.js';
import { body, query } from 'express-validator';

const router = express.Router();

const verify2faRules = [
    body('code')
        .isString().withMessage('Only a string is valid').bail()
        .trim()
        .matches(/^\d{6}$/).withMessage('code must be exactly 6 digits'),
];

const validate2faRules = [
    body('pendingToken')
        .isString().withMessage('Only a string is valid').bail()
        .trim()
        .notEmpty().withMessage('pendingToken is required'),
    body('code')
        .isString().withMessage('Only a string is valid').bail()
        .trim()
        .matches(/^\d{6}$/).withMessage('code must be exactly 6 digits'),
];

const disable2faRules = [
    body('code')
        .isString().withMessage('Only a string is valid').bail()
        .trim()
        .matches(/^\d{6}$/).withMessage('code must be exactly 6 digits'),
];

const searchUsersRules = [
    query('q')
        .optional()
        .isString().withMessage('Query must be a string').bail()
        .trim()
        .isLength({ max: 100 }).withMessage('Query cannot exceed 100 characters'),
];

router.get('/2fa/setup', requireAuth, generate2Fa);

router.post('/2fa/verify', requireAuth, verify2faRules, validate, verifyQrcode);

router.post('/2fa/validate', validate2faRules, validate, verify2Fa);

router.post('/2fa/disable', requireAuth, disable2faRules, validate, disable2Fa);

router.get('/search', requireAuth, searchUsersRules, validate, searchUsers);

router.get('/:username', requireAuth, findingUser);

export default router;