import prisma from '../db.js';
import { RateLimiterMemory } from 'rate-limiter-flexible';
import { runTransaction } from '../utils/transaction.js';
import { lockRow } from '../utils/transaction.js';
import { generatedNumbers } from '../utils/generatedNameNum.js';
import clock from '../utils/clock.js';
import AppError from '../utils/AppError.js';
import { GdprDeletedUserData } from '../dto/gdprfunctionsDto.js';
import { clearTokenCookie } from './jwtService.js';
import { cancelEventInTransaction } from './eventService.js';
import { withdrawn } from './applicationService.js';
import { deleteByUrl } from './uploadService.js';
import { closeUserSockets } from '../realtime/connectionRegistry.js';

export const SafeUser = function(user) {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        display_name: user.display_name,
        role: user.role,
        avatar_url: user.avatar_url,
        bio: user.bio,
        oauth_provider: user.oauth_provider,
        two_fa_enabled: user.two_fa_enabled,
        created_at: user.created_at
    };
}

export const PublicUser = function(user) {
    return {
        id: user.id,
        username: user.username,
        display_name: user.display_name,
        avatar_url: user.avatar_url,
        bio: user.bio,
        created_at: user.created_at
    };
}

export const setAvatarUrl = async function(userId, url) {
    await prisma.user.update({
        where: {
            id: userId
        },
        data: {
            avatar_url: url
        }
    });
}

export const deleteUser = async function (userId, avatarUrl, req, res) {
    await runTransaction(async (tx) => {
    await lockRow(tx, 'users', userId);

    const fresh = await tx.user.findUnique({
        where: { id: userId },
        select: { deleted_at: true, role: true },
    });
    if (!fresh || fresh.deleted_at) throw new AppError('User not found', 404);
    if (fresh.role === 'admin') throw new AppError('You cannot delete an admin user', 400);

    const now = clock();

    const event = await tx.event.findFirst({
        where: {
        creator_id: userId,
        status: { in: ['open', 'locked'] },
        ends_at: { gt: now },
        },
        select: { id: true },
    });
    if (event) await cancelEventInTransaction(tx, event.id, userId);

    const applications = await tx.application.findMany({
        where: {
            applicant_id: userId,
            status: { in: ['pending', 'accepted'] },
            event: { ends_at: { gt: now } },
        },
            select: { event_id: true },
    });

    if (applications)
    {
        for(const application of applications)
            await withdrawn(tx, application.event_id, userId);
    }
    await tx.user.update({
        where: { id: userId },
        data: GdprDeletedUserData(generatedNumbers(), clock()),
    });
    await tx.friendship.deleteMany({
        where: { OR: [{ user_id: userId }, { friend_id: userId }] },
    });
    await tx.notification.deleteMany({ where: { user_id: userId } });
    await tx.refreshToken.deleteMany({ where: { user_id: userId } });
    });

    await deleteByUrl(avatarUrl);
    closeUserSockets(userId);
    if (req.user.id === userId) clearTokenCookie(req, res);
};

export const passwordRateLimiter = new RateLimiterMemory({
  points: 5,        
  duration: 60 * 60,    
  blockDuration: 5 * 60,
});

export const twoFaRateLimiter = new RateLimiterMemory({
  points: 6,
  duration: 60 * 60,    
  blockDuration: 5 * 60,
});
