import express from 'express';
import {
    registerController,
    loginController,
    refreshController,
    meController,
    logoutController,
    meUpdateInfo,
    meUpdatePassword,
    callbackGoogle,
} from './../controllers/authController.js';
import {requireAuth} from './../middleware/auth.middleware.js';
import validate from './../middleware/validate.middleware.js';
import { body } from 'express-validator';
import passport from 'passport';

const router = express.Router();

const registerRules = [
    body('email')
        .isEmail().withMessage('Must be a valid email address')
        .normalizeEmail(),

    body('username')
        .trim()
        .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters').bail()
        .matches(/^[A-Za-z0-9_]+$/).withMessage('Username can only contain letters, digits and underscore'),
    body('password')
        .isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters'),
];

const loginRules = [
    body('email')
        .isEmail().withMessage('Must be a valid email address')
        .normalizeEmail(),

    body('password')
        .notEmpty().withMessage('missing password').bail()
        .isLength({ min: 8, max: 128 }).withMessage('Password must be at leat 8 charachters')
];

const passwordRules = [
    body('new_password')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('current_password')
        .notEmpty().withMessage('missing current password')
];

const infoRules = [
    body('username')
        .trim()
        .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters').bail()
        .matches(/^[A-Za-z0-9_]+$/).withMessage('Username can only contain letters, digits and underscore')
        .optional(),

    body('display_name')
        .trim()
        .isLength({ min: 2, max: 100 }).withMessage('Display name must be 2-100 charachters')
        .optional(),

    body('bio')
        .isLength({ max: 500 }).withMessage('bio can not exceed 500 charachters')
        .optional(),
    
];

router.get('/google', 
    passport.authenticate('google', { scope: ['email', 'profile'] })
);

router.get('/google/callback',
    passport.authenticate('google', {
        session: false,
        failureRedirect: `${process.env.FRONTEND_URL}/login?error=oauth_failed`
    }),
    callbackGoogle
);

router.post('/register', registerRules, validate, registerController);

router.post('/login', loginRules, validate, loginController);

router.post('/refresh', refreshController);

router.get('/me', requireAuth, meController);

router.put('/me', requireAuth, infoRules, validate, meUpdateInfo);

router.put('/me/password', requireAuth, passwordRules, validate, meUpdatePassword);

router.post('/logout', logoutController);

export default router;
