const jwtServices = require('./../services/jwt.service');
const AppError = require('./../utils/AppError');
const { validationResult } = require('express-validator');
const prisma = require('./../db');

async function requireAuth(req, res, next) {
    try {
        const accessToken = req.cookies.accessToken;

        if (!accessToken)
            throw new AppError('no accesToken found', 401);
        
        const payload = jwtServices.verifyAccessToken(accessToken);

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

function requireSeller(req, res, next) {
    try {
        if (req.user.is_seller) 
            next();
        else
            throw new AppError('You dont have permissions for this action', 403);
    } catch (error) {
        next(error);
    }
}

function validate(req, res, next) {
    try {
        const errors = validationResult(req);
        const msgErrors = errors.array().map(el => el.msg).join(', ');
        if (!errors.isEmpty())
            throw new AppError(msgErrors, 400);
        next();
    } catch (error) {
        next(error);
    }
}

module.exports = { requireAuth, requireSeller, validate };