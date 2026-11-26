import prisma from '../db.js';
import { runTransaction, lockRow } from '../utils/transaction.js';
import clock from '../utils/clock.js';
import AppError from '../utils/AppError.js';
import codes from '../utils/errorCodes.js';
import { mapCreatedEvent , mapListEvent, mapEventDetail } from './eventMapper.js';
import { cancelled as notifyCancelled, rejected } from './notifService.js';
import { application } from 'express';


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

export async function getEvents(page = 1, limit = 10, filters = {}) {
    const now = new Date();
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
            _count: {
                select: {
                    applications: {
                        where: {
                            status: 'accepted'
                        }
                    }
                }
            }
        },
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

export async function cancelEvent(eventId, userId) {
    return await runTransaction(async (tx) => {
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

// export async function getMyEvents(userId, page = 1, limit = 10, filters = {}) {
//     const now = clock();
//     const skip = (page - 1) * limit;

//     if (filters.role === 'creator' && filters.application_status) {
//         throw new AppError('Application status applies only to applicants', 400,
//             codes.VALIDATION_ERROR
//         );
//     }

//     const myApplication = { applicant_id: userId};

//     if (filters.application_status) {
//         myApplication.status = filters.application_status;
//     }

//     let where;

//     if (filters.role === 'creator') {
//         where = { creator_id: userId};
//     }
//     else if (filters.role === 'applicant' || filters.application_status) {
//         where = {applications: {some: myApplication}};
//     }
//     else {
//         where = {
//             OR: [
//                 {creator_id: userId},
//                 {
//                     applications: {
//                         some: {applicant_id: userId}
//                     }
//                 }
//             ]
//         };
//     }

//     if (filters.category) {
//         where.category = filters.category;
//     }

//     if (filters.state === 'cancelled') {
//         where.status = 'cancelled';
//     }
//     else if (filters.state === 'passed') {
//         where.status = {in: ['open', 'locked']};
//         where.ends_at = {lte: now};
//     }
//     else if (filters.state === 'open' || filters.state === 'locked') {
//         where.status = filters.state;
//         where.ends_at = { gt: now};
//     }

//     if (filters.from || filters.to ) {
//         where.starts_at = {};

//         if (filters.from) {
//             where.starts_at.gte = new Date(filters.from);
//         }

//         if (filters.to) {
//             where.starts_at.lte = new Date(filters.to);
//         }
//     }

//     if (filters.from && filters.to && new Date(filters.from) > new Date(filters.to)) {
//         throw new AppError('From date must be before To date', 400, codes.VALIDATION_ERROR);
//     }

//     const events = await prisma.event.findMany({
//         where: where,
//         skip: skip,
//         take: limit,
//         orderBy: [
//             { created_at: 'desc'},
//             { id: 'asc'}
//         ],
//         include: {
//             creator: {
//                 select: {
//                     id: true,
//                     username: true,
//                     display_name: true,
//                     avatar_url: true,
//                     bio: true,
//                     created_at: true
//                 }
//             },
//             applications: {
//                 where: {applicant_id: userId},
//                 select: {status: true}
//             },

//             _count: {
//                 select: {
//                     applications: {
//                         where: {status: 'accepted'}
//                     }
//                 }
//             }
//         }
//     });

//     const total = await prisma.event.count({ where });

//     return {
//         events: events.map(event => {
//             const isCreator = event.creator_id === userId;

//             const state = event.status === 'cancelled'
//                 ? 'cancelled' : event.ends_at <= now ? 'passed' : event.status;
            
//             return {
//                 ...mapListEvent(event),
//                 role: isCreator ? 'creator' : 'applicant',
//                 my_application_status: isCreator ? null 
//                     : event.applications[0]?.status ?? null,
//                 state
//             };
//         }),
//         total
//     };
// }