const jwtServices = require('./../services/jwt.service');
const AppError = require('./../utils/AppError');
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

module.exports = { requireAuth, requireSeller, validate };