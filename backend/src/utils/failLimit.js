import AppError from './AppError.js';
import {
    passwordRateLimiter,
    twoFaRateLimiter
} from './../services/userService.js'
import codes from './errorCodes.js';

const passwordFailLimit = async function(userId) {
    try {
        await passwordRateLimiter.consume(userId, 1);
    } catch (error) {
        throw new AppError('You\'ve exceeded the limit of 5 retries go back after 5 mins', 429, codes.RATE_LIMITED);
    }
}

const twoFaFailLimit = async function(userId) {
    try {
        await twoFaRateLimiter.consume(userId, 1);
    } catch (error) {
        throw new AppError('You\'ve exceeded the limit of 5 retries go back after 5 mins', 429, codes.RATE_LIMITED);
    }
}

export {
    passwordFailLimit,
    twoFaFailLimit
};