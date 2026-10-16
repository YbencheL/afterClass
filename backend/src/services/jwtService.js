const jwt = require("jsonwebtoken");
const AppError = require('../utils/AppError.js');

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

exports.setAuthCookies = async (res, tokens) => {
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
};

exports.clearTokenCookie = async (req, res) => {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
};