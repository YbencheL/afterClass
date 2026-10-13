const jwtServices = require('./../services/jwt.service');
const AppError = require('./../utils/AppError');
const prisma = require('./../db');
const codes = require('./../utils/errorCodes')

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
        if (req.user.deleted_at)
            throw new AppError('user has been deleted', 401, codes.UNAUTHORIZED)
        if (!req.user)
            throw new AppError('user is banned', 401, codes.UNAUTHORIZED);
        next();
    } catch (error) {
        next(error);
    }
}

module.exports = { requireAuth };