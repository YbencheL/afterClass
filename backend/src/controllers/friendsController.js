import { EventStatus, FriendshipStatus, NotificationType } from '@prisma/client';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import clock from '../utils/clock.js';
import { lockRow, runTransaction } from '../utils/transaction.js';
import prisma from './../db.js';
import { PublicUser } from './../services/userService.js';
import codes from './../utils/errorCodes.js';
import { invited } from '../services/notifService.js';
import { isOnline } from '../realtime/connectionRegistry.js';
import { matchedData } from 'express-validator';
import { publishFriendEvent, publishNotification } from '../realtime/publisher.js';

export async function getFriendshipStatusMap(viewerId, targetIds) {
    const map = new Map();
    if (!viewerId || targetIds.length === 0) return map;

    const rows = await prisma.friendship.findMany({
        where: {
            OR: [
                { user_id: viewerId, friend_id: { in: targetIds } },
                { friend_id: viewerId, user_id: { in: targetIds } },
            ],
        },
        select: { user_id: true, friend_id: true, status: true },
    });

    for (const row of rows) {
        const otherId = row.user_id === viewerId ? row.friend_id : row.user_id;
        if (row.status === FriendshipStatus.accepted) {
            map.set(otherId, 'friends');
        } else if (row.user_id === viewerId) {
            if (map.get(otherId) !== 'friends') map.set(otherId, 'pending_sent');
        } else {
            if (map.get(otherId) !== 'friends') map.set(otherId, 'pending_received');
        }
    }

    return map;
}

async function promotePendingDmConversation(tx, userIdA, userIdB) {
    const [user_a_id, user_b_id] = userIdA < userIdB ? [userIdA, userIdB] : [userIdB, userIdA];
    await tx.directConversation.updateMany({
        where: { user_a_id, user_b_id, is_request: true },
        data: { is_request: false, request_initiator_id: null },
    });
}

const addFriendController = catchAsync(async function (req, res) {
    const targetId = req.params.userId;
    const userId = req.user.id;

    if (userId === targetId) {
        throw new AppError('cant be a friend with your self', 400);
    }

    const result = await runTransaction(async (tx) => {
        const friend = await tx.user.findUnique({
            where: { id: targetId },
            select: { id: true, deleted_at: true },
        });
        if (!friend || friend.deleted_at) {
            throw new AppError('user not found', 404);
        }

        const existingRows = await tx.friendship.findMany({
            where: {
                OR: [
                    { user_id: userId, friend_id: targetId },
                    { user_id: targetId, friend_id: userId },
                ],
            },
        });

        const isAlreadyFriends = existingRows.some((r) => r.status === FriendshipStatus.accepted);
        if (isAlreadyFriends) {
            return { outcome: 'already_friends', status: 'friends' };
        }

        const incomingRequest = existingRows.find(
            (r) => r.user_id === targetId && r.friend_id === userId && r.status === FriendshipStatus.pending,
        );
        if (incomingRequest) {
            const now = clock();
            await tx.friendship.update({
                where: { user_id_friend_id: { user_id: targetId, friend_id: userId } },
                data: { status: FriendshipStatus.accepted },
            });
            await tx.friendship.upsert({
                where: { user_id_friend_id: { user_id: userId, friend_id: targetId } },
                update: { status: FriendshipStatus.accepted },
                create: {
                    user_id: userId,
                    friend_id: targetId,
                    status: FriendshipStatus.accepted,
                    created_at: now,
                },
            });
            await promotePendingDmConversation(tx, userId, targetId);
            return { outcome: 'accepted', status: 'friends' };
        }

        const outgoingRequest = existingRows.find(
            (r) => r.user_id === userId && r.friend_id === targetId && r.status === FriendshipStatus.pending,
        );
        if (outgoingRequest) {
            return { outcome: 'already_requested', status: 'pending_sent' };
        }

        await tx.friendship.create({
            data: {
                user_id: userId,
                friend_id: targetId,
                status: FriendshipStatus.pending,
                created_at: clock(),
            },
        });

        return { outcome: 'sent', status: 'pending_sent' };
    });

    if (result.outcome === 'sent') {
        publishFriendEvent([targetId], 'friend.request', {
            from_user_id: userId,
            to_user_id: targetId,
            from_user: PublicUser(req.user),
        });
        res.status(201).json({
            status: 'success',
            friendship_status: 'pending_sent',
            message: 'friend request sent',
        });
        return;
    }

    if (result.outcome === 'accepted') {
        publishFriendEvent([userId, targetId], 'friend.updated', {
            user_id: userId,
            other_user_id: targetId,
            friendship_status: 'friends',
        });
        res.status(200).json({
            status: 'success',
            friendship_status: 'friends',
            message: 'friend request accepted',
        });
        return;
    }

    res.status(200).json({
        status: 'success',
        friendship_status: result.status,
        message:
            result.outcome === 'already_friends'
                ? 'already friends'
                : 'friend request already sent',
    });
});

const acceptFriendRequestController = catchAsync(async function (req, res) {
    const requesterId = req.params.userId;
    const userId = req.user.id;

    if (userId === requesterId) {
        throw new AppError('cant accept yourself', 400);
    }

    await runTransaction(async (tx) => {
        const pending = await tx.friendship.findUnique({
            where: {
                user_id_friend_id: {
                    user_id: requesterId,
                    friend_id: userId,
                },
            },
            include: {
                user: { select: { deleted_at: true } },
            },
        });

        if (!pending || pending.user.deleted_at) {
            throw new AppError('friend request not found', 404);
        }

        const now = clock();
        await tx.friendship.update({
            where: {
                user_id_friend_id: {
                    user_id: requesterId,
                    friend_id: userId,
                },
            },
            data: { status: FriendshipStatus.accepted },
        });

        await tx.friendship.upsert({
            where: {
                user_id_friend_id: {
                    user_id: userId,
                    friend_id: requesterId,
                },
            },
            update: { status: FriendshipStatus.accepted },
            create: {
                user_id: userId,
                friend_id: requesterId,
                status: FriendshipStatus.accepted,
                created_at: now,
            },
        });

        await promotePendingDmConversation(tx, userId, requesterId);
    });

    publishFriendEvent([userId, requesterId], 'friend.updated', {
        user_id: userId,
        other_user_id: requesterId,
        friendship_status: 'friends',
    });

    res.status(200).json({
        status: 'success',
        friendship_status: 'friends',
        message: 'friend request accepted',
    });
});

const declineFriendRequestController = catchAsync(async function (req, res) {
    const otherUserId = req.params.userId;
    const userId = req.user.id;

    if (userId === otherUserId) {
        throw new AppError('invalid user', 400);
    }

    await prisma.friendship.deleteMany({
        where: {
            status: FriendshipStatus.pending,
            OR: [
                { user_id: otherUserId, friend_id: userId },
                { user_id: userId, friend_id: otherUserId },
            ],
        },
    });

    publishFriendEvent([userId, otherUserId], 'friend.updated', {
        user_id: userId,
        other_user_id: otherUserId,
        friendship_status: 'none',
    });

    res.status(200).json({
        status: 'success',
        friendship_status: 'none',
        message: 'friend request removed',
    });
});

const DeleteFirendController = catchAsync(async function (req, res) {
    const otherUserId = req.params.userId;
    const userId = req.user.id;

    if (userId === otherUserId) {
        throw new AppError('cant be a friend with your self', 400);
    }

    await prisma.friendship.deleteMany({
        where: {
            OR: [
                { user_id: userId, friend_id: otherUserId },
                { user_id: otherUserId, friend_id: userId },
            ],
        },
    });

    publishFriendEvent([userId, otherUserId], 'friend.updated', {
        user_id: userId,
        other_user_id: otherUserId,
        friendship_status: 'none',
    });

    res.status(202).json({
        status: 'success',
        friendship_status: 'none',
        message: 'removed friend form friends list',
    });
});

const friendsController = catchAsync(async function (req, res) {
    const { eventId } = matchedData(req, { locations: ['query'] });
    if (!req.user || req.user.deleted_at) {
        throw new AppError('user not found', 404);
    }

    if (eventId) {
        const event = await prisma.event.findUnique({
            where: { id: eventId },
        });
        if (!event) {
            throw new AppError('event not found', 404);
        }
    }

    const friends = await prisma.friendship.findMany({
        where: {
            user_id: req.user.id,
            status: FriendshipStatus.accepted,
            friend: { deleted_at: null },
        },
        include: {
            friend: {
                include: eventId
                    ? {
                        notifications: {
                            where: { type: 'invited', event_id: eventId },
                            select: { id: true },
                            take: 1,
                        },
                    }
                    : undefined,
            },
        },
        orderBy: { created_at: 'desc' },
    });

    const myFriends = friends.map(({ friend }) => ({
        ...PublicUser(friend),
        already_invited: eventId ? friend.notifications.length > 0 : false,
        is_online: isOnline(friend.id),
    }));

    res.status(200).json({
        status: 'success',
        data: myFriends,
    });
});

const friendRequestsController = catchAsync(async function (req, res) {
    const userId = req.user.id;

    const [incomingRows, outgoingRows] = await Promise.all([
        prisma.friendship.findMany({
            where: {
                friend_id: userId,
                status: FriendshipStatus.pending,
                user: { deleted_at: null },
            },
            include: { user: true },
            orderBy: { created_at: 'desc' },
        }),
        prisma.friendship.findMany({
            where: {
                user_id: userId,
                status: FriendshipStatus.pending,
                friend: { deleted_at: null },
            },
            include: { friend: true },
            orderBy: { created_at: 'desc' },
        }),
    ]);

    res.status(200).json({
        status: 'success',
        data: {
            incoming: incomingRows.map((row) => ({
                ...PublicUser(row.user),
                requested_at: row.created_at,
                is_online: isOnline(row.user.id),
            })),
            outgoing: outgoingRows.map((row) => ({
                ...PublicUser(row.friend),
                requested_at: row.created_at,
                is_online: isOnline(row.friend.id),
            })),
        },
    });
});

const friendshipStatusController = catchAsync(async function (req, res) {
    const targetId = req.params.userId;
    const userId = req.user.id;

    if (targetId === userId) {
        res.status(200).json({ status: 'success', friendship_status: 'self' });
        return;
    }

    const statusMap = await getFriendshipStatusMap(userId, [targetId]);
    res.status(200).json({
        status: 'success',
        friendship_status: statusMap.get(targetId) ?? 'none',
    });
});

const friendsInviteController = catchAsync(async function (req, res) {
    const { eventId } = matchedData(req, { locations: ['body'] });
    const friendId = req.params.userId;
    const userId = req.user.id;

    const notifVal = await runTransaction(async (tx) => {
        await lockRow(tx, 'users', friendId);

        const friendship = await tx.friendship.findUnique({
            where: {
                user_id_friend_id: {
                    user_id: userId,
                    friend_id: friendId,
                },
            },
            include: {
                friend: { select: { deleted_at: true } },
            },
        });
        if (!friendship || friendship.status !== FriendshipStatus.accepted) {
            throw new AppError('user isnt your friend', 403);
        }
        if (friendship.friend.deleted_at) {
            throw new AppError('user not found', 404);
        }
        const event = await tx.event.findUnique({
            where: { id: eventId },
        });
        if (!event) {
            throw new AppError('event not found', 404);
        }
        if (event.status !== EventStatus.open || event.starts_at <= clock()) {
            throw new AppError('event is not open', 409, codes.EVENT_NOT_OPEN);
        }
        const notif = await tx.notification.findFirst({
            where: {
                user_id: friendId,
                event_id: eventId,
                type: NotificationType.invited,
            },
        });
        if (notif) {
            return null;
        }

        return invited(tx, eventId, friendId);
    });

    if (notifVal) {
        publishNotification(friendId, notifVal);
        res.status(200).json({
            status: 'success',
            message: 'invite sent',
        });
    } else {
        res.status(409).json({
            status: 'success',
            message: 'invite already sent',
        });
    }
});

export {
    addFriendController,
    acceptFriendRequestController,
    declineFriendRequestController,
    DeleteFirendController,
    friendsController,
    friendRequestsController,
    friendshipStatusController,
    friendsInviteController,
};
