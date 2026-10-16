const jwt = require("jsonwebtoken");
const AppError = require('../utils/AppError.js');
const prisma = require('../db.js');
const {hashToken} = require('./authService.js');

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

exports.clearTokenCookie = async (req, res) => {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');

    if (!req.signedCookies.refreshToken)
        throw new AppError("missing token", 401);

    const hashedRefreshToken = hashToken(req.signedCookies.refreshToken);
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