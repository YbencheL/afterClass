import AppError from '../utils/AppError.js';
import { refreshTokenRow } from './../services/authService.js';
import { 
    generateToken,
    setAuthCookies
} from '../services/jwtService.js';
import catchAsync from '../utils/catchAsync.js';
import { 
    SafeUser,
    PublicUser,
    rateLimiter
} from '../services/userService.js';
import { generateSecret, generateQRCode, verifyCode } from './../services/twoFactorService.js';
import prisma from '../db.js';
import {verifyPendingToken} from './../services/jwtService.js';

const generate2Fa = catchAsync(async (req, res) => {

    const qrCodeObj = generateSecret(req.user.username);

    const qrcodeUrl = await generateQRCode(qrCodeObj.otpauthUrl);
    
    await prisma.user.update({
        where: { id: req.user.id },
        data: { two_fa_secret: qrCodeObj.secretBase32 }
    });

    res.status(200).json({
        status: 'success',
        qrCode: qrcodeUrl
    })
});

const verifyQrcode = catchAsync(async (req, res) => {
    const isValid = verifyCode(req.user.two_fa_secret, req.body.code);
    if (isValid)
    {
        await prisma.user.update({
            where: { id: req.user.id },
            data: { two_fa_enabled: true }
        })
    }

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
        await rateLimiter.delete(userId);
        const { accessToken, refreshToken } = generateToken(userId);
        await refreshTokenRow(refreshToken, userId, prisma);
        setAuthCookies(res, { accessToken, refreshToken });
        res.status(200).json(SafeUser(user));
    } else
    {
        try {
            await rateLimiter.consume(userId, 1);
        } catch (error) {
            throw new AppError('you\'ve exceeded the limit of 5 retrys go back after 5 mins', 401);
        }
        throw new AppError("Wrong 2FA code", 401);
    }
});

const disable2Fa = catchAsync(async function(req, res) {
    const isValid = verifyCode(req.user.two_fa_secret, req.body.code);

    if (isValid)
    {
        await rateLimiter.delete(userId);
        await prisma.user.update({
            where: { id: req.user.id },
            data: { 
                two_fa_enabled: false,
                two_fa_secret: null
            }
        });
        res.status(200).json({
            status: 'success',
            message: "2FA disabled"
        })
    }else {
        try {
            await rateLimiter.consume(userId, 1);
        } catch (error) {
            throw new AppError('you\'ve exceeded the limit of 5 retrys go back after 5 mins', 401);
        }
        throw new AppError("Wrong 2FA code", 401);
    }
});

const findingUser = catchAsync(async function(req, res) {
    const userName = req.params.username;

    const user = await prisma.user.findUnique({
        where: { username: userName }
    });

    if (!user || user.deleted_at)
        throw new AppError('no such username', 404);

    res.status(200).json({
        status: 'success',
        data: PublicUser(user)
    })
});

export { 
    generate2Fa,
    verifyQrcode,
    verify2Fa,
    disable2Fa,
    findingUser
};
