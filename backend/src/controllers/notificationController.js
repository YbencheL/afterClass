const prisma = require('../db');
const catchAsync = require('../utils/catchAsync');
const codes = require('../utils/errorCodes');

const notificationsController = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);

    const notifications = await prisma.notification.findMany({
        take: 50,
        orderBy: { created_at: 'desc' },
        where: { user_id: user.id }
    })

    res.status(200).json({
        status: "success",
        data: {
            notifications
        }
    });
});

const unreadNotifController = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);
    const unreadCount = await prisma.notification.count({
        where: { 
            user_id: user.id,
            is_read: false
        }
    });

    res.status(200).json({
        status: "success",
        count: unreadCount > 99 ? "99+" : unreadCount.toString()
    })

});

const notifReadController = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);

    const notif = await prisma.notification.findUnique({
        where: { id: req.params.id },
    });

    if (notif.is_read)
    {
        res.status(200).json({
            status: "success",
            message: "Notification already read"
        })
    }else {
        await prisma.notification.update({
            where: { user_id: user.id },
            data: { is_read: true }
        });

        res.status(200).json({
        status: "success",
        message: "Notification has been read"
    })
    }

});

const notifReadAllController = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);

    await prisma.notification.updateMany({
        where: { user_id: user.id },
        data: { is_read: true }
    });

    res.status(200).json({
    status: "success",
    message: "All notifications have been read"
    })

});

module.exports = {
    notificationsController,
    unreadNotifController,
    notifReadController,
    notifReadAllController
};