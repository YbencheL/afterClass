import AppError from "../utils/AppError.js";
import codes from '../utils/errorCodes.js'
import { PublicUser } from "./userService.js";
import prisma from "../db.js";
import clock from "../utils/clock.js";
import { runTransaction, lockRow } from "../utils/transaction.js";


function roomAccessFilter(userId) {
    return {
        OR: [
            {
                creator_id: userId,
                creator: {
                    is: {deleted_at: null}
                }
            },
            {
                applications: {
                    some: {
                        applicant_id: userId,
                        status: 'accepted',
                        applicant: {
                            is: {deleted_at: null}
                        }
                    }
                }
            }
        ]
    };
}

export async function getAccess(roomId, userId, db = prisma) {
    const room = await db.room.findFirst({
        where: {
            id: roomId,
            event: {
                is: roomAccessFilter(userId)
            }
        },
        include: {
            event: true
        }
    });

    if (!room) {
        throw new AppError('You do not have access to this room', 403, codes.NOT_ROOM_MEMBER);
    }

    return room;
}

export async function getMessages(roomId, userId, beforeId = null, limit = 20) {
    await getAccess(roomId, userId);

    const where = {
        room_id: roomId
    };

    if (beforeId !== null) {
        where.id = {lt: beforeId};
    }

    const messages = await prisma.message.findMany({
        where: where,
        orderBy: {id: 'desc'},
        take: limit + 1,
        include: {
            sender: {
                // Retrieve only the public information of the message sender.
                select: {
                    id: true,
                    username: true,
                    display_name: true,
                    avatar_url: true,
                    bio: true,
                    created_at: true
                }
            }
        }
    });

    const hasMore = messages.length > limit;
    const items = messages.slice(0, limit);

    return {
        messages: items.map(message => ({
            id: message.id,
            room_id: message.room_id,
            type: message.type,
            content: message.content,
            created_at: message.created_at,
            sender: message.type === 'user' && message.sender ? PublicUser(message.sender) : null
        })),

        has_more: hasMore,
        next_before_id: hasMore ? items[items.length - 1].id : null
    };

}


export async function postMessage(roomId, userId, content) {
    // Validate here because websockets will reuse this service
    if (typeof content !== 'string' || content.trim().length < 1 ||
        content.trim().length > 2000) {
            throw new AppError('Message must contain 1 to 2000 characters', 400, codes.VALIDATION_ERROR);
    }

    //find the event associated with this room .
    const roomSnapshot = await getAccess(roomId, userId);

    return await runTransaction(async (tx) => {
        // lock the user first
        await lockRow(tx, 'users', userId);
        await lockRow(tx, 'events', roomSnapshot.event_id);

        //check access again after acquiring locks
        // the user may have been kicked while waiting
        const room = await getAccess(roomId, userId, tx);

        //Finished or cancelled events have read-only chat rooms
        if (room.event.status === 'cancelled'
            || room.event.status === 'passed' || room.event.ends_at <= clock()) {
                throw new AppError('This room is read-only', 409, codes.ROOM_READ_ONLY);
        }

        //save the new user message in PostgreSQL
        const message = await tx.message.create({
            data: {
                room_id: roomId,
                sender_id: userId,
                type: 'user',
                content: content.trim()
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        username: true,
                        display_name: true,
                        avatar_url: true,
                        bio: true,
                        created_at: true
                    }
                }
            }
        });

        // return only the fields we want to expose
        return {
            id: message.id,
            room_id: message.room_id,
            type: message.type,
            content: message.content,
            created_at: message.created_at,
            sender: PublicUser(message.sender)
        };
    });
}

export async function listRooms(userId) {
    //find rooms where the user is the creator or an accepted applicant
    const rooms = await prisma.room.findMany({
        where: {
            event: {
                is: roomAccessFilter(userId)
            }
        },
        select: {
            id: true,
            event_id: true,
            // information displayed beside each chat room.
            event: {
                select: {
                    id: true,
                    title: true,
                    status: true,
                    starts_at: true,
                    ends_at: true,
                    created_at: true,
                    cover_image_url: true
                }
            },

            //retrieve only the newest message for the preview
            messages: {
                orderBy: {id: 'desc'},
                take: 1,
                select: {
                    id: true,
                    type: true,
                    content: true,
                    sender_id: true,
                    created_at: true
                }
            },

            //retrieve this user's saved read position
            read_states: {
                where: {user_id: userId},
                select: {
                    last_read_message_id: true
                }
            }
        }
    });

    const now = clock();

    //build the response for every accessible room.
    const result = await Promise.all(rooms.map(async (room) => {
        const lastMessage = room.messages[0] ?? null;
        const lastReadId = room.read_states[0]?.last_read_message_id ?? null;

        //const only unread messages written by other users.
        //system messages and our own messages are execluded.
        const unreadWhere = {
            room_id: room.id,
            type: 'user',
            sender_id: {not: userId }
        };

        if (lastReadId !== null) {
            unreadWhere.id = {gt: lastReadId};
        }

        const unreadCount = await prisma.message.count({ where: unreadWhere});

        //calculate the current state without changing the database.
        const isPast = room.event.ends_at <= now;

        const readOnly = room.event.status === 'cancelled' || room.event.status === 'passed' || isPast;

        const state = room.event.status === 'cancelled' ? 'cancelled' : isPast ? 'passed' : room.event.status;
        return {
            id: room.id,
            event_id: room.event_id,
            event: {
                ...room.event,
                state
            },
            read_only: readOnly,
            unread_count: unreadCount,
            last_read_message_id: lastReadId,

            last_message: lastMessage
                ? {
                    id: lastMessage.id,
                    type: lastMessage.type,
                    content: lastMessage.content.slice(0, 120),
                    sender_id: lastMessage.sender_id,
                    created_at: lastMessage.created_at
                }
                : null
        };
    }));

    //show rooms with the newest activity first .
    return result.sort((a, b) => {
        const aTime = new Date(a.last_message?.created_at ?? a.event.created_at);

        const bTime = new Date(b.last_message?.created_at ?? b.event.created_at);

        return bTime - aTime;
    });
}

export async function markAsRead(roomId, userId, messageId) {
    // find the event associated with the room.
    const roomSnapshot = await getAccess(roomId, userId);

    return await runTransaction(async (tx) => {
        //prevent concurrent requests from changing the cursor incorrectly
        await lockRow(tx, 'users', userId);
        await lockRow(tx, 'events', roomSnapshot.event_id);

        //verify that user still has access after acquiring locks
        await getAccess(roomId, userId, tx);

        //verify that the message exists inside this room
        const message = await tx.message.findFirst({
            where: {
                id: messageId,
                room_id: roomId
            },
            select: {
                id: true
            }
        });

        if (!message) {
            throw new AppError('Message does not belong to this room', 400, codes.VALIDATION_ERROR);
        }

        // retrieve the user's current read position.
        const existing = await tx.roomReadState.findUnique({
            where: {
                room_id_user_id: {
                    room_id: roomId,
                    user_id: userId
                }
            }
        });

        //never allow the read cursor to move backward
        const lastReadId = Math.max(existing?.last_read_message_id ?? 0, messageId);

        //create the read state if missing , otherwise update it.
        await tx.roomReadState.upsert({
            where: {
                room_id_user_id: {
                    room_id: roomId,
                    user_id: userId
                }
            },
            create: {
                room_id: roomId,
                user_id: userId,
                last_read_message_id: lastReadId
            },
            update: {
                last_read_message_id: lastReadId
            }
        });

        //count unread messages from other users
        const unreadCount = await tx.message.count({
            where: {
                room_id: roomId,
                type: 'user',
                sender_id: {not: userId},
                id: { gt: lastReadId}
            }
        });

        return {
            room_id: roomId,
            last_read_message_id: lastReadId,
            unread_count: unreadCount
        };
    });
}

export async function getRoomMemberIds(roomId) {
    //find the room and the event associated with it
    const room = await prisma.room.findUnique({
        where: {id: roomId},
        select: {
            event: {
                select: {
                    //get the event creator
                    creator: {
                        select: {
                            id: true,
                            deleted_at: true
                        }
                    },
                    //get only accepted, non-deleted applicant
                    applications: {
                        where: {
                            status: 'accepted',
                            applicant: {
                                is: {deleted_at: null}
                            }
                        },
                        select: {
                            applicant_id: true
                        }
                    }
                }
            }
        }
    });

    if(!room) {
        return [];
    }

    //use a set to avoid sending twice to the same user
    const memberIds = new Set();

    // Add the event creator if the account is active.
    if (room.event.creator && !room.event.creator.deleted_at) {
        memberIds.add(room.event.creator.id);
    }

    //Add all accepted applicants
    for (const application of room.event.applications) {
        memberIds.add(application.applicant_id);
    }

    return [...memberIds];
}

export async function getUnreadCount(roomId, userId) {
    // find the last message that user marked as read
    const readState = await prisma.roomReadState.findUnique({
        where: {
            room_id_user_id: {
                room_id: roomId,
                user_id: userId
            }
        },
        select: {
            last_read_message_id: true
        }
    });

    //count only messages from other users
    const where = {
        room_id: roomId,
        type: 'user',
        sender_id: {not: userId}
    };

    const lastReadId = readState?.last_read_message_id;

    if (lastReadId != null) {
        where.id = {gt: lastReadId};
    }

    return await prisma.message.count({where});
}