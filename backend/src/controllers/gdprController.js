import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import prisma from '../db.js';
import {
    GdprExport,
} from '../dto/gdprfunctionsDto.js';
import { matchedData } from 'express-validator';
import { passwordFailLimit, twoFaFailLimit } from '../utils/failLimit.js';
import { passwordRateLimiter, twoFaRateLimiter } from '../services/userService.js';
import bcrypt from 'bcrypt';
import { verifyCode } from '../services/twoFactorService.js';
import { deleteUser } from '../services/userService.js';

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
    
    await deleteUser(user.id, avatarUrl, req, res);
    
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
