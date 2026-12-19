import { runTransaction, lockRow } from "../utils/transaction.js";
import clock from '../utils/clock.js';
import AppError from '../utils/AppError.js';
import codes from '../utils/errorCodes.js';
import {locked as notifyLocked,
    accepted as notifyAccepted,
    rejected as notifyRejected,
    applied as notifyApplied,
    kicked as notifykicked,
    withdrawn as notifyWithdrawn,
    waitlistPromoted as notifyWaitlistPromoted } from "./notifService.js";
import prisma from "../db.js";

export async function applyToEvent(eventId, userId) {
    return await runTransaction(async (tx) => {
        // lock the user first , then the event
        await lockRow(tx, 'users', userId);
        await lockRow(tx, 'events', eventId);

        const event = await tx.event.findUnique({
            where: {id: eventId},
            include: {
                room: { select: { id: true }}
            }
        });

        if (!event) {
            throw new AppError('Event not found', 404, codes.NOT_FOUND);
        }

        if (event.creator_id === userId) {
            throw new AppError('You cannot apply to your own event', 403, codes.FORBIDDEN);
        }

        const now = clock();

        if (event.status !== 'open' || event.starts_at <= now) {
            throw new AppError('Applications are closed', 409, codes.EVENT_NOT_OPEN);
        }

        if (!event.room) {
            throw new AppError('Event room not found', 409, codes.CONFLICT);
        }

        const existing = await tx.application.findUnique({
            where: {
                event_id_applicant_id: {
                    event_id: eventId,
                    applicant_id: userId
                }
            }
        });

        if (existing?.status === 'rejected') {
            throw new AppError('Your application was rejected', 409, codes.APPLICATION_REJECTED);
        }

        if (existing?.status === 'pending' || existing?.status === 'accepted') {
            throw new AppError('You already applied to this event', 409 , codes.ALREADY_APPLIED);
        }

        // The same user may join multiple events if their times do not overlap. 
        const overlappingApplication = await tx.application.findFirst({
            where: {
                applicant_id: userId,
                status: { in: ['pending', 'accepted'] },
                event: {
                    is: {
                        status: { in: ['open', 'locked'] },
                        starts_at: { lt: event.ends_at },
                        ends_at: { gt: event.starts_at}
                    }
                }
            },
            select: { id: true }
        });

        if (overlappingApplication) {
            throw new AppError('Event overlaps an existing application', 409, codes.OVERLAP_EXISTS);
        }

        const overlappingEvent = await tx.event.findFirst({
            where: {
                creator_id: userId,
                status: { in: ['open', 'locked']},
                starts_at: {lt: event.ends_at},
                ends_at: {gt: event.starts_at}
            },
            select: { id: true }
        });

        if (overlappingEvent) {
            throw new AppError('Event overlaps your existing event', 409, codes.OVERLAP_EXISTS);
        }

        let application;

        if (existing?.status === 'withdrawn') {
            application = await tx.application.update({
                where: {id: existing.id },
                data: { status: 'pending' }
            });
        } else {
            application = await tx.application.create({
                data: {
                    event_id: eventId,
                    applicant_id: userId,
                    status: 'pending'
                }
            });
        }

        await tx.roomReadState.upsert({
            where: {
                room_id_user_id: {
                    room_id: event.room.id,
                    user_id: userId
                }
            },
            create: {
                room_id: event.room.id,
                user_id: userId
            },
            update: {}
        });

        const notification = await notifyApplied(tx, eventId, event.creator_id);

        return {
            application: {
                id: application.id,
                event_id: application.event_id,
                applicant_id: application.applicant_id,
                status: application.status,
                created_at: application.created_at
            },
            notification: notification,
            notification_user_id: event.creator_id,
        };
    });
}

export async function withdrawn(tx, eventId, userId) {
    // the caller must lock the user first
    await lockRow(tx, 'events', eventId);

    const event = await tx.event.findUnique({
        where: {
            id: eventId
        },
        include: {
            room: {
                select: {id: true}
            }
        }
    });

    if (!event){
        throw new AppError('Event not found', 404, codes.NOT_FOUND);
    }

    const application = await tx.application.findUnique({
        where: {
            event_id_applicant_id: {
                event_id: eventId,
                applicant_id: userId
            }
        }
    });

    if (!application){
        throw new AppError('Application not found', 404, codes.NOT_FOUND);
    }

    if (application.status !== 'pending' && application.status !== 'accepted') {
        throw new AppError('Application cannot be withdrawn', 409, codes.CONFLICT);
    }

    //remember whether this user had chat access before withdrawing
    const wasAccepted = application.status === 'accepted';
    // change application status
    const updated = await tx.application.update({
        where: {
            id: application.id
        },
        data: {
            status: 'withdrawn'
        }
    });

    // Reopen a locked event if it hasn't started.
    let eventStatus = event.status;
    const notifications = [];

    if (event.status === 'locked' && event.starts_at > clock()) {
        await tx.event.update({
            where: {
                id: eventId
            },
            data: {
                status: 'open'
            }
        });

        eventStatus = 'open';

        const nextWaitlisted = await tx.waitlistEntry.findFirst({
            where: { event_id: eventId },
            orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
            select: { id: true, user_id: true }
        });

        if (nextWaitlisted) {
            await tx.waitlistEntry.delete({ where: { id: nextWaitlisted.id } });
            const promoNotification = await notifyWaitlistPromoted(tx, eventId, nextWaitlisted.user_id);
            notifications.push({
                user_id: nextWaitlisted.user_id,
                notification: promoNotification
            });
        }
    }

    //save a system message
    let systemMessage = null;

    if (event.room) {
        systemMessage = await tx.message.create({
            data: {
                room: {
                    connect: {
                        event_id: eventId
                    }
                },
                type: 'system',
                content: 'An applicant withdrew from the event .'
            }
        });
    }

    //notify the event creator
    const notification = await notifyWithdrawn(tx, eventId, event.creator_id);
    notifications.push({
        user_id: event.creator_id,
        notification: notification
    });

    return {
        application: {
            id: updated.id,
            event_id: updated.event_id,
            applicant_id: updated.applicant_id,
            status: updated.status
        },
        event_status: eventStatus,
        removed_user_id: userId,
        notification: notification,
        system_messages: systemMessage ? [systemMessage] : [],

        //tell a previously accepted member that room access ws revoked
        member_removed: wasAccepted && event.room
            ? {
                user_id: userId,
                room_id: event.room.id,
                event_id: eventId,
                reason: 'withdraw'
            }
            : null,
        notifications
    };
}

export async function withdrawApplication(eventId, userId) {
    return await runTransaction(async (tx) => {
        //consistent lock order: user before event 
        await lockRow(tx, 'users', userId);

        return await withdrawn(tx, eventId, userId);
    });
}

async function getApplicationForDecision(tx, applicationId, creatorId) {
    const snapshot = await tx.application.findUnique({
        where: {id: applicationId},
        select: {
            applicant_id: true,
            event_id: true
        }
    });

    if (!snapshot) {
        throw new AppError('Application not found', 404, codes.NOT_FOUND);
    }

    //Always lock the user first, then the event
    await lockRow(tx, 'users', snapshot.applicant_id);
    await lockRow(tx, 'events', snapshot.event_id);

    const application = await tx.application.findUnique({
        where: {id: applicationId},
        include: {
            event: true
        }
    });

    if (application.event.creator_id !== creatorId) {
        throw new AppError ('Only the event creator can manage applications', 403, codes.NOT_CREATOR);
    }

    return application;
}

export async function acceptApplication(applicationId, creatorId) {
    return await runTransaction(async (tx) => {
        const application = await getApplicationForDecision(tx, applicationId, creatorId);

        const event = application.event;
        const now = clock();

        if (application.status !== 'pending') {
            throw new AppError('Application is not pending', 409, codes.CONFLICT);
        }

        if (event.status !== 'open' || event.starts_at <= now ) {
            throw new AppError('Event is not open for acceptance', 409, codes.EVENT_NOT_OPEN);
        }

        const acceptedCount = await tx.application.count({
            where: {
                event_id: event.id,
                status: 'accepted'
            }
        });

        if (acceptedCount >= event.needed_people) {
            throw new AppError('Event is full', 409, codes.EVENT_FULL);
        }

        //store the system messages created by this operation
        //the controller will publish them after the transaction commits
        const systemMessages = [];
        const notifications = [];

        const updated = await tx.application.update({
            where: {id: applicationId},
            data: {
                status: 'accepted'
            }
        });

        const acceptedMessage = await tx.message.create({
            data: {
                room: {
                    connect: {event_id: event.id}
                },
                type: 'system',
                content: 'An application was accepted .'
            }
        });

        systemMessages.push(acceptedMessage);

        const acceptedNotification = await notifyAccepted(tx, event.id, application.applicant_id);

        notifications.push({
            user_id: application.applicant_id,
            notification: acceptedNotification
        });

        let eventStatus = 'open';
        const removedUserIds = [];

        //the last available place has been filled
        if (acceptedCount + 1 === event.needed_people) {
            const pending = await tx.application.findMany({
                where: {
                    event_id: event.id,
                    status: 'pending'
                },
                select: {
                    applicant_id: true
                }
            });

            await tx.application.updateMany({
                where: {
                    event_id: event.id,
                    status: 'pending'
                },
                data: {
                    status: 'rejected'
                }
            });

            await tx.event.update({
                where: { id: event.id},
                data: {
                    status: 'locked'
                }
            });

            for (const applicant of pending) {
                removedUserIds.push(applicant.applicant_id);
                const lockedNotification = await notifyLocked(tx, event.id, applicant.applicant_id);
                notifications.push({
                    user_id: applicant.applicant_id,
                    notification: lockedNotification
                })
            }

            const lockedMessage = await tx.message.create({
                data: {
                    room: {
                        connect: {event_id: event.id}
                    },
                    type: 'system',
                    content: 'The event is now full and locked.'
                }
            });
            systemMessages.push(lockedMessage);
            eventStatus = 'locked';
        }

        return {
            application: {
                id: updated.id,
                event_id: updated.event_id,
                applicant_id: updated.applicant_id,
                status: updated.status
            },
            event_status: eventStatus,
            removed_user_id: removedUserIds,
            system_messages: systemMessages,

            notifications: notifications
        };

    });
}

export async function rejectApplication(applicationId, creatorId) {
    return await runTransaction(async (tx) => {
        const application = await getApplicationForDecision(tx, applicationId, creatorId);
    
        if (application.status !== 'pending') {
            throw new AppError('Application is not pending', 409, codes.CONFLICT);
        }

        const updated = await tx.application.update({
            where: {id: applicationId},
            data: {
                status: 'rejected'
            }
        });

        const systemMessage = await tx.message.create({
            data: {
                room: {
                    connect: {
                        event_id: application.event_id
                    }
                },
                type: 'system',
                content: 'An application was rejected.'
            }
        });

        const notification = await notifyRejected(tx, application.event_id, application.applicant_id);

        return {
            application: {
                id: updated.id,
                event_id: updated.event_id,
                applicant_id: updated.applicant_id,
                status: updated.status
            },
            system_messages: [systemMessage],
            notifications: [{
                user_id: application.applicant_id,
                notification: notification
            }]
        };
    });
}

export async function kickApplication(applicationId, creatorId) {
    return await runTransaction(async(tx) => {
        // Check permissions and lock the affected rows.
        const application = await getApplicationForDecision(tx, applicationId, creatorId);

        if (application.status !== 'accepted') {
            throw new AppError('Application is not accepted', 409, codes.CONFLICT);
        }

        const event = application.event;

        //remove the accepted participant
        const updated = await tx.application.update({
            where: {
                id: applicationId
            },
            data: {
                status: 'rejected'
            }
        });

        let eventStatus = event.status;
        const notifications = [];

        //if the event was full , reopen it before it starts
        if (event.status === 'locked' && event.starts_at > clock()) {
            await tx.event.update({
                where: {
                    id: event.id
                },
                data: {
                    status: 'open'
                }
            });

            eventStatus = 'open';

            const nextWaitlisted = await tx.waitlistEntry.findFirst({
                where: { event_id: event.id },
                orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
                select: { id: true, user_id: true }
            });

            if (nextWaitlisted) {
                await tx.waitlistEntry.delete({ where: { id: nextWaitlisted.id } });
                const promoNotification = await notifyWaitlistPromoted(tx, event.id, nextWaitlisted.user_id);
                notifications.push({
                    user_id: nextWaitlisted.user_id,
                    notification: promoNotification
                });
            }
        }

        // save system message
        const systemMessage = await tx.message.create({
            data: {
                room: {
                    connect: {
                        event_id: event.id
                    }
                },
                type: 'system',
                content: 'An accepted participant was removed from the event.'
            }
        });

        //save notification for the kicked participant 
        const notification = await notifykicked(tx, event.id, application.applicant_id);
        notifications.push({
            user_id: application.applicant_id,
            notification: notification
        });

        return {
            application: {
                id: updated.id,
                event_id: updated.event_id,
                applicant_id: updated.applicant_id,
                status: updated.status
            },
            event_status: eventStatus,
            
            system_messages: [systemMessage],

            member_removed: {
                user_id: application.applicant_id,
                room_id: systemMessage.room_id,
                event_id: event.id,
                reason: 'kicked'
            },

            notifications
        };
    });
}

export async function listEventApplications(eventId, creatorId) {
    const event = await prisma.event.findUnique({
        where: {
            id: eventId
        },
        select: {
            creator_id: true
        }
    });

    if (!event){
        throw new AppError('Event not found', 404, codes.NOT_FOUND);
    }

    if (event.creator_id !== creatorId) {
        throw new AppError('Only the event creator can view applications', 403, codes.NOT_CREATOR);
    }

    const application = await prisma.application.findMany({
        where: {event_id: eventId},
        orderBy: {
            created_at: 'desc'
        },
        select: {
            id: true,
            event_id: true,
            applicant_id: true,
            status: true,
            created_at: true,
            applicant: {
                select: {
                    id: true,
                    username: true,
                    display_name: true,
                    avatar_url: true
                }
            }
        }
    });

    return application;
}