import QRCode from 'qrcode';
import prisma from '../db.js';
import clock from '../utils/clock.js';
import AppError from '../utils/AppError.js';
import codes from '../utils/errorCodes.js';
import { runTransaction, lockRow } from '../utils/transaction.js';
import { PublicUser } from './userService.js';
import { mapListEvent } from './eventMapper.js';
import { getRoomMemberIds } from './roomService.js';
import { isOnline } from '../realtime/connectionRegistry.js';

function getFrontendBaseUrl() {
    const raw = (process.env.FRONTEND_URL || 'https://localhost:8443').trim().replace(/\/+$/, '');
    return raw;
}

// ---------------------------------------------------------------------------
// 1. Waitlist for full (locked) events
// ---------------------------------------------------------------------------

export async function getWaitlistMeta(eventId, userId) {
    const entries = await prisma.waitlistEntry.findMany({
        where: { event_id: eventId },
        orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
        select: { user_id: true },
    });
    const idx = userId ? entries.findIndex((entry) => entry.user_id === userId) : -1;
    return {
        waitlist_count: entries.length,
        my_waitlist_position: idx >= 0 ? idx + 1 : null,
    };
}

export async function joinWaitlist(eventId, userId) {
    return runTransaction(async (tx) => {
        await lockRow(tx, 'events', eventId);

        const event = await tx.event.findUnique({
            where: { id: eventId },
            select: { id: true, creator_id: true, status: true, starts_at: true },
        });
        if (!event) throw new AppError('Event not found', 404, codes.NOT_FOUND);
        if (event.creator_id === userId) {
            throw new AppError('Creators cannot join the waitlist of their own event', 409, codes.CONFLICT);
        }
        if (event.status !== 'locked' || event.starts_at <= clock()) {
            throw new AppError('Waitlist is only available for full upcoming events', 409, codes.EVENT_NOT_OPEN);
        }

        const existingApp = await tx.application.findUnique({
            where: { event_id_applicant_id: { event_id: eventId, applicant_id: userId } },
            select: { status: true },
        });
        if (existingApp?.status === 'accepted') {
            throw new AppError('You are already accepted to this event', 409, codes.ALREADY_APPLIED);
        }

        const existingEntry = await tx.waitlistEntry.findUnique({
            where: { event_id_user_id: { event_id: eventId, user_id: userId } },
        });
        if (!existingEntry) {
            await tx.waitlistEntry.create({
                data: { event_id: eventId, user_id: userId },
            });
        }

        const entries = await tx.waitlistEntry.findMany({
            where: { event_id: eventId },
            orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
            select: { user_id: true },
        });
        const position = entries.findIndex((entry) => entry.user_id === userId) + 1;
        return {
            waitlist_count: entries.length,
            my_waitlist_position: position,
        };
    });
}

export async function leaveWaitlist(eventId, userId) {
    await prisma.waitlistEntry.deleteMany({
        where: { event_id: eventId, user_id: userId },
    });
    return getWaitlistMeta(eventId, userId);
}

export async function listEventWaitlist(eventId, creatorId) {
    const event = await prisma.event.findUnique({
        where: { id: eventId },
        select: { creator_id: true },
    });
    if (!event) throw new AppError('Event not found', 404, codes.NOT_FOUND);
    if (event.creator_id !== creatorId) {
        throw new AppError('Only the event creator can view the waitlist', 403, codes.NOT_CREATOR);
    }

    const entries = await prisma.waitlistEntry.findMany({
        where: { event_id: eventId },
        orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
        include: {
            user: {
                select: {
                    id: true,
                    username: true,
                    display_name: true,
                    avatar_url: true,
                    bio: true,
                    created_at: true,
                },
            },
        },
    });

    return entries.map((entry, index) => ({
        id: entry.id,
        position: index + 1,
        created_at: entry.created_at,
        user: PublicUser(entry.user),
    }));
}

// ---------------------------------------------------------------------------
// 2. Saved / bookmarked events
// ---------------------------------------------------------------------------

export async function toggleSavedEvent(eventId, userId) {
    const event = await prisma.event.findUnique({
        where: { id: eventId },
        select: { id: true },
    });
    if (!event) throw new AppError('Event not found', 404, codes.NOT_FOUND);

    const existing = await prisma.savedEvent.findUnique({
        where: { event_id_user_id: { event_id: eventId, user_id: userId } },
    });

    if (existing) {
        await prisma.savedEvent.delete({
            where: { event_id_user_id: { event_id: eventId, user_id: userId } },
        });
        return { is_saved: false };
    }

    await prisma.savedEvent.create({
        data: { event_id: eventId, user_id: userId },
    });
    return { is_saved: true };
}

export async function listSavedEvents(userId) {
    const saved = await prisma.savedEvent.findMany({
        where: { user_id: userId },
        orderBy: { created_at: 'desc' },
        include: {
            event: {
                include: {
                    creator: {
                        select: {
                            id: true,
                            username: true,
                            display_name: true,
                            avatar_url: true,
                            bio: true,
                            created_at: true,
                        },
                    },
                    images: {
                        orderBy: [{ position: 'asc' }, { created_at: 'asc' }],
                        select: { id: true, image_url: true, position: true },
                    },
                    applications: {
                        where: { status: 'accepted' },
                        take: 2,
                        orderBy: { created_at: 'asc' },
                        select: {
                            applicant: {
                                select: {
                                    id: true,
                                    username: true,
                                    display_name: true,
                                    avatar_url: true,
                                },
                            },
                        },
                    },
                    _count: {
                        select: { applications: { where: { status: 'accepted' } } },
                    },
                    ratings: { select: { score: true } },
                },
            },
        },
    });

    return saved.map((row) => ({
        ...mapListEvent(row.event),
        is_saved: true,
        saved_at: row.created_at,
    }));
}

// ---------------------------------------------------------------------------
// 3. Shareable event link QR code
// ---------------------------------------------------------------------------

export async function getEventShareQr(eventId) {
    const event = await prisma.event.findUnique({
        where: { id: eventId },
        select: { id: true, title: true },
    });
    if (!event) throw new AppError('Event not found', 404, codes.NOT_FOUND);

    const url = `${getFrontendBaseUrl()}/events/${event.id}`;
    const qrDataUrl = await QRCode.toDataURL(url, {
        width: 260,
        margin: 2,
        color: { dark: '#371e6b', light: '#ffffff' },
    });

    return { url, qr_code: qrDataUrl };
}

// ---------------------------------------------------------------------------
// 5. Direct messages (1-on-1 friend chat)
// ---------------------------------------------------------------------------

function sortPair(idA, idB) {
    return idA < idB ? [idA, idB] : [idB, idA];
}

async function ensureFriendship(userId, friendId) {
    const friendship = await prisma.friendship.findFirst({
        where: {
            OR: [
                { user_id: userId, friend_id: friendId },
                { user_id: friendId, friend_id: userId },
            ],
        },
        select: { user_id: true },
    });
    if (!friendship) {
        throw new AppError('You can only message friends', 403, codes.FORBIDDEN);
    }
}

export async function listConversations(userId) {
    const conversations = await prisma.directConversation.findMany({
        where: {
            OR: [{ user_a_id: userId }, { user_b_id: userId }],
        },
        orderBy: { updated_at: 'desc' },
        include: {
            user_a: {
                select: { id: true, username: true, display_name: true, avatar_url: true, bio: true, created_at: true },
            },
            user_b: {
                select: { id: true, username: true, display_name: true, avatar_url: true, bio: true, created_at: true },
            },
            messages: {
                take: 1,
                orderBy: { id: 'desc' },
                select: { id: true, sender_id: true, content: true, created_at: true },
            },
        },
    });

    return conversations.map((conv) => {
        const peer = conv.user_a_id === userId ? conv.user_b : conv.user_a;
        return {
            id: conv.id,
            updated_at: conv.updated_at,
            peer: {
                ...PublicUser(peer),
                is_online: isOnline(peer.id),
            },
            last_message: conv.messages[0] ?? null,
        };
    });
}

export async function getOrCreateConversation(userId, friendId) {
    if (userId === friendId) {
        throw new AppError('Cannot message yourself', 400, codes.VALIDATION_ERROR);
    }
    const target = await prisma.user.findUnique({
        where: { id: friendId },
        select: { id: true, deleted_at: true, username: true, display_name: true, avatar_url: true, bio: true, created_at: true },
    });
    if (!target || target.deleted_at) {
        throw new AppError('User not found', 404, codes.NOT_FOUND);
    }
    await ensureFriendship(userId, friendId);

    const [user_a_id, user_b_id] = sortPair(userId, friendId);
    const conv = await prisma.directConversation.upsert({
        where: { user_a_id_user_b_id: { user_a_id, user_b_id } },
        update: {},
        create: { user_a_id, user_b_id },
    });

    return {
        id: conv.id,
        updated_at: conv.updated_at,
        peer: {
            ...PublicUser(target),
            is_online: isOnline(target.id),
        },
    };
}

export async function listDirectMessages(conversationId, userId) {
    const conv = await prisma.directConversation.findUnique({
        where: { id: conversationId },
        select: { id: true, user_a_id: true, user_b_id: true },
    });
    if (!conv) throw new AppError('Conversation not found', 404, codes.NOT_FOUND);
    if (conv.user_a_id !== userId && conv.user_b_id !== userId) {
        throw new AppError('Access denied', 403, codes.FORBIDDEN);
    }

    const messages = await prisma.directMessage.findMany({
        where: { conversation_id: conversationId },
        orderBy: { id: 'asc' },
        take: 100,
        include: {
            sender: {
                select: { id: true, username: true, display_name: true, avatar_url: true },
            },
        },
    });

    if (messages.length > 0) {
        const lastId = messages[messages.length - 1].id;
        await prisma.directConversation.update({
            where: { id: conversationId },
            data:
                conv.user_a_id === userId
                    ? { user_a_last_read_id: lastId }
                    : { user_b_last_read_id: lastId },
        });
    }

    return messages;
}

export async function markDirectConversationRead(conversationId, userId) {
    const conv = await prisma.directConversation.findUnique({
        where: { id: conversationId },
        select: { id: true, user_a_id: true, user_b_id: true },
    });
    if (!conv) throw new AppError('Conversation not found', 404, codes.NOT_FOUND);
    if (conv.user_a_id !== userId && conv.user_b_id !== userId) {
        throw new AppError('Access denied', 403, codes.FORBIDDEN);
    }

    const latest = await prisma.directMessage.findFirst({
        where: { conversation_id: conversationId },
        orderBy: { id: 'desc' },
        select: { id: true },
    });
    if (latest) {
        await prisma.directConversation.update({
            where: { id: conversationId },
            data:
                conv.user_a_id === userId
                    ? { user_a_last_read_id: latest.id }
                    : { user_b_last_read_id: latest.id },
        });
    }

    return getDmUnreadCount(userId);
}

export async function getDmUnreadCount(userId) {
    const conversations = await prisma.directConversation.findMany({
        where: {
            OR: [{ user_a_id: userId }, { user_b_id: userId }],
        },
        select: {
            id: true,
            user_a_id: true,
            user_a_last_read_id: true,
            user_b_last_read_id: true,
        },
    });

    if (conversations.length === 0) return { unread_count: 0 };

    const counts = await Promise.all(
        conversations.map((conv) => {
            const lastReadId =
                conv.user_a_id === userId ? conv.user_a_last_read_id : conv.user_b_last_read_id;
            return prisma.directMessage.count({
                where: {
                    conversation_id: conv.id,
                    sender_id: { not: userId },
                    ...(lastReadId !== null ? { id: { gt: lastReadId } } : {}),
                },
            });
        }),
    );

    const total = counts.reduce((sum, count) => sum + count, 0);
    return { unread_count: total };
}

export async function sendDirectMessage(conversationId, userId, content) {
    const trimmed = content.trim();
    const conv = await prisma.directConversation.findUnique({
        where: { id: conversationId },
        select: { id: true, user_a_id: true, user_b_id: true },
    });
    if (!conv) throw new AppError('Conversation not found', 404, codes.NOT_FOUND);
    if (conv.user_a_id !== userId && conv.user_b_id !== userId) {
        throw new AppError('Access denied', 403, codes.FORBIDDEN);
    }

    const message = await runTransaction(async (tx) => {
        const created = await tx.directMessage.create({
            data: {
                conversation_id: conversationId,
                sender_id: userId,
                content: trimmed,
            },
            include: {
                sender: {
                    select: { id: true, username: true, display_name: true, avatar_url: true },
                },
            },
        });
        await tx.directConversation.update({
            where: { id: conversationId },
            data: {
                updated_at: created.created_at,
                ...(conv.user_a_id === userId
                    ? { user_a_last_read_id: created.id }
                    : { user_b_last_read_id: created.id }),
            },
        });
        return created;
    });

    return {
        message,
        recipientIds: [conv.user_a_id, conv.user_b_id],
    };
}

// ---------------------------------------------------------------------------
// 6. Group chat polls
// ---------------------------------------------------------------------------

function formatPoll(poll, viewerId) {
    const totalVotes = poll.votes.length;
    const myVote = viewerId ? poll.votes.find((v) => v.user_id === viewerId)?.option_id ?? null : null;
    const counts = new Map();
    for (const vote of poll.votes) {
        counts.set(vote.option_id, (counts.get(vote.option_id) ?? 0) + 1);
    }
    return {
        id: poll.id,
        room_id: poll.room_id,
        question: poll.question,
        created_at: poll.created_at,
        creator: poll.creator,
        total_votes: totalVotes,
        my_option_id: myVote,
        options: poll.options.map((option) => ({
            id: option.id,
            label: option.label,
            position: option.position,
            votes_count: counts.get(option.id) ?? 0,
        })),
    };
}

async function ensureRoomAccess(roomId, userId) {
    const memberIds = await getRoomMemberIds(roomId);
    if (!memberIds.includes(userId)) {
        throw new AppError('You do not have access to this room', 403, codes.FORBIDDEN);
    }
}

export async function listRoomPolls(roomId, userId) {
    await ensureRoomAccess(roomId, userId);

    const polls = await prisma.chatPoll.findMany({
        where: { room_id: roomId },
        orderBy: { created_at: 'desc' },
        include: {
            creator: { select: { id: true, username: true, display_name: true, avatar_url: true } },
            options: { orderBy: { position: 'asc' } },
            votes: { select: { option_id: true, user_id: true } },
        },
    });

    return polls.map((poll) => formatPoll(poll, userId));
}

export async function createRoomPoll(roomId, userId, question, options) {
    await ensureRoomAccess(roomId, userId);

    const cleanOptions = [...new Set(options.map((opt) => opt.trim()).filter(Boolean))];
    if (cleanOptions.length < 2 || cleanOptions.length > 5) {
        throw new AppError('Polls must have between 2 and 5 unique options', 400, codes.VALIDATION_ERROR);
    }

    const created = await prisma.chatPoll.create({
        data: {
            room_id: roomId,
            creator_id: userId,
            question: question.trim(),
            options: {
                create: cleanOptions.map((label, position) => ({ label, position })),
            },
        },
        include: {
            creator: { select: { id: true, username: true, display_name: true, avatar_url: true } },
            options: { orderBy: { position: 'asc' } },
            votes: { select: { option_id: true, user_id: true } },
        },
    });

    return {
        rawPoll: created,
        poll: formatPoll(created, userId),
        broadcastPoll: formatPoll(created, null),
    };
}

export async function votePoll(pollId, optionId, userId) {
    const existingPoll = await prisma.chatPoll.findUnique({
        where: { id: pollId },
        select: { id: true, room_id: true },
    });
    if (!existingPoll) throw new AppError('Poll not found', 404, codes.NOT_FOUND);
    await ensureRoomAccess(existingPoll.room_id, userId);

    const option = await prisma.chatPollOption.findFirst({
        where: { id: optionId, poll_id: pollId },
        select: { id: true },
    });
    if (!option) throw new AppError('Poll option not found', 404, codes.NOT_FOUND);

    await prisma.chatPollVote.upsert({
        where: { poll_id_user_id: { poll_id: pollId, user_id: userId } },
        update: { option_id: optionId },
        create: { poll_id: pollId, option_id: optionId, user_id: userId },
    });

    const refreshed = await prisma.chatPoll.findUnique({
        where: { id: pollId },
        include: {
            creator: { select: { id: true, username: true, display_name: true, avatar_url: true } },
            options: { orderBy: { position: 'asc' } },
            votes: { select: { option_id: true, user_id: true } },
        },
    });

    return {
        roomId: existingPoll.room_id,
        poll: formatPoll(refreshed, userId),
        broadcastPoll: formatPoll(refreshed, null),
    };
}

// ---------------------------------------------------------------------------
// 7. Organizer reputation stats & badges
// ---------------------------------------------------------------------------

export async function getUserReputation(userId) {
    const [hostedCount, attendedCount, ratingsAgg] = await Promise.all([
        prisma.event.count({
            where: { creator_id: userId, status: { not: 'cancelled' } },
        }),
        prisma.application.count({
            where: { applicant_id: userId, status: 'accepted' },
        }),
        prisma.rating.aggregate({
            where: { event: { creator_id: userId } },
            _avg: { score: true },
            _count: { score: true },
        }),
    ]);

    const ratingsCount = ratingsAgg._count.score ?? 0;
    const averageRating =
        ratingsCount > 0 && ratingsAgg._avg.score !== null
            ? Number(ratingsAgg._avg.score.toFixed(1))
            : null;

    const badges = [];
    if (averageRating !== null && averageRating >= 4.5 && ratingsCount >= 2) {
        badges.push('Top Host');
    }
    if (hostedCount >= 3) {
        badges.push('Active Organizer');
    } else if (hostedCount >= 1) {
        badges.push('Host');
    }
    if (attendedCount >= 5) {
        badges.push('Regular Attendee');
    } else if (attendedCount >= 1) {
        badges.push('Explorer');
    }
    if (badges.length === 0) {
        badges.push('Newcomer');
    }

    return {
        stats: {
            events_hosted: hostedCount,
            events_attended: attendedCount,
            average_rating: averageRating,
            ratings_count: ratingsCount,
        },
        badges,
    };
}

// ---------------------------------------------------------------------------
// 8. Moderation & reporting
// ---------------------------------------------------------------------------

export async function createReport(reporterId, { target_type, target_id, reason, details }) {
    const report = await prisma.report.create({
        data: {
            reporter_id: reporterId,
            target_type,
            target_id: target_id.trim(),
            reason: reason.trim(),
            details: details?.trim() || null,
        },
    });
    return report;
}

export async function listAdminReports(statusFilter) {
    const where = statusFilter && statusFilter !== 'all' ? { status: statusFilter } : {};
    return prisma.report.findMany({
        where,
        orderBy: [{ status: 'asc' }, { created_at: 'desc' }],
        include: {
            reporter: {
                select: { id: true, username: true, display_name: true, avatar_url: true },
            },
            reviewed_by: {
                select: { id: true, username: true, display_name: true },
            },
        },
    });
}

export async function resolveReport(reportId, adminId, status) {
    const existing = await prisma.report.findUnique({ where: { id: reportId } });
    if (!existing) throw new AppError('Report not found', 404, codes.NOT_FOUND);

    return prisma.report.update({
        where: { id: reportId },
        data: {
            status,
            reviewed_by_id: adminId,
            resolved_at: status === 'open' ? null : clock(),
        },
        include: {
            reporter: {
                select: { id: true, username: true, display_name: true, avatar_url: true },
            },
            reviewed_by: {
                select: { id: true, username: true, display_name: true },
            },
        },
    });
}
