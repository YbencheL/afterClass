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
} from './../dto/gdprfunctionDto.js';
import {runTransaction, lockRow} from './../utils/transaction.js';
import clock from './../utils/clock.js';

const deleteController = catchAsync(async function(req, res) {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);

    await runTransaction(async (tx) => {
        await lockRow(tx, 'users', user.id)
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
                status: 'open'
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
