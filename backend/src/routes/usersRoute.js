require('dotenv').config();
const express = require('express');
const { requireAuth, requireSeller, validate } = require('./../middleware/auth.middleware');
const { registerController, loginController } = require('./../controllers/registerController');
const toSafeUser = require('../services/userService');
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

router.get('/ping', (req, res) => {
    res.status(200).json({
        status: 'success',
        ok: true
    });
});

router.post('/register', registerRules, validate, registerController);

router.post('/login', loginController);

router.get('/me', requireAuth, (req, res) => {
    res.status(200).json({
        status: 'success',
        user: toSafeUser(req.user)
    });
});

module.exports = router;