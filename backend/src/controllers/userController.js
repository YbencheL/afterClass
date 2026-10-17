const AppError = require('../utils/AppError');
const { refreshTokenRow } = require('./../services/authService.js');
const jwtServices = require('../services/jwtService.js');
const catchAsync = require('../utils/catchAsync');
const { SafeUser,
        PublicUser
} = require('../services/userService');
const { generatedUserName } = require('../utils/generatedNameNum');
const { generateSecret, generateQRCode, verifyCode } = require('./../services/twoFactorService')
const prisma = require('../db');
const clock = require('./../utils/clock.js');

const authGoogle = catchAsync(async function(request, accessToken, refreshToken, profile, done) {
    const user = await prisma.user.findUnique({
        where: {
            email: profile.emails[0].value
        },
    });

    if(user)
        return done(null, user);

    const newuser = await prisma.user.create({
        data: {
            username: generatedUserName(),
            email: profile.emails[0].value,
            display_name: profile.displayName,
            oauth_provider: profile.provider, 
            oauth_id: profile.id,
            created_at: clock()
        },
        select: {
            id: true,
            username: true,
            email: true,
            display_name: true,
            oauth_provider: true,
            created_at: true
        }
    });
    done(null, newuser);
});

const callbackGoogle = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    const { accessToken, refreshToken } = jwtServices.generateToken(user.id, user.email);
    jwtServices.setAuthCookies(res, { accessToken, refreshToken });
    await refreshTokenRow(refreshToken, user.id, prisma);
    res.status(200).json(SafeUser(user));
});

const generate2Fa = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const qrCodeObj = generateSecret(user.username);

    const qrcodeUrl = await generateQRCode(qrCodeObj.otpauthUrl);
    
    await prisma.user.update({
        where: { id: user.id },
        data: { two_fa_secret: qrCodeObj.secretBase32 }
    });

    res.status(200).json({
        status: 'success',
        qrCode: qrcodeUrl
    })
});

const verifyQrcode = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({where: { id: req.user.id }});
    const isValid = verifyCode(user.two_fa_secret, req.body.code);
    if (isValid)
    {
        await prisma.user.update({
            where: { id: user.id },
            data: { two_fa_enabled: true }
        })
    }else
        throw new AppError('Wrong 2FA code', 400);

    res.status(200).json({
        status: 'success',
        message: "2FA has been set successfully"
    });
});

const verify2Fa = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({
        where: {
            email: req.body.email
        },
    });

    if (!user)
        throw new AppError("Bad email or password", 401);

    if (!user.two_fa_enabled)
        throw new AppError("user does not have 2FA enabled", 400);

    const isValid = verifyCode(user.two_fa_secret, req.body.code);
    if (isValid)
    {
        const { accessToken, refreshToken } = jwtServices.generateToken(user.id, user.email);
        jwtServices.setAuthCookies(res, { accessToken, refreshToken });
        await refreshTokenRow(refreshToken, user.id, prisma);
        res.status(200).json(SafeUser(user));
    } else
        throw new AppError("Wrong 2FA code", 400);
});

const disable2Fa = catchAsync(async function(req, res) {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const isValid = verifyCode(user.two_fa_secret, req.body.code);

    if (isValid)
    {
        await prisma.user.update({
            where: { id: user.id },
            data: { 
                two_fa_enabled: false,
                two_fa_secret: null
             }
        });
        res.status(200).json({
            status: 'success',
            message: "2FA disabled"
        })
    }else
        throw new AppError("Wrong 2FA code", 400);
});

const findingUser = catchAsync(async function(req, res) {
    const userName = req.params.username;

    const user = await prisma.user.findUnique({
        where: { username: userName }
    });

    if (!user)
        throw new AppError('no such username', 404);

    res.status(200).json({
        status: 'success',
        data: PublicUser(user)
    })
});

module.exports = { 
    authGoogle,
    callbackGoogle,
    generate2Fa,
    verifyQrcode,
    verify2Fa,
    disable2Fa,
    findingUser
};
