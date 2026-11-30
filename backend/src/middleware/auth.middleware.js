import cookieParser from 'cookie-parser';
import {
    verifyAccessToken,
} from '../services/jwtService.js';
import AppError from './../utils/AppError.js';
import prisma from './../db.js';
import codes from './../utils/errorCodes.js';
import { parseCookie } from 'cookie';
import { verifyRefreshToken } from '../services/jwtService.js';
import { hashToken } from '../services/authService.js';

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

// Authenticate a WebSocket connection and identify its login session
export async function getWebSocketSessionFromCookieHeader(rawCookieHeader) {
    const cookies = parseCookie(rawCookieHeader || '');

    // Read the signed authentication cookies.
    const accessToken = cookieParser.signedCookie(
        cookies.accessToken,
        process.env.COOKIE_SECRET
    );

    const refreshToken = cookieParser.signedCookie(
        cookies.refreshToken,
        process.env.COOKIE_SECRET
    );

    if (typeof accessToken !== 'string' ||
        typeof refreshToken !== 'string') {
        throw new AppError('Missing authentication cookies', 401, codes.UNAUTHORIZED);
    }

    // Both tokens were generated for the same login session.
    const accessPayload = verifyAccessToken(accessToken);
    const refreshPayload = verifyRefreshToken(refreshToken);

    if (!accessPayload.jti ||
        accessPayload.jti !== refreshPayload.jti ||
        accessPayload.userId !== refreshPayload.userId) {
        throw new AppError('Invalid session', 401, codes.UNAUTHORIZED);
    }

    // Make sure logout has not removed this session from PostgreSQL.
    const stored = await prisma.refreshToken.findUnique({
        where: {
            token_hash: hashToken(refreshToken)
        },
        select: {
            user_id: true,
            expires_at: true
        }
    });

    if (!stored ||
        stored.user_id !== accessPayload.userId ||
        stored.expires_at <= new Date()) {
        throw new AppError('Session revoked', 401, codes.UNAUTHORIZED);
    }

    // Reuse our existing user validation, including deleted accounts.
    const user = await getUserFromToken(accessToken);

    return {
        user,
        sessionId: accessPayload.jti
    };
}

export { 
    requireAuth,
    getUserFromCookieHeader,
    requireAdmin
};
