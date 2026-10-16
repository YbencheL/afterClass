const crypto = require('crypto');

hashToken = function(Token) {
    return crypto.createHash('sha256').update(Token).digest('hex');
}

generateToken = (userId, email) => {
    if (!userId || !email)
        throw new AppError("missing value", 400);
    const payload = {
        userId: userId,
        email: email,
    };

    const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {expiresIn: '15m' });
    const refreshToken = jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, { expiresIn: '7d' });

    return { accessToken, refreshToken }
}

setAuthCookies = async (res, userId, tokens) => {
    const { accessToken, refreshToken } = tokens;

    const isProd = process.env.NODE_ENV === 'production';

    res.cookie('accessToken', accessToken, {
        httpOnly: true,
        signed: true,
        secure: isProd,
        sameSite: 'lax',
        maxAge: 15 * 60 * 1000
    });
    
    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        signed: true,
        secure: isProd,
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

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
};

Session = async (res, userId, tokens, email) => {
    await setAuthCookies(res, userId, tokens);
    generateToken(userId, email);
}

module.exports = {
    setAuthCookies,
    generateToken,
    hashToken
}
