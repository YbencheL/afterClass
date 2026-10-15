const crypto = require('crypto');
const jwt = require("jsonwebtoken");
const AppError = require('./../utils/AppError');
const prisma = require('./../db.js');

exports.generateToken = (userId, email) => {
    if (!userId || !email)
        throw new AppError("missing value", 400);
    const payload = {
        userId: userId,
        email: email,
    };

    const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {expiresIn: '15m' });
    const refreshToken = jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, { expiresIn: '7d' });

    return { accessToken, refreshToken }
}

exports.verifyAccessToken = (token) => {
    try {
        if (!token)
            throw new AppError("missing token", 401);
        return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    } catch (error) {
        throw new AppError("invalid or expired token", 401);
    }
}

exports.verifyRefreshToken = (token) => {
    if (!token)
        throw new AppError("missing token", 401);

    try {
        return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
    } catch (error) {
        throw new AppError("invalid or expired token", 401);
    }
}

exports.setAuthCookies = async (res, userId, tokens) => {
    const { accessToken, refreshToken } = tokens;

    const isProd = process.env.NODE_ENV === 'production';

    res.cookie('accessToken', accessToken, {
        httpOnly: true,
        signed: true,
        secure: isProd,
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000
    });
    
    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        signed: true,
        secure: isProd,
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    const hashedtoken = crypto.createHash('sha256').update(refreshToken).digest('hex');

    try {
        await prisma.refreshToken.create({
            data: {
                user_id: userId,
                token_hash: hashedtoken,
                expires_at: new Date(Date.now() + 604800000)
            },
        });
    } catch (error) {
        throw new AppError('failed to store refresh token', 500);
    }
};

exports.clearTokenCookie = async (req, res) => {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    if (!req.signedCookies.refreshToken)
        throw new AppError("missing token", 401);

    const hashedRefreshToken = crypto.createHash('sha256').update(req.signedCookies.refreshToken).digest('hex');
    try {
        await prisma.refreshToken.deleteMany({
            where: {
                token_hash: hashedRefreshToken 
            }
        });
    } catch (error) {
        throw new AppError('failed to delete refresh token', 500);
    }
};