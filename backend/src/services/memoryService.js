import prisma from '../db.js';
import AppError from '../utils/AppError.js';
import codes from '../utils/errorCodes.js';
import clock from '../utils/clock.js';
import { isRatingWindowOpen } from '../utils/eventRules.js';
import { PublicUser } from './userService.js';
import { saveImage, deleteByUrl } from './uploadService.js';

const USER_PREVIEW_SELECT = {
    id: true,
    username: true,
    display_name: true,
    avatar_url: true,
};

async function ensurePastEvent(eventId, now = clock()) {
    const event = await prisma.event.findUnique({
        where: { id: eventId },
        select: {
            id: true,
            creator_id: true,
            status: true,
            ends_at: true,
        },
    });

    if (!event || event.status === 'cancelled') {
        throw new AppError('Event not found', 404, codes.NOT_FOUND);
    }

    if (event.ends_at > now && event.status !== 'passed') {
        throw new AppError('Memories are available once the event ends', 409, codes.EVENT_NOT_ENDED);
    }

    return event;
}

function mapMemoryEvent(event, userId, now) {
    const acceptedIds = event.applications.map((item) => item.applicant_id);
    const isCreator = event.creator_id === userId;
    const isAcceptedParticipant = !isCreator && acceptedIds.includes(userId);
    const viewerAttended = isCreator || isAcceptedParticipant;

    const ratings = event.ratings ?? [];
    const ratingCount = ratings.length;
    const averageRating =
        ratingCount === 0
            ? null
            : Number((ratings.reduce((sum, item) => sum + item.score, 0) / ratingCount).toFixed(1));

    const hasRated = ratings.some((rating) => rating.rater_id === userId);
    const canRate =
        isAcceptedParticipant &&
        !hasRated &&
        isRatingWindowOpen(event, now);

    const featured =
        ratings.find((rating) => typeof rating.comment === 'string' && rating.comment.trim().length > 0) ??
        ratings[0] ??
        null;

    const hearts = event.memory_hearts ?? [];
    const hasHearted = hearts.some((heart) => heart.user_id === userId);

    return {
        id: event.id,
        title: event.title,
        category: event.category,
        place: event.place,
        description: event.description,
        cover_image_url: event.cover_image_url,
        starts_at: event.starts_at,
        ends_at: event.ends_at,
        needed_people: event.needed_people,
        accepted_count: acceptedIds.length,
        creator: PublicUser(event.creator),
        average_rating: averageRating,
        rating_count: ratingCount,
        featured_review: featured
            ? {
                  id: featured.id,
                  score: featured.score,
                  comment: featured.comment,
                  created_at: featured.created_at,
                  rater: featured.rater,
              }
            : null,
        photos: (event.memory_photos ?? []).map((photo) => ({
            id: photo.id,
            image_url: photo.image_url,
            caption: photo.caption,
            created_at: photo.created_at,
            uploader: photo.uploader,
        })),
        photo_count: (event.memory_photos ?? []).length,
        hearts_count: hearts.length,
        has_hearted: hasHearted,
        comments_count: event._count?.memory_comments ?? (event.memory_comments?.length ?? 0),
        viewer_attended: viewerAttended,
        viewer_is_creator: isCreator,
        has_rated: hasRated,
        can_rate: canRate,
        can_post_photos: viewerAttended,
    };
}

export async function listMemories(userId, { filter = 'all', sort = 'recent' } = {}) {
    const now = clock();

    const andClauses = [
        { OR: [{ ends_at: { lte: now } }, { status: 'passed' }] },
    ];

    if (filter === 'attended') {
        andClauses.push({
            OR: [
                { creator_id: userId },
                {
                    applications: {
                        some: {
                            applicant_id: userId,
                            status: 'accepted',
                        },
                    },
                },
            ],
        });
    }

    const events = await prisma.event.findMany({
        where: {
            status: { not: 'cancelled' },
            AND: andClauses,
        },
        orderBy: [{ ends_at: 'desc' }, { id: 'asc' }],
        take: 60,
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
            applications: {
                where: { status: 'accepted' },
                select: { applicant_id: true },
            },
            ratings: {
                orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
                include: {
                    rater: { select: USER_PREVIEW_SELECT },
                },
            },
            memory_photos: {
                orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
                include: {
                    uploader: { select: USER_PREVIEW_SELECT },
                },
            },
            memory_hearts: {
                select: { user_id: true },
            },
            _count: {
                select: { memory_comments: true },
            },
        },
    });

    const mapped = events.map((event) => mapMemoryEvent(event, userId, now));

    if (sort === 'rated') {
        mapped.sort((a, b) => {
            const scoreDiff = (b.average_rating ?? -1) - (a.average_rating ?? -1);
            if (scoreDiff !== 0) return scoreDiff;
            if (b.rating_count !== a.rating_count) return b.rating_count - a.rating_count;
            return new Date(b.ends_at).getTime() - new Date(a.ends_at).getTime();
        });
    } else if (sort === 'loved') {
        mapped.sort((a, b) => {
            if (b.hearts_count !== a.hearts_count) return b.hearts_count - a.hearts_count;
            if (b.comments_count !== a.comments_count) return b.comments_count - a.comments_count;
            return new Date(b.ends_at).getTime() - new Date(a.ends_at).getTime();
        });
    }

    return mapped;
}

export async function getMemoryByEventId(eventId, userId) {
    const now = clock();
    await ensurePastEvent(eventId, now);

    const event = await prisma.event.findUnique({
        where: { id: eventId },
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
            applications: {
                where: { status: 'accepted' },
                select: { applicant_id: true },
            },
            ratings: {
                orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
                include: {
                    rater: { select: USER_PREVIEW_SELECT },
                },
            },
            memory_photos: {
                orderBy: [{ created_at: 'desc' }, { id: 'asc' }],
                include: {
                    uploader: { select: USER_PREVIEW_SELECT },
                },
            },
            memory_hearts: {
                select: { user_id: true },
            },
            memory_comments: {
                orderBy: [{ created_at: 'asc' }, { id: 'asc' }],
                include: {
                    author: { select: USER_PREVIEW_SELECT },
                },
            },
        },
    });

    if (!event || event.status === 'cancelled') {
        throw new AppError('Event not found', 404, codes.NOT_FOUND);
    }

    return {
        ...mapMemoryEvent(event, userId, now),
        ratings: event.ratings.map((rating) => ({
            id: rating.id,
            score: rating.score,
            comment: rating.comment,
            created_at: rating.created_at,
            rater: rating.rater,
        })),
        comments: event.memory_comments.map((comment) => ({
            id: comment.id,
            content: comment.content,
            created_at: comment.created_at,
            author: comment.author,
        })),
    };
}

export async function addMemoryPhoto(eventId, userId, file, caption) {
    const now = clock();
    const event = await ensurePastEvent(eventId, now);

    const isCreator = event.creator_id === userId;
    if (!isCreator) {
        const application = await prisma.application.findUnique({
            where: {
                event_id_applicant_id: {
                    event_id: eventId,
                    applicant_id: userId,
                },
            },
            select: { status: true },
        });
        if (application?.status !== 'accepted') {
            throw new AppError('Only attendees can post memory photos for this event', 403, codes.FORBIDDEN);
        }
    }

    const imageUrl = await saveImage(file, 'memories');
    const cleanCaption = typeof caption === 'string' && caption.trim() ? caption.trim().slice(0, 300) : null;

    try {
        const photo = await prisma.memoryPhoto.create({
            data: {
                event_id: eventId,
                uploader_id: userId,
                image_url: imageUrl,
                caption: cleanCaption,
                created_at: clock(),
            },
            include: {
                uploader: { select: USER_PREVIEW_SELECT },
            },
        });

        return {
            id: photo.id,
            image_url: photo.image_url,
            caption: photo.caption,
            created_at: photo.created_at,
            uploader: photo.uploader,
        };
    } catch (error) {
        await deleteByUrl(imageUrl);
        throw error;
    }
}

export async function deleteMemoryPhoto(eventId, photoId, userId) {
    const photo = await prisma.memoryPhoto.findUnique({
        where: { id: photoId },
        include: {
            event: { select: { id: true, creator_id: true } },
        },
    });

    if (!photo || photo.event_id !== eventId) {
        throw new AppError('Memory photo not found', 404, codes.NOT_FOUND);
    }

    if (photo.uploader_id !== userId && photo.event.creator_id !== userId) {
        throw new AppError('You do not have permission to delete this photo', 403, codes.FORBIDDEN);
    }

    await prisma.memoryPhoto.delete({
        where: { id: photoId },
    });

    await deleteByUrl(photo.image_url);
}

export async function toggleMemoryHeart(eventId, userId) {
    await ensurePastEvent(eventId);

    const existing = await prisma.memoryHeart.findUnique({
        where: {
            event_id_user_id: {
                event_id: eventId,
                user_id: userId,
            },
        },
    });

    let hasHearted;
    if (existing) {
        await prisma.memoryHeart.delete({
            where: {
                event_id_user_id: {
                    event_id: eventId,
                    user_id: userId,
                },
            },
        });
        hasHearted = false;
    } else {
        await prisma.memoryHeart.create({
            data: {
                event_id: eventId,
                user_id: userId,
                created_at: clock(),
            },
        });
        hasHearted = true;
    }

    const heartsCount = await prisma.memoryHeart.count({
        where: { event_id: eventId },
    });

    return {
        has_hearted: hasHearted,
        hearts_count: heartsCount,
    };
}

export async function addMemoryComment(eventId, userId, content) {
    await ensurePastEvent(eventId);

    const cleanContent = typeof content === 'string' ? content.trim() : '';
    if (!cleanContent || cleanContent.length > 500) {
        throw new AppError('Comment must be 1 to 500 characters', 400, codes.VALIDATION_ERROR);
    }

    const comment = await prisma.memoryComment.create({
        data: {
            event_id: eventId,
            author_id: userId,
            content: cleanContent,
            created_at: clock(),
        },
        include: {
            author: { select: USER_PREVIEW_SELECT },
        },
    });

    return {
        id: comment.id,
        content: comment.content,
        created_at: comment.created_at,
        author: comment.author,
    };
}
