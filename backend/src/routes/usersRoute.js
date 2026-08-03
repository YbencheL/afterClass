require('dotenv').config();
const express = require('express');
const { requireAuth, requireSeller } = require('./../middleware/auth.middleware');
const jwtServices = require('./../services/jwt.service');
const catchAsync = require('./../utils/catchAsync');

const router = express.Router();

router.get('/ping', (req, res) => {
    res.status(200).json({
        status: 'success',
        ok: true
    });
})

router.post('/login', catchAsync(async (req, res) => {
    const { accessToken, refreshToken } = jwtServices.generateToken(req.body.userId, req.body.email);
    await jwtServices.setAuthCookies(res, req.body.userId, { accessToken, refreshToken });

    res.status(200).json({
        refreshToken: refreshToken,
        accessToken: accessToken
    });
}));

router.get('/me', requireAuth, (req, res) => {
    res.status(200).json({
        status: 'success',
        user: req.user
    });
});

module.exports = router;