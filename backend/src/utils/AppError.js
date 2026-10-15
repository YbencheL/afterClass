const codes = require('./errorCodes');

class AppError extends Error {
    constructor(message, statusCode, code) {
        super(message);
        this.statusCode = statusCode;
        this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
        this.isOperational = true;
        if (code === undefined)
        {
            switch (statusCode) {
                case 400:
                    code = codes.VALIDATION_ERROR
                    break;
                case 401:
                    code = codes.UNAUTHORIZED
                    break;
                case 403:
                    code = codes.FORBIDDEN 
                    break;
                case 404:
                    code = codes.NOT_FOUND
                    break;
                case 409:
                    code = codes.CONFLICT
                    break;
                default:
                    code = codes.INTERNAL;
            }
        } else if (!Object.hasOwn(codes, code))
            throw new Error("Code is not regconized!!!");
        this.code = code;
        Error.captureStackTrace(this, this.constructor)
    }
}

module.exports = AppError;