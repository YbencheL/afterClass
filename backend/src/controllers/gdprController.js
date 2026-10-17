const AppError = require('../utils/AppError');
const { deleteRefreshTokenRow } = require('./../services/authService.js');
const jwtServices = require('../services/jwtService.js');
const catchAsync = require('../utils/catchAsync');
const { generatedNumbers } = require('../utils/generatedNameNum');
const prisma = require('../db');
const {
    GdprExport,
    GdprDeletedUserData
} = require('./../dto/gdprfunctionDto')
const {runTransaction, lockRow} = require('./../utils/transaction');
const clock = require('./../utils/clock')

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

    jwtServices.clearTokenCookie(req, res);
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
            friendships: true,
            notifications: { include: {event: { select: { title: true } } } }
        }
    });
    if (!data)
        throw new AppError('user not found', 404);

    res.status(200).json({
        data: GdprExport(data)
    });

});

module.exports = {
    exportController,
    deleteController
};
