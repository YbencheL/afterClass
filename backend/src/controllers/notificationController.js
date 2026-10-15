const prisma = require('../db');
const catchAsync = require('../utils/catchAsync');
const codes = require('../utils/errorCodes');
const AppError = require('./../utils/AppError')
const {GdprNotification} = require('./../dto/gdprfunctionDto')

const notificationsController = catchAsync(async (req, res) => {
    const notifications = await prisma.notification.findMany({
        take: 50,
        orderBy: { created_at: 'desc' },
        where: { user_id: req.user.id },
        include: { event: { select: { title: true } } }
    })

    const notifs = notifications.map(notif => GdprNotification(notif));

    res.status(200).json({
        status: "success",
        data: {
            notifs
        }
    });
});

const unreadNotifController = catchAsync(async (req, res) => {
    const unreadCount = await prisma.notification.count({
        where: { 
            user_id: req.user.id,
            is_read: false
        }
    });

    res.status(200).json({
        status: "success",
        count: unreadCount > 99 ? "99+" : unreadCount.toString()
    })

});

const notifReadController = catchAsync(async (req, res) => {
    const notif = await prisma.notification.findUnique({
        where: { id: req.params.id },
    });

    if (notif.is_read)
    {
        res.status(200).json({
            status: "success",
            message: "Notification already read"
        });
    }else if (!notif)
        AppError("Notification not found", 401, codes.NOT_FOUND)
    else {
        await prisma.notification.update({
            where: { 
                id: req.params.id,
                user_id: req.user.id
             },
            data: { is_read: true }
        });

        res.status(200).json({
        status: "success",
        message: "Notification has been read"
    })
    }
});

const notifReadAllController = catchAsync(async (req, res) => {
    await prisma.notification.updateMany({
        where: { user_id: req.user.id },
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