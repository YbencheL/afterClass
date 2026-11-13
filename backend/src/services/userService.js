import prisma from '../db.js';
import { RateLimiterMemory } from 'rate-limiter-flexible'

export const SafeUser = function(user) {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        display_name: user.display_name,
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
