const { validationResult } = require('express-validator');
const codes = require('./../utils/errorCodes');
const AppError = require('./../utils/AppError')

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

module.exports = validate;