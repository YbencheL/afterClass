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

export async function getEvents(page = 1, limit = 10, filters = {}, viewerId = null) {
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

    if (filters.fits_schedule === 'true' && viewerId) {
        const now = clock();
        const [myActiveEvents, myActiveApps] = await Promise.all([
            prisma.event.findMany({
                where: {
                    creator_id: viewerId,
                    status: { in: ['open', 'locked'] },
                    ends_at: { gt: now },
                },
                select: { starts_at: true, ends_at: true },
            }),
            prisma.application.findMany({
                where: {
                    applicant_id: viewerId,
                    status: { in: ['pending', 'accepted'] },
                    event: {
                        status: { in: ['open', 'locked'] },
                        ends_at: { gt: now },
                    },
                },
                select: { event: { select: { starts_at: true, ends_at: true } } },
            }),
        ]);

        const busySlots = [
            ...myActiveEvents,
            ...myActiveApps.map((app) => app.event),
        ];

        if (busySlots.length > 0) {
            where.NOT = busySlots.map((slot) => ({
                AND: [
                    { starts_at: { lt: slot.ends_at } },
                    { ends_at: { gt: slot.starts_at } },
                ],
            }));
        }
    }

    let friendIds = new Set();
    let preferredCategories = new Set();
    let savedEventIds = new Set();

    if (viewerId) {
        const [friendships, pastCategories, savedRows] = await Promise.all([
            prisma.friendship.findMany({
                where: {
                    status: 'accepted',
                    OR: [{ user_id: viewerId }, { friend_id: viewerId }],
                },
                select: { user_id: true, friend_id: true },
            }),
            filters.sort === 'for_you'
                ? prisma.application.findMany({
                    where: { applicant_id: viewerId, status: { in: ['accepted', 'pending'] } },
                    select: { event: { select: { category: true } } },
                    take: 30,
                })
                : Promise.resolve([]),
            prisma.savedEvent.findMany({
                where: { user_id: viewerId },
                select: { event_id: true },
            }),
        ]);

        for (const row of friendships) {
            friendIds.add(row.user_id === viewerId ? row.friend_id : row.user_id);
        }
        for (const row of pastCategories) {
            preferredCategories.add(row.event.category);
        }
        for (const row of savedRows) {
            savedEventIds.add(row.event_id);
        }
    }

    const orderBy = filters.sort === 'newest'
        ? [{ created_at: 'desc' }, { id: 'asc' }]
        : [{ starts_at: 'asc'}, { id: 'asc'}];

    const includeSpec = {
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
                },
                waitlist_entries: true,
            }
        },
        ratings: {
            select: {score: true}
        }
    };

    const decorateEvent = (event) => {
        const friendsAttending = friendIds.size > 0
            ? event.applications.filter((app) => friendIds.has(app.applicant.id)).length
            : 0;
        const mapped = mapListEvent(event);
        return {
            ...mapped,
            is_saved: savedEventIds.has(event.id),
            friends_attending_count: friendsAttending,
            waitlist_count: event._count.waitlist_entries ?? 0,
        };
    };

    if (filters.sort === 'for_you') {
        const allEvents = await prisma.event.findMany({
            where,
            orderBy: [{ starts_at: 'asc' }, { id: 'asc' }],
            include: includeSpec,
        });

        const ranked = allEvents
            .map((event) => {
                const decorated = decorateEvent(event);
                const friendScore = decorated.friends_attending_count * 10;
                const categoryScore = preferredCategories.has(event.category) ? 5 : 0;
                const savedScore = decorated.is_saved ? 3 : 0;
                const openScore = event.status === 'open' ? 2 : 0;
                return { decorated, score: friendScore + categoryScore + savedScore + openScore };
            })
            .sort((a, b) => b.score - a.score || new Date(a.decorated.starts_at) - new Date(b.decorated.starts_at))
            .map((item) => item.decorated);

        return {
            events: ranked.slice(skip, skip + limit),
            total: ranked.length,
        };
    }

    const [events, total] = await Promise.all([
        prisma.event.findMany({
            where: where,
            skip: skip,
            take: limit,
            orderBy: orderBy,
            include: includeSpec,
        }),
        prisma.event.count({
            where: where
        }),
    ]);

    return {
        events: events.map(decorateEvent),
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

    const [myApplication, savedEntry, waitlistEntries] = await Promise.all([
        prisma.application.findUnique({
            where: {
                event_id_applicant_id: {
                    event_id: eventId,
                    applicant_id: userId
                }
            },
            select: {
                status: true
            }
        }),
        prisma.savedEvent.findUnique({
            where: {
                event_id_user_id: {
                    event_id: eventId,
                    user_id: userId
                }
            },
            select: { event_id: true }
        }),
        prisma.waitlistEntry.findMany({
            where: { event_id: eventId },
            orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
            select: { user_id: true }
        })
    ]);

    const waitlistIdx = waitlistEntries.findIndex((entry) => entry.user_id === userId);
    const detail = mapEventDetail(event, userId, myApplication);

    return {
        ...detail,
        is_saved: Boolean(savedEntry),
        waitlist_count: waitlistEntries.length,
        my_waitlist_position: waitlistIdx >= 0 ? waitlistIdx + 1 : null,
    };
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
