import jwt from "jsonwebtoken";
import AppError from '../utils/AppError.js';
import crypto from "crypto";
import { refreshTokenRow } from "./authService.js";

const ALGORITHM = 'HS256';

const generateToken = (userId) => {
    if (!userId)
        throw new AppError("missing value", 400);
    const payload = {
        userId: userId,
        jti: crypto.randomUUID(),
    };

    const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
        algorithm: ALGORITHM,
        expiresIn: '15m' });
    const refreshToken = jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
        algorithm: ALGORITHM,
        expiresIn: '7d' });

    return { accessToken, refreshToken }
}

const verifyAccessToken = (token) => {
    try {
        if (!token)
            throw new AppError("missing token", 401);
        return jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, { algorithms: [ALGORITHM] });
    } catch (error) {
        throw new AppError("invalid or expired token", 401);
    }
}

const verifyRefreshToken = (token) => {
    if (!token)
        throw new AppError("missing token", 401);

    try {
        return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, { algorithms: [ALGORITHM] });
    } catch (error) {
        throw new AppError("invalid or expired token", 401);
    }
}

const getCookieBaseOptions = () => {
    const isProd = process.env.NODE_ENV === 'production';
    const sameSite = process.env.COOKIE_SAME_SITE === 'none' ? 'none' : 'lax';
    return {
        httpOnly: true,
        signed: true,
        secure: isProd || sameSite === 'none',
        sameSite,
    };
};

const setAuthCookies = (res, tokens) => {
    const { accessToken, refreshToken } = tokens;
    const baseOptions = getCookieBaseOptions();

    res.cookie('accessToken', accessToken, {
        ...baseOptions,
        maxAge: 15 * 60 * 1000
    });

    res.cookie('refreshToken', refreshToken, {
        ...baseOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
};

const clearTokenCookie = (req, res) => {
    const baseOptions = getCookieBaseOptions();
    res.clearCookie('accessToken', baseOptions);
    res.clearCookie('refreshToken', baseOptions);
};

const generatePendingToken = (userId) => {
    if (!userId)
        throw new AppError("missing value", 400);
    const payload = {
        userId: userId,
        purpose: '2fa',
        jti: crypto.randomUUID(),
    };

    const pendingToken = jwt.sign(payload, process.env.PENDING_TOKEN_SECRET, {
        algorithm: ALGORITHM,
        expiresIn: '5m'
    });
    
    return pendingToken;
}


const verifyPendingToken = (token) => {
    try {
        if (!token)
            throw new AppError("missing token", 401);
        const payload = jwt.verify(token, process.env.PENDING_TOKEN_SECRET, { algorithms: [ALGORITHM] });
        if (payload.purpose != '2fa' || typeof payload.userId !== 'string'
            || !payload.userId)
            throw new AppError('invalid token', 401);
        return payload.userId;
    } catch (error) {
        throw new AppError("invalid or expired token", 401);
    }
}

const creatingTokens = async(user, client, res) => {
    const { accessToken, refreshToken } = generateToken(user.id);
    await refreshTokenRow(refreshToken, user.id, client);
    setAuthCookies(res, { accessToken, refreshToken });
};

export {
    generateToken,
    verifyAccessToken,
    verifyRefreshToken,
    setAuthCookies,
    clearTokenCookie,
    verifyPendingToken,
    generatePendingToken,
    creatingTokens
};