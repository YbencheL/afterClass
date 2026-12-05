import prisma from '../db.js';
import clock from '../utils/clock.js';
import { isRatingWindowOpen } from '../utils/eventRules.js';
import AppError from '../utils/AppError.js';
import codes from '../utils/errorCodes.js';
import { lockRow, runTransaction } from '../utils/transaction.js';

export async function createRating(eventId, userId, data) {
    try {
        const rating = await runTransaction(async (tx) => {

            // Lock this event to prevent cancellation during rating creation.
            await lockRow(tx, 'events', eventId);

            const event = await tx.event.findUnique({
                where: {id: eventId},
                select: {
                    id: true,
                    creator_id: true,
                    status: true,
                    ends_at: true
                }
            });

            if (!event || event.status === 'cancelled') {
                throw new AppError('Event not found', 404, codes.NOT_FOUND);
            }

            const now = clock();

            if (event.ends_at > now) {
                throw new AppError('Event has not ended', 409, codes.EVENT_NOT_ENDED);
            }

            // Rating is allowed for 7 days after the event ends.
            if (!isRatingWindowOpen(event, now)) {
                throw new AppError('Rating window is closed', 409, codes.RATING_WINDOW_CLOSED);
            }

            if (event.creator_id === userId) {
                throw new AppError('Creator cannot rate their own event', 403, codes.FORBIDDEN);
            }

            const application = await tx.application.findUnique({
                where: {
                    event_id_applicant_id: {
                        event_id: eventId,
                        applicant_id: userId
                    }
                },
                select: {status: true}
            });

            if (application?.status !== 'accepted') {
                throw new AppError('Only accepted participants can rate an event',403, codes.FORBIDDEN);
            }

            // The unique database constraint also prevents duplicate ratings.
            return await tx.rating.create({
                data: {
                    event_id: eventId,
                    rater_id: userId,
                    score: Number(data.score),
                    comment: data.comment ?? null
                }
            });
        });

        return {
            id: rating.id,
            event_id: rating.event_id,
            score: rating.score,
            comment: rating.comment,
            created_at: rating.created_at
        };
    } catch (error) {
        // P2002 means the unique event/rater pair already exists
        if (error.code === 'P2002') {
            throw new AppError('You already rated this event', 409, codes.CONFLICT);
        }
        throw error;
    }
}

export async function getEventRatings(eventId) {
    const event = await prisma.event.findUnique({
        where: {id: eventId},
        select: {
            status: true,
            ends_at: true
        }
    });

    if (!event || event.status === 'cancelled') {
        throw new AppError('Event not found', 404, codes.NOT_FOUND);
    }

    if (event.ends_at > clock()) {
        throw new AppError('Event has not ended', 409, codes.EVENT_NOT_ENDED);
    }

    const [ratings, summary] = await Promise.all([
        prisma.rating.findMany({
            where: {event_id: eventId},
            orderBy: [
                {created_at: 'desc'},
                {id: 'asc'}
            ],
            include: {
                rater: {
                    select: {
                        id: true,
                        username: true,
                        display_name: true,
                        avatar_url: true
                    }
                }
            }
        }),

        prisma.rating.aggregate({
            where: {event_id: eventId},
            _avg: {score: true},
            _count: {_all: true}
        })
    ]);

    return {
        ratings: ratings,
        average_rating: summary._avg.score === null
            ? null
            : Number(summary._avg.score.toFixed(1)),
        rating_count: summary._count._all
    };
}