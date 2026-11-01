import prisma from '../db.js';
import catchAsync from '../utils/catchAsync.js';
import codes from '../utils/errorCodes.js';
import AppError from './../utils/AppError.js';
import {GdprNotification} from './../dto/gdprfunctionDto.js'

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
    const { count } = await prisma.notification.updateMany({
        where: {
            id: req.params.id,
            user_id: req.user.id
        },
        data: { is_read: true }
    });

    if (count === 0)
        throw new AppError('Notification not found', 404, codes.NOT_FOUND);

    res.status(200).json({
        status: "success",
        message: "Notification has been read"
    })
});

const notifReadAllController = catchAsync(async (req, res) => {
    const { count } = await prisma.notification.updateMany({
        where: {
            user_id: req.user.id,
            is_read: false
        },
        data: { is_read: true }
    });

    if (count === 0)
        throw new AppError('No unread notifications found', 404, codes.NOT_FOUND);

    res.status(200).json({
    status: "success",
    message: "All notifications have been read"
    })
});

export {
    notificationsController,
    unreadNotifController,
    notifReadController,
    notifReadAllController
};