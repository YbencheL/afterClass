import AppError from '../utils/AppError.js';
import { refreshTokenRow } from './../services/authService.js';
import { 
    generateToken,
    setAuthCookies
} from '../services/jwtService.js';
import catchAsync from '../utils/catchAsync.js';
import { 
    SafeUser,
    PublicUser
} from '../services/userService.js';
import { generatedUserName } from '../utils/generatedNameNum.js';
import { generateSecret, generateQRCode, verifyCode } from './../services/twoFactorService.js';
import prisma from '../db.js';
import clock from './../utils/clock.js';
import {verifyPendingToken} from './../services/jwtService.js';
import codes from '../utils/errorCodes.js';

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

    const { accessToken, refreshToken } = generateToken(user.id, user.email);
    setAuthCookies(res, { accessToken, refreshToken });
    await refreshTokenRow(refreshToken, user.id, prisma);
    res.status(200).json(SafeUser(user));
});

const generate2Fa = catchAsync(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (user.two_fa_enabled)
        throw new AppError("2FA already enabled", 409, codes.CONFLICT);
    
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
    const pendingToken = req.body.pendingToken;
    const code = req.body.code;
    const userId = verifyPendingToken(pendingToken);

    const user = await prisma.user.findUnique({where: { id: userId }});
    if (!user || user.deleted_at || !user.two_fa_enabled || !user.two_fa_secret)
        throw new AppError('Invalid code or session', 401);

    const isValid = verifyCode(user.two_fa_secret, code);
    if (isValid)
    {
        const { accessToken, refreshToken } = generateToken(userId);
        setAuthCookies(res, { accessToken, refreshToken });
        await refreshTokenRow(refreshToken, userId, prisma);
        res.status(200).json(SafeUser(user));
    } else
        throw new AppError("Wrong 2FA code", 401);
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

export { 
    authGoogle,
    callbackGoogle,
    generate2Fa,
    verifyQrcode,
    verify2Fa,
    disable2Fa,
    findingUser
};
