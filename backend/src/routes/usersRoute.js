const express = require('express');
const { requireAuth } = require('./../middleware/auth.middleware');
const { registerController,
        loginController,
        refreshController,
        meController,
        logoutController,
        callbackGoogle,
        generate2Fa,
        verifyQrcode,
        verify2Fa,
        disable2Fa,
        findingUser,
        meUpdateInfo,
        meUpdatePassword,
        deleteController,
        exportController
} = require('../controllers/userController');
const validate = require('./../middleware/validate.middleware')
const { SafeUser } = require('./../services/userService');
const { body } = require('express-validator');
const passport = require('passport');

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

router.get('/ping', (req, res) => {
    res.status(200).json({
        status: 'success',
        ok: true
    });
});

router.post('/register', registerRules, validate, registerController);

router.post('/login', loginController);

router.post('/auth/refresh', refreshController);

router.get('/me', requireAuth, meController);

router.put('/me', requireAuth, meUpdateInfo);

router.put('/me/password', requireAuth, meUpdatePassword);

router.post('/logout', requireAuth, logoutController);

router.get('/auth/google', 
    passport.authenticate('google', { scope: ['email', 'profile'] }),
    (req, res) => {
        res.status(200).json(SafeUser(req.user));
    }
);

router.get('/auth/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: '/login' }),
    callbackGoogle
);

router.get('/2fa/setup', requireAuth, generate2Fa);

router.post('/2fa/verify', requireAuth, verifyQrcode);

router.post('/2fa/validate', verify2Fa);

router.post('/2fa/disable', requireAuth, disable2Fa);

router.get('/export', requireAuth, exportController);

router.delete('/delete', requireAuth, deleteController);

router.get('/:username', findingUser);


module.exports = router;