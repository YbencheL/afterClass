import cookieParser from 'cookie-parser';
import {
    verifyAccessToken,
} from '../services/jwtService.js';
import AppError from './../utils/AppError.js';
import prisma from './../db.js';
import codes from './../utils/errorCodes.js';
import { parseCookie } from 'cookie';

async function getUserFromToken(accessToken) {
    if (!accessToken)
        throw new AppError('no accessToken found', 401, codes.UNAUTHORIZED);

    const payload = verifyAccessToken(accessToken);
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

async function requireAdmin(req, res, next) {
    try {
        req.user = await getUserFromToken(req.signedCookies.accessToken);
        if (req.user.role !== 'admin') {
            throw new AppError('unauthorized', 403, codes.FORBIDDEN);
        }
        next();
    } catch (error) {
        next(error);
    }
}

async function getUserFromCookieHeader(rawCookieHeader) {
    const cookies = parseCookie(rawCookieHeader || '');
    const accessToken = cookieParser.signedCookie(cookies.accessToken, process.env.COOKIE_SECRET);
    return getUserFromToken(accessToken);
}

export { 
    requireAuth,
    getUserFromCookieHeader,
    requireAdmin
};