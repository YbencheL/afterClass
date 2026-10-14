const codes = require('./../utils/errorCodes');
const AppError = require('./../utils/AppError')

const errorMiddleware = function(err, req, res, next) {

    console.error(err);
    if (res.headersSent)
        return next(err);

    if (err.isOperational)
    {
        return res.status(err.statusCode).json({
            statusCode: err.statusCode,
            code: err.code,
            message: err.message
        });
    }

    if (err.type === "entity.parse.failed")
    {
        return res.status(400).json({
            statusCode: 400,
            code: codes.VALIDATION_ERROR,
            message: "Invalid JSON body"
        });
    } else if (err.type === "entity.too.large")
    {
        return res.status(413).json({
            statusCode: 413,
            code: codes.VALIDATION_ERROR,
            message: "Request body too large"
        });
    }

    return res.status(500).json({
        statusCode: 500,
        code: codes.INTERNAL,
        message: "Internal server error"
    });
}

function notFoundMiddleware(req, res, next) {
    next(new AppError('Route not found', 404, codes.NOT_FOUND));
}

module.exports = {errorMiddleware, notFoundMiddleware};