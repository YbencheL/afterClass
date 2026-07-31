require('dotenv').config();
const express = require('express');
const jwt = require('jsonwebtoken');
const catchAsync = require('./../utils/catchAsync');
const AppError = require('./../utils/AppError');
const {authenticateToken} = require('./../index');

const router = express.Router();

router.get('/ping', (req, res) => {
    res.status(200).json({
        status: 'success',
        ok: true
    });
})

router.post('/login', authenticateToken, catchAsync((req, res) => {
    if (!req.body.username)
        throw new AppError("Missing username!", 400);
    const username = req.body.username;
    const user = { name: username };
    
    const accessToken = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET);
    res.status(200).json({ accessToken: accessToken });
}));

module.exports = router;