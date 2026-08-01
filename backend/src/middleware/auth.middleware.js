const jwtServices = require('./../services/jwt.service');
const catchAsync = require('./../utils/catchAsync');
const AppError = require('./../utils/AppError');
const prisma = require('./../db');
const crypto = require('crypto');

async function requireAuth(req, res, next) {
    try {
        const accessToken = req.cookies.accessToken;

        if (!accessToken)
            throw new AppError('no accesToken found', 401);
        
        const payload = jwtServices.verifyAccessToken(accessToken);

        console.log(payload);

        req.user = await prisma.user.findUnique({
            where: {
                id: payload.userId
            }
        });

        if (!req.user)
            throw new AppError('user is banned/deleted', 401);

        next();
    } catch (error) {
        next(error);
    }
}

module.exports = requireAuth;