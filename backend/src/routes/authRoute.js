const express = require('express');
const {
        registerController,
        loginController,
        refreshController,
        meController,
        logoutController,
        meUpdateInfo,
        meUpdatePassword,
} = require('./../controllers/authController');
const {requireAuth} = require('./../middleware/auth.middleware');
const validate = require('./../middleware/validate.middleware');
const { body } = require('express-validator');

const router = express.Router();

const registerRules = [
    body('email')
        .isEmail().withMessage('Must be a valid email address')
        .normalizeEmail(),

    body('username')
        .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters')
        .trim(),

    body('password')
        .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),

    body('display_name')
        .notEmpty().withMessage('Display name is required')
        .isLength({ max: 100 }).withMessage('Display name too long')
        .trim()
];

const loginRules = [
    body('email')
        .isEmail().withMessage('Must be a valid email address')
        .normalizeEmail(),

    body('password')
        .notEmpty().withMessage('missing password'),
];

router.post('/register', registerRules, validate, registerController);

router.post('/login', loginRules, validate, loginController);

router.post('/refresh', refreshController);

router.get('/me', requireAuth, meController);

router.put('/me', requireAuth, meUpdateInfo);

router.put('/me/password', requireAuth, meUpdatePassword);

router.post('/logout', logoutController);

module.exports = router;
