import AppError from '../utils/AppError.js';
import { deleteRefreshTokenRow } from './../services/authService.js';
import {
    clearTokenCookie
} from '../services/jwtService.js';
import catchAsync from '../utils/catchAsync.js';
import { generatedNumbers } from '../utils/generatedNameNum.js';
import prisma from '../db.js';
import {
    GdprExport,
    GdprDeletedUserData
} from '../dto/gdprfunctionsDto.js';
import {runTransaction, lockRow} from './../utils/transaction.js';
import clock from './../utils/clock.js';
import { matchedData } from 'express-validator';
import { passwordFailLimit, twoFaFailLimit } from '../utils/failLimit.js';
import { passwordRateLimiter, twoFaRateLimiter } from '../services/userService.js';
import bcrypt from 'bcrypt';
import { verifyCode } from '../services/twoFactorService.js';

const deleteController = catchAsync(async function(req, res) {
    const Data = matchedData(req);
    const user = req.user;
    if (user.password_hash)
    {
        if (!Data.password)
            throw new AppError('password is required', 400);
        await passwordFailLimit(user.id);
        const isMatch = await bcrypt.compare(Data.password, user.password_hash);
        if (!isMatch)
            throw new AppError('password is incorrect', 401);
        await passwordRateLimiter.delete(user.id);
    }
    if (user.two_fa_enabled)
    {
        if (!Data.code)
            throw new AppError('2FA code is required', 400);
        await twoFaFailLimit(user.id);
        const isValid = verifyCode(user.two_fa_secret, Data.code);
        if (!isValid)
            throw new AppError('Wrong 2FA code', 401);
        await twoFaRateLimiter.delete(user.id);
    }

    // until khona ygad delete avatar function
    const avatarUrl = user.avatar_url;
    
    await runTransaction(async (tx) => {
        await lockRow(tx, 'users', user.id);
        const fresh = await tx.user.findUnique({
            where: { id: user.id },
            select: { deleted_at: true },
        });
        if (!fresh || fresh.deleted_at)
            throw new AppError('User not found', 404);
        await tx.user.update({
            where: {id: user.id },
            data: GdprDeletedUserData(generatedNumbers(), clock())
        });

        await tx.friendship.deleteMany({
            where: {
                OR: [
                    { user_id: user.id },
                    { friend_id: user.id }
                ]
            }
        });

        await tx.notification.deleteMany({ where: { user_id: user.id }});

        await tx.refreshToken.deleteMany({ where: { user_id: user.id } });

        await tx.event.updateMany({ 
            where: {
                creator_id: user.id,
                OR: [
                    { status: 'open' },
                    { status: 'locked' }
                ]
            },
            data: {
                status: 'cancelled'
            }
        });
    });
    clearTokenCookie(req, res);
    await deleteRefreshTokenRow(req.signedCookies.refreshToken, prisma);
    
    res.status(202).json({
        status: "success",
        message: "Account has been deleted successfully",
    });
});

const exportController = catchAsync(async function(req, res) {
    
    const data = await prisma.user.findUnique({ where: { id: req.user.id } ,
        include: { 
            events: true,
            applications: true,
            messages: true,
            ratings: true,
            friendships: { include: {friend: { select:
            { 
                id: true,
                username: true,
                display_name: true
            }}}},
            notifications: { include: {event: { select: { title: true } } } }
        }
    });
    if (!data)
        throw new AppError('user not found', 404);

    res.status(200).json({
        data: GdprExport(data)
    });

});

export {
    exportController,
    deleteController
};
