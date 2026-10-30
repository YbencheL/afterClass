import AppError from './AppError.js';
import {rateLimiter} from './../services/userService.js'

const failLimit = async function(userId, msg) {
    try {
        await rateLimiter.consume(userId, 1);
    } catch (error) {
        throw new AppError('You\'ve exceeded the limit of 5 retries go back after 5 mins', 401);
    }
    throw new AppError(msg, 401);
}

export default failLimit;