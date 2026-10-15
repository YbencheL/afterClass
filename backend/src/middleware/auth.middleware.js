const cookieParser = require('cookie-parser');
const cookie = require('cookie');
const jwtServices = require('./../services/jwt.service');
const AppError = require('./../utils/AppError');
const prisma = require('./../db');
const codes = require('./../utils/errorCodes');

async function getUserFromToken(accessToken) {
    if (!accessToken)
        throw new AppError('no accessToken found', 401, codes.UNAUTHORIZED);

    const payload = jwtServices.verifyAccessToken(accessToken);
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });

    if (!user || user.deleted_at)
        throw new AppError('invalid session', 401, codes.UNAUTHORIZED);
    return user;
}

async function requireAuth(req, res, next) {
    try {
        req.user = await getUserFromToken(req.signedCookies.accessToken);
        next();
    } catch (error) {
        next(error);
    }
}

async function getUserFromCookieHeader(rawCookieHeader) {
    const cookies = cookie.parse(rawCookieHeader || '');
    const accessToken = cookieParser.signedCookie(cookies.accessToken, process.env.COOKIE_SECRET);
    return getUserFromToken(accessToken);
}

module.exports = { requireAuth, getUserFromCookieHeader };