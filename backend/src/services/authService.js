const crypto = require('crypto');
const prisma = require('../db.js');
const AppError = require('../utils/AppError.js');

const hashToken = function(Token) {
    return crypto.createHash('sha256').update(Token).digest('hex');
}

const refreshTokenRow = async function(refreshToken, userId) {
    const hashedtoken = hashToken(refreshToken);

    try {
        await prisma.refreshToken.create({
            data: {
                user_id: userId,
                token_hash: hashedtoken,
                expires_at: new Date(Date.now() + 604800000)
            },
        });
    } catch (error) {
        throw new AppError('failed to store refresh token', 500);
    }
}

const deleteRefreshTokenRow = async function(refreshToken) {
    if (!refreshToken)
        return ;
    const hashedRefreshToken = hashToken(refreshToken);
    try {
        await prisma.refreshToken.deleteMany({
            where: {
                token_hash: hashedRefreshToken 
            }
        });
    } catch (error) {
        throw new AppError('failed to delete refresh token', 500);
    }
}

module.exports = {
    hashToken,
    refreshTokenRow,
    deleteRefreshTokenRow
}
