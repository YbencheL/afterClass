import express from 'express';
import { requireAuth } from './../middleware/auth.middleware.js';
import {
        generate2Fa,
        verifyQrcode,
        verify2Fa,
        disable2Fa,
        findingUser,
} from '../controllers/userController.js';
import { body } from 'express-validator';

const router = express.Router();

const verify2faRules = [
    body('code')
        .isString().withMessage('code must be a string').bail()
        .trim()
        .matches(/^\d{6}$/).withMessage('code must be exactly 6 digits'),
];

const validate2faRules = [
    body('pendingToken')
        .isString().withMessage('pendingToken must be a string').bail()
        .trim()
        .notEmpty().withMessage('pendingToken is required').bail(),
    body('code')
        .isString().withMessage('code must be a string').bail()
        .trim()
        .matches(/^\d{6}$/).withMessage('code must be exactly 6 digits'),
];

const disable2faRules = [
    body('code')
        .isString().withMessage('code must be a string').bail()
        .trim()
        .matches(/^\d{6}$/).withMessage('code must be exactly 6 digits'),
];

router.get('/ping', (req, res) => {
    res.status(200).json({
        status: 'success',
        ok: true
    });
});

router.get('/2fa/setup', requireAuth, generate2Fa);

router.post('/2fa/verify', requireAuth, verify2faRules, validate, verifyQrcode);

router.post('/2fa/validate', validate2faRules, validate, verify2Fa);

router.post('/2fa/disable', requireAuth, disable2faRules, validate, disable2Fa);

router.get('/:username', requireAuth, findingUser);

export default router;