import prisma from '../db.js';
import { runTransaction, lockRow } from '../utils/transaction.js';
import clock from '../utils/clock.js';
import AppError from '../utils/AppError.js';
import codes from '../utils/errorCodes.js';
import { mapCreatedEvent , mapListEvent, mapEventDetail } from './eventMapper.js';
import { cancelled as notifyCancelled, edited as notifyEdited } from './notifService.js';


export async function createEvent(userId, data) {
    const startAt = new Date(data.starts_at);
    const endAt = new Date(data.ends_at);

    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime())
        || endAt <= startAt)
    {
        throw new AppError('Invalid event dates', 400, codes.VALIDATION_ERROR);
    }

    const event = await runTransaction(async (tx) => {
        // Lock the creator to prevent simultaneous creations.
        await lockRow(tx, 'users', userId);

        const now = clock();

        if (startAt <= now) {
            throw new AppError('Event must start in the future', 400, codes.VALIDATION_ERROR);
        }

        // A user can have only one active created event.
        const activeEvent = await tx.event.findFirst({
            where: {
                creator_id: userId,
                status: {in: ['open', 'locked']},
                ends_at: {gt: now}
            },
            select: {id: true}
        });

        if (activeEvent){
            throw new AppError('You already have an active event', 409, codes.ACTIVE_EVENT_EXISTS);
        }

        // Check overlap with the creator's active applications .
        const overlappingApplication = await tx.application.findFirst({
            where:{
                applicant_id: userId,
                status: {in: ['pending', 'accepted']},
                event:{
                    is: {
                        status: {in: ['open', 'locked']},
                        starts_at: {lt: endAt},
                        ends_at: {gt: startAt}
                    }
                }
            },
            select: {id: true}
        });

        if (overlappingApplication) {
            throw new AppError('Event overlaps an existing application', 409, codes.OVERLAP_EXISTS);
        }

        // Create the event and its room in the same transaction.
        return tx.event.create({
            data:{
                creator_id: userId,
                title: data.title,
                category: data.category,
                place: data.place,
                needed_people: Number(data.needed_people),
                description: data.description ?? '',
                starts_at: startAt,
                ends_at: endAt,
                room: {
                    create: {}
                }
            },
            include: {
                creator: {
                    select: {
                        id: true,
                        username: true,
                        display_name: true,
                        avatar_url: true,
                        bio: true,
                        created_at: true
                    }
                },
                room: {
                    select: {id: true}
                }
            }
        });
    });

    return mapCreatedEvent(event);
}

export async function updateEvent(eventId, userId, data) {
    const startAt = new Date(data.starts_at);
    const endAt = new Date(data.ends_at);

    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || endAt <= startAt) {
        throw new AppError('Invalid event dates', 400, codes.VALIDATION_ERROR);
    }

    const result = await runTransaction(async (tx) => {
        await lockRow(tx, 'events', eventId);

        const existing = await tx.event.findUnique({
            where: { id: eventId },
            include: {
                applications: {
                    where: { status: { in: ['pending', 'accepted'] } },
                    select: { applicant_id: true, status: true },
                },
                room: { select: { id: true } },
            },
        });

        if (!existing) {
            throw new AppError('Event not found', 404, codes.NOT_FOUND);
        }

        if (existing.creator_id !== userId) {
            throw new AppError('Only the creator can edit this event', 403, codes.NOT_CREATOR);
        }

        const now = clock();
        if (existing.status !== 'open' || existing.starts_at <= now || existing.ends_at <= now) {
            throw new AppError('Only open upcoming events can be edited', 409, codes.EVENT_NOT_OPEN);
        }

        if (startAt <= now) {
            throw new AppError('Event must start in the future', 400, codes.VALIDATION_ERROR);
        }

        const acceptedCount = existing.applications.filter((a) => a.status === 'accepted').length;
        const neededPeople = Number(data.needed_people);
        if (neededPeople < Math.max(1, acceptedCount)) {
            throw new AppError(
                `Capacity cannot be lower than already accepted participants (${acceptedCount})`,
                409,
                codes.VALIDATION_ERROR,
            );
        }

        const overlappingApplication = await tx.application.findFirst({
            where: {
                applicant_id: userId,
                status: { in: ['pending', 'accepted'] },
                event: {
                    is: {
                        id: { not: eventId },
                        status: { in: ['open', 'locked'] },
                        starts_at: { lt: endAt },
                        ends_at: { gt: startAt },
                    },
                },
            },
            select: { id: true },
        });

        if (overlappingApplication) {
            throw new AppError('Event overlaps an existing application', 409, codes.OVERLAP_EXISTS);
        }

        const nextStatus = neededPeople === acceptedCount ? 'locked' : 'open';

        const updated = await tx.event.update({
            where: { id: eventId },
            data: {
                title: data.title,
                category: data.category,
                place: data.place,
                needed_people: neededPeople,
                description: data.description ?? '',
                starts_at: startAt,
                ends_at: endAt,
                status: nextStatus,
            },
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
                room: { select: { id: true } },
                images: {
                    orderBy: [{ position: 'asc' }, { created_at: 'asc' }],
                    select: { id: true, image_url: true, position: true },
                },
                _count: {
                    select: {
                        applications: { where: { status: 'accepted' } },
                    },
                },
                ratings: { select: { score: true } },
            },
        });

        const notifications = [];
        for (const app of existing.applications) {
            const notification = await notifyEdited(tx, eventId, app.applicant_id);
            notifications.push({
                user_id: app.applicant_id,
                notification,
            });
        }

        return {
            event: mapListEvent(updated),
            notifications,
        };
    });

    return result;
}

export async function getEvents(page = 1, limit = 10, filters = {}) {
    const skip = (page - 1) * limit;

    const where = {
        status: filters.free_slots === 'true'
            ? 'open' : {in: ['open', 'locked']},

        starts_at: {gt: clock()}
    };
    if (filters.category){
        where.category = filters.category;
    }
    if (filters.place){
        where.place = {
            contains: filters.place,
            mode: 'insensitive'
        };
    }
    if (filters.from){
        where.starts_at.gte = new Date(filters.from);
    }
    if (filters.to) {
        where.starts_at.lte = new Date(filters.to);
    }

    if (filters.from && filters.to && new Date(filters.from) > new Date(filters.to)) {
        throw new AppError('From date must be before To date',400,codes.VALIDATION_ERROR);
    }

    const orderBy = filters.sort === 'newest'
        ? [{ created_at: 'desc' }, { id: 'asc' }]
        : [{ starts_at: 'asc'}, { id: 'asc'}];
    const events = await prisma.event.findMany({
        where: where,
        skip: skip,
        take: limit,
        orderBy: orderBy,

        include: {
            creator: {
                select: {
                    id: true,
                    username: true,
                    display_name: true,
                    avatar_url: true,
                    bio: true,
                    created_at: true
                }
            },
            room: {
                select: {
                    id:true
                }
            },
            images: {
                orderBy: [{ position: 'asc' }, { created_at: 'asc' }],
                select: { id: true, image_url: true, position: true }
            },
            applications: {
                where: {
                    status: 'accepted'
                },
                take: 2,
                orderBy: {
                    created_at: 'asc'
                },
                select: {
                    applicant: {
                        select: {
                            id: true,
                            username: true,
                            display_name: true,
                            avatar_url: true
                        }
                    }
                }
            },
            _count: {
                select: {
                    applications: {
                        where: {
                            status: 'accepted'
                        }
                    }
                }
            },
            ratings: {
                select: {score: true}
            }
        }
    });

    const total = await prisma.event.count({
        where: where
    });

    return {
        events: events.map(mapListEvent),
        total: total
    };
}

export async function getEventById(eventId, userId) {
    const event = await prisma.event.findUnique({
        where: {
            id: eventId
        },
        include: {
            creator: {
                select: {
                    id: true,
                    username: true,
                    display_name: true,
                    avatar_url: true,
                    bio: true,
                    created_at: true
                }
            },
            room: {
                select: {
                    id: true
                }
            },
            images: {
                orderBy: [{ position: 'asc' }, { created_at: 'asc' }],
                select: { id: true, image_url: true, position: true }
            },
            applications: {
                where: {
                    status: 'accepted'
                },
                select: {
                    applicant: {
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
            },
            _count: {
                select: {
                    applications: {
                        where: {
                            status: 'accepted'
                        }
                    }
                }
            },
            ratings: {
                select: {score: true}
            }
        }
    });

    if (!event){
        throw new AppError('Event not found', 404, codes.NOT_FOUND);
    }

    const myApplication = await prisma.application.findUnique({
        where: {
            event_id_applicant_id: {
                event_id: eventId,
                applicant_id: userId
            }
        },
        select: {
            status: true
        }
    });

    return mapEventDetail(event, userId, myApplication);
}

export async function cancelEventInTransaction(tx, eventId, userId) {
    await lockRow(tx, 'events', eventId);

    const event = await tx.event.findUnique({
        where: {
            id: eventId
        },
        include: {
            room: {
                select: {
                    id: true
                }
            }
        }
    });

    if (!event) {
        throw new AppError('Event not found', 404, codes.NOT_FOUND);
    }

    //only the creator can cancel
    if (event.creator_id !== userId){
        throw new AppError('Only the creator can cancel this event', 403, codes.NOT_CREATOR );
    }

    const now = clock();

    //cannot cancel an already cancelled or finished event
    if (event.status === 'cancelled' || event.status === 'passed'
        || event.ends_at <= now ) {
            throw new AppError('Event cannot be cancelled', 409, codes.EVENT_NOT_OPEN);
    }
        
    //find applications who will lose access
    const applications = await tx.application.findMany({
        where: {
            event_id: eventId,
            status: {
                in: ['pending', 'accepted']
            }
        },
        select: {
            applicant_id: true,
            status: true
        }
    });

    //only accepted applicants had access to the chat room
    const removedMemberIds = applications.filter(application => application.status === 'accepted')
        .map(application => application.applicant_id);

    // cancel event
    await tx.event.update({
        where: {
            id: eventId
        },
        data: {
            status: 'cancelled'
        }
    });

    //reject all active applications
    await tx.application.updateMany({
        where: {
            event_id: eventId,
            status: {
                in: ['pending', 'accepted']
            }
        },
        data: {
            status: 'rejected'
        }
    });

    const systemMessages = [];
    // Add a system message to the chat room
    if (event.room) {
        const message = await tx.message.create({
             data: {
                room: {
                    connect: {
                        event_id: eventId
                        }
                    },
                    type: 'system',
                    content: 'This event was cancelled by its creator.'
                }
        });
        systemMessages.push(message);
    }

    //save notifications for affected applications
    const notifications = [];

    for (const appliaction of applications) {
        const notification = await notifyCancelled(tx, eventId, appliaction.applicant_id);
        notifications.push({
            user_id: appliaction.applicant_id,
            notification: notification
        })
    }

    return {
        id: event.id,
        status: 'cancelled',
        rejected_applications: applications.length,

        room_id: event.room?.id ?? null,
        system_messages: systemMessages,
        removed_member_ids: removedMemberIds,

        notifications: notifications
    };
}

export async function cancelEvent(eventId, userId) {
    return await runTransaction(async (tx) => {
        return await cancelEventInTransaction(tx, eventId, userId);
    });
}

export async function getMyEventsByRole(userId, role) {
    const isCreator = role === 'creator';

    const where = isCreator
        ? {creator_id: userId}
        : {
            applications: {
                some: { applicant_id: userId}
            }
        };

    const events = await prisma.event.findMany({
        where: where,
        orderBy: [
            { created_at: 'desc'},
            { id: 'asc'}
        ],

        include: {
            creator: {
                select: {
                    id: true,
                    username: true,
                    display_name: true,
                    avatar_url: true,
                    bio: true,
                    created_at: true
                }
            },

            images: {
                orderBy: [{ position: 'asc' }, { created_at: 'asc' }],
                select: { id: true, image_url: true, position: true }
            },

            applications: isCreator
                ? {
                    where: { status: 'pending'},
                    select: {id: true}
                }
                : {
                    where: {applicant_id: userId},
                    select: {status: true}
                },

            _count: {
                select: {
                    applications: {
                        where: {status: 'accepted'}
                    }
                }
            },
            ratings: {
                select: {score: true}
            }
        }
    });

    const now = clock();

    return events.map(event => {
        const state = event.status === 'cancelled'
            ? 'cancelled'
            : event.ends_at <= now
                ? 'passed'
                : event.status;
        
        const result = {
            ...mapListEvent(event),
            state, 
            role: isCreator ? 'creator' : 'applicant'
        };

        if (isCreator) {
            result.pending_count = event.applications.length;
        } else {
            result.my_application_status = event.applications[0]?.status ?? null;
        }

        return result;
    })
}
