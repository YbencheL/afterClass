import { EventStatus, NotificationType } from '@prisma/client';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import clock from '../utils/clock.js';
import { lockRow, runTransaction } from '../utils/transaction.js';
import prisma from './../db.js';
import {PublicUser} from './../services/userService.js';
import codes from './../utils/errorCodes.js';
import { invited } from '../services/notifService.js';
import { isOnline } from '../realtime/connectionRegistry.js';
import { matchedData } from 'express-validator';
import { publishNotification } from '../realtime/publisher.js';

const addFriendController = catchAsync(async function(req, res) {
    if (req.user.id === req.params.userId)
        throw new AppError('cant be a friend with your self', 400);
    const friend = await prisma.user.findUnique({
        where: {
            id: req.params.userId
        }
    })
    if (!friend || friend.deleted_at)
        throw new AppError('user not found', 404);

    try {
        await prisma.friendship.create({
            data: {
                user_id: req.user.id,
                friend_id: friend.id,
                created_at: clock()
            }
        })
    } catch (error) {
        if (error.code !== 'P2002')
            throw error;
    }
    res.status(200).json({
        status: "success",
        message: "friendship created"
    });
});

const DeleteFirendController = catchAsync(async function(req, res) {
    if (req.user.id === req.params.userId)
        throw new AppError('cant be a friend with your self', 400);

    try {
        await prisma.friendship.delete({
            where: {
                user_id_friend_id: {
                    user_id: req.user.id,
                    friend_id: req.params.userId
                }
            }
        });
    } catch (error) {
        if (error.code !== 'P2025')
            throw error;
    }

    res.status(202).json({
        status: "success",
        message: "removed friend form friends list"
    })
});

const friendsController = catchAsync(async function(req, res) {
    const { eventId } = matchedData(req, { locations: ['query'] });
    if (!req.user || req.user.deleted_at)
        throw new AppError('user not found', 404);

    if (eventId) {
        const event = await prisma.event.findUnique({
            where: { id: eventId }
        });
        if (!event)
            throw new AppError('event not found', 404);
    }
    
    const friends = await prisma.friendship.findMany({
        where: { user_id: req.user.id },
        include: {
            friend: {
                include: eventId ? {
                    notifications: {
                        where: { type: 'invited', event_id: eventId },
                        select: { id: true },
                        take: 1,
                    },
                }
                : undefined,
            },
        },
    });

    const myFriends = friends.map(({ friend }) => ({
        ...PublicUser(friend),
        already_invited: eventId ? friend.notifications.length > 0 : false,
        is_online: isOnline(friend.id)
    }));

    res.status(200).json({
        status: 'success',
        data: myFriends
    });
});

const friendsInviteController = catchAsync(async function(req, res) {
    const { eventId } = matchedData(req, { locations: ['body'] });
    const friendId = req.params.userId;
    const userId = req.user.id;

    const notifVal = await runTransaction(async (tx) => {
        await lockRow(tx, 'users', friendId);

        const friendship = await tx.friendship.findUnique({
            where: {
                user_id_friend_id: {
                    user_id: userId,
                    friend_id: friendId
                }
            },
            include: {
                friend: { select: { deleted_at: true } }
            }
        })
        if (!friendship)
            throw new AppError('user isnt your friend', 403)
        if (friendship.friend.deleted_at)
            throw new AppError('user not found', 404);
        const event = await tx.event.findUnique({
            where: { id: eventId }
        });
        if (!event)
            throw new AppError('event not found', 404);
        if (event.status !== EventStatus.open || event.starts_at <= clock())
            throw new AppError('event is not open', 409, codes.EVENT_NOT_OPEN);
        const notif = await tx.notification.findFirst({
            where: {
                user_id: friendId,
                event_id: eventId,
                type: NotificationType.invited
            }
        })
        if (notif)
            return null;

        return invited(tx, eventId, friendId);
    });
    if (notifVal)
    {
        publishNotification(friendId, notifVal);
        res.status(200).json({
            status: 'success',
            message: 'invite sent'
        });
    }else
    {
        res.status(409).json({
            status: 'success',
            message: 'invite already sent'
        });
    }
});

export {
    addFriendController,
    DeleteFirendController,
    friendsController,
    friendsInviteController
}