import { validationResult } from 'express-validator';
import codes from './../utils/errorCodes.js';
import AppError from './../utils/AppError.js';

function validate(req, res, next) {
    try {
        const errors = validationResult(req);
        const msgErrors = errors.array().map(el => el.msg).join(', ');
        if (!errors.isEmpty())
            throw new AppError(msgErrors, 400, codes.VALIDATION_ERROR);
        next();
    } catch (error) {
        next(error);
    }
}

export default validate;