import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import { 
    SafeUser,
    PublicUser,
    twoFaRateLimiter
} from '../services/userService.js';
import { generateSecret, generateQRCode, verifyCode } from './../services/twoFactorService.js';
import prisma from '../db.js';
import {
    creatingTokens,
    verifyPendingToken
} from './../services/jwtService.js';
import { twoFaFailLimit } from './../utils/failLimit.js';
import { getUserReputation } from '../services/featureService.js';
import { getFriendshipStatusMap } from './friendsController.js';
import { isOnline } from '../realtime/connectionRegistry.js';

const generate2Fa = catchAsync(async (req, res) => {

    if (req.user.two_fa_enabled)
        throw new AppError('2FA already enabled', 409);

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
    if (req.user.two_fa_enabled)
        throw new AppError('2FA already enabled', 409);
    if (!req.user.two_fa_secret)
        throw new AppError('2FA secret is not found', 400);
    const isValid = verifyCode(req.user.two_fa_secret, req.body.code);
    if (isValid)
    {
        await prisma.user.update({
            where: { id: req.user.id },
            data: { two_fa_enabled: true }
        })
    }else
        throw new AppError('Wrong 2FA code', 409);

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

    await twoFaFailLimit(userId);
    const isValid = verifyCode(user.two_fa_secret, code);
    if (isValid)
    {
        await twoFaRateLimiter.delete(userId);
        await creatingTokens(user, prisma, res);
        res.status(200).json(SafeUser(user));
    } else
        throw new AppError('Wrong 2FA code', 401);
});

const disable2Fa = catchAsync(async function(req, res) {
    if (!req.user.two_fa_enabled)
        throw new AppError('2FA is not enabled', 409);
    if (!req.user.two_fa_secret)
        throw new AppError('2FA secret is not found', 400);
    const userId = req.user.id;
    await twoFaFailLimit(userId);
    const isValid = verifyCode(req.user.two_fa_secret, req.body.code);

    if (isValid)
    {
        await twoFaRateLimiter.delete(userId);
        await prisma.user.update({
            where: { id: userId },
            data: { 
                two_fa_enabled: false,
                two_fa_secret: null
            }
        });
        res.status(200).json({
            status: 'success',
            message: "2FA disabled"
        })
    } else
        throw new AppError('Wrong 2FA code', 401);
});

const searchUsers = catchAsync(async function(req, res) {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    if (!query) {
        res.status(200).json({
            status: 'success',
            data: [],
        });
        return;
    }

    const users = await prisma.user.findMany({
        where: {
            deleted_at: null,
            id: { not: req.user.id },
            OR: [
                { username: { contains: query, mode: 'insensitive' } },
                { display_name: { contains: query, mode: 'insensitive' } },
            ],
        },
        orderBy: [{ username: 'asc' }],
        take: 15,
    });

    const statusMap = await getFriendshipStatusMap(
        req.user.id,
        users.map((u) => u.id),
    );

    res.status(200).json({
        status: 'success',
        data: users.map((u) => ({
            ...PublicUser(u),
            friendship_status: statusMap.get(u.id) ?? 'none',
            is_online: isOnline(u.id),
        })),
    });
});

const findingUser = catchAsync(async function(req, res) {
    const userName = req.params.username;

    const user = await prisma.user.findUnique({
        where: { username: userName }
    });

    if (!user || user.deleted_at)
        throw new AppError('no such username', 404);

    const [reputation, statusMap] = await Promise.all([
        getUserReputation(user.id),
        user.id === req.user.id
            ? Promise.resolve(new Map())
            : getFriendshipStatusMap(req.user.id, [user.id]),
    ]);

    res.status(200).json({
        status: 'success',
        data: {
            ...PublicUser(user),
            is_online: isOnline(user.id),
            friendship_status:
                user.id === req.user.id ? 'self' : (statusMap.get(user.id) ?? 'none'),
            stats: reputation.stats,
            badges: reputation.badges,
        }
    })
});

export { 
    generate2Fa,
    verifyQrcode,
    verify2Fa,
    disable2Fa,
    searchUsers,
    findingUser
};
