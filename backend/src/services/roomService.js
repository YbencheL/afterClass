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
            throw new AppError('Message must conatain 1 to 200 characters', 400, codes.VALIDATION_ERROR);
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