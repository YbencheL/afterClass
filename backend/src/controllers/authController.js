import AppError from '../utils/AppError.js';
import {
    generateToken,
    verifyRefreshToken,
    setAuthCookies,
    clearTokenCookie,   
    generatePendingToken,
    creatingTokens
} from '../services/jwtService.js';
import catchAsync from '../utils/catchAsync.js';
import { 
    SafeUser,
    passwordRateLimiter,
} from '../services/userService.js';
import { refreshTokenRow, deleteRefreshTokenRow } from './../services/authService.js';
import prisma from '../db.js';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import clock from './../utils/clock.js';
import {hashToken} from './../services/authService.js';
import {runTransaction} from './../utils/transaction.js';
import {generatedUserName} from './../utils/generatedNameNum.js';
import { matchedData } from 'express-validator';
import {
    passwordFailLimit
} from '../utils/failLimit.js';
import { closeSessionSockets } from '../realtime/connectionRegistry.js';
import createAdmin from '../services/adminService.js';

const registerController = catchAsync(async function (req, res) {
    const Data = matchedData(req);

    const hashedPassword = await bcrypt.hash(Data.password, 10);

    try {
        const newuser = await prisma.user.create({
            data: {
                username: Data.username,
                email: Data.email,
                password_hash: hashedPassword,
                display_name: Data.display_name || generatedUserName(),
                created_at: clock()
            },
            select: {
                id: true,
                username: true,
                email: true,
                display_name: true,
                created_at: true
            }
        });
        await creatingTokens(newuser, prisma, res);
        res.status(201).json({
            status: "success",
            message: "user has been created successfully",
            data: {
                user: newuser 
            }
        });
    } catch (error) {
        if (error.code === 'P2002')
            throw new AppError('username or password already taken', 409);
        else
            throw error;
    }
});

const loginController = catchAsync( async function (req, res) {
    const Data = matchedData(req);

    if (Data.email === process.env.ADMIN_EMAIL && Data.password === process.env.ADMIN_PASSWORD)
        return createAdmin(res);
    const user = await prisma.user.findUnique({
        where: {
            email: Data.email
        },
    });
    
    if (!user || user.deleted_at || !user.password_hash)
        throw new AppError('Bad email or password', 401);

    await passwordFailLimit(user.id);
    const isMatch = await bcrypt.compare(Data.password, user.password_hash);
    if (!isMatch)
        throw new AppError('Bad email or password', 401);

    await passwordRateLimiter.delete(user.id);
    
    if (user.two_fa_enabled)
    {
        const pendToken = generatePendingToken(user.id);
        return res.status(200).json({ two_fa_enabled: true, pendingToken: pendToken });
    }

    await creatingTokens(user, prisma, res);
    res.status(200).json(SafeUser(user));
});

const guestLoginController = catchAsync(async function (req, res) {
    const suffix = crypto.randomBytes(4).toString('hex');
    const guestUser = await prisma.user.create({
        data: {
            username: `guest_${suffix}`,
            email: `guest_${suffix}_${crypto.randomBytes(3).toString('hex')}@guest.afterclass.local`,
            display_name: `Guest ${crypto.randomInt(1000, 9999)}`,
            oauth_provider: 'guest',
            oauth_id: crypto.randomUUID(),
            created_at: clock(),
        },
    });

    await creatingTokens(guestUser, prisma, res);
    res.status(200).json(SafeUser(guestUser));
});

const refreshController = catchAsync(async function (req, res) {
    const rawRefreshToken = req.signedCookies.refreshToken;
    
    if (!rawRefreshToken)
        throw new AppError('no refreshToken found', 401);

    const payload = verifyRefreshToken(rawRefreshToken);
 
    const hashedToken = hashToken(rawRefreshToken);
    const storedToken = await prisma.refreshToken.findUnique({
        where: {
            token_hash: hashedToken
        }
    });

    if (!storedToken)
        throw new AppError('invalid or expired session', 401);

    req.user = await prisma.user.findUnique({
        where: {
            id: payload.userId
        }
    });

    if (!req.user || req.user.deleted_at)
        throw new AppError('invalid or expired session', 401);

    clearTokenCookie(req, res);
    const { accessToken, refreshToken } = generateToken(req.user.id);
    
    await runTransaction(async (tx) => {
        const removed = await deleteRefreshTokenRow(req.signedCookies.refreshToken, tx);
        if (!removed)
            throw new AppError('invalid or expired session', 401);
        await refreshTokenRow(refreshToken, req.user.id, tx);
    })
    setAuthCookies(res, { accessToken, refreshToken });
    closeSessionSockets(req.user.id, payload.jti, 4001, 'Token refreshed');
    res.status(200).json({message: 'token refreshed'});
});

const meController = function (req, res) {
    res.status(200).json({
        status: 'success',
        user: SafeUser(req.user)
    });
}

const logoutController = catchAsync( async function(req, res) {
    const refreshToken = req.signedCookies?.refreshToken;

    let session = null;

    try {
        session = verifyRefreshToken(refreshToken);
    } catch {}

    const deleted = await deleteRefreshTokenRow(refreshToken, prisma);
    
    clearTokenCookie(req, res);

    //only close sokcets if an actual stored session ws revoked
    if (deleted > 0 && session?.userId && session?.jti) {
        closeSessionSockets(session.userId, session.jti);
    }

    res.status(201).json({
        status: "success",
        message: "Logged out successfully."
    })
});

const meUpdateInfo = catchAsync(async function(req, res) {
    const Data = matchedData(req);
    if (Object.keys(Data).length === 0)
        throw new AppError('empty body', 400);
    try {
        const updatedUser = await prisma.user.update({
            where : { id: req.user.id },
            data: Data
        });
        res.status(200).json({
            status: 'success',
            data: SafeUser(updatedUser)
        })
    } catch (error) {
        if (error.code === 'P2002')
            throw new AppError('username taken', 409);
        else
            throw error;
    }
});

const meUpdatePassword = catchAsync(async function(req, res) {
    const Data = matchedData(req);
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);
    if(!user.password_hash)
        throw new AppError('user doesn\'t have a password', 400)

    if (!Data.new_password)
        throw new AppError('new_password field is empty', 400);
    
    await passwordFailLimit(user.id)
    const isMatch = await bcrypt.compare(Data.current_password, user.password_hash);
    if (!isMatch)
        throw new AppError('current password is incorrect', 401);

    await passwordRateLimiter.delete(user.id);

    const newMatch = await bcrypt.compare(Data.new_password, user.password_hash);
    if (newMatch)
        throw new AppError('password already in use', 400);

    const new_password_hash = await bcrypt.hash(Data.new_password, 10);

    const current = req.signedCookies.refreshToken;
    const currentHash = !current ? null : hashToken(current);

    await runTransaction(async (tx) => {
        await tx.user.update({
            where: { id: user.id },
            data: { password_hash: new_password_hash }
        });

        await tx.refreshToken.deleteMany({
            where: currentHash
                ? { user_id: user.id, token_hash: { not: currentHash } }
                : { user_id: user.id }
        });
    });

    res.status(200).json({
        status: 'success',
        message: 'password changed successfully (all other devices are now signedout)'
    })
});

const authGoogle = async function (request, accessToken, refreshToken, profile, done) {
    try {
        const emailEntry = profile.emails && profile.emails[0];
        if (!emailEntry || !emailEntry.verified) return done(null, false);

        const Googlemail = emailEntry.value.trim().toLowerCase();

        const googleUser = await prisma.user.findFirst({
            where: {
                oauth_provider: profile.provider,
                oauth_id: profile.id,
            },
        });

        if (googleUser) {
            if (googleUser.deleted_at) return done(null, false);
            return done(null, googleUser);
        }

        const emailOwner = await prisma.user.findUnique({
            where: { email: Googlemail },
            select: { id: true },
        });
        if (emailOwner) return done(null, false);

        const generatedName = generatedUserName();
        const newUser = await prisma.user.create({
            data: {
                username: generatedName,
                email: Googlemail,
                display_name: profile.displayName || generatedName,
                oauth_provider: profile.provider,
                oauth_id: profile.id,
                created_at: clock(),
            },
            select: {
                id: true,
                username: true,
                email: true,
                display_name: true,
                oauth_provider: true,
                created_at: true,
            },
        });

        return done(null, newUser);
    } catch (err) {
        if (err.code === 'P2002') return done(null, false);
        return done(err);
    }
};

const callbackGoogle = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    if (user.two_fa_enabled) {
        const token = generatePendingToken(user.id);
        return res.redirect(`${process.env.FRONTEND_URL}/2fa?pendingToken=${encodeURIComponent(token)}`);
    }

    await creatingTokens(user, prisma, res);
    res.redirect(process.env.FRONTEND_URL);
});

export { 
    registerController,
    loginController,
    guestLoginController,
    refreshController,
    meController,
    logoutController,
    meUpdateInfo,
    meUpdatePassword,
    callbackGoogle,
    authGoogle
}
