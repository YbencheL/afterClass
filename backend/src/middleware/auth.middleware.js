const jwtServices = require('./../services/jwt.service');
const catchAsync = require('./../utils/catchAsync');

function authenticateToken(req, res, next) {
    try {
        const accessToken = req.cookies.accessToken;
        req.user = jwtServices.verifyAccessToken(accessToken);
        next();
    } catch (error) {
        next(error);
    }
}

module.exports = authenticateToken;