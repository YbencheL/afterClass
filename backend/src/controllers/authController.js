import AppError from '../utils/AppError.js';
import {
    generateToken,
    verifyRefreshToken,
    setAuthCookies,
    clearTokenCookie,   
    generatePendingToken
} from '../services/jwtService.js';
import catchAsync from '../utils/catchAsync.js';
import { SafeUser,
        pickAllowedFields,
} from '../services/userService.js';
import { refreshTokenRow, deleteRefreshTokenRow } from './../services/authService.js';
import prisma from '../db.js';
import bcrypt from 'bcrypt';
import clock from './../utils/clock.js';
import {hashToken} from './../services/authService.js';
import {runTransaction} from './../utils/transaction.js';
import {generatedUserName} from './../utils/generatedNameNum.js';

const registerController = catchAsync(async function (req, res) {
        const user = await prisma.user.findMany({
            where: {
                OR: [
                    { username: req.body.username },
                    { email: req.body.email },
                ],
            },
        });

        if(user.length !== 0)
            throw new AppError('username or password already exists', 409);

        const hashedPassword = await bcrypt.hash(req.body.password, 10);

        const newuser = await prisma.user.create({
            data: {
                username: req.body.username,
                email: req.body.email,
                password_hash: hashedPassword,
                display_name: req.body.display_name,
                created_at: clock()
            },
            select: {
                id: true,
                username: true,
                email: true,
                display_name: true,
                created_at: true
            }
        });

        res.status(201).json({
            status: "success",
            message: "user has been created successfully",
            data: {
                user: newuser 
            }
        });
});

const loginController = catchAsync( async function (req, res) {

    const user = await prisma.user.findUnique({
        where: {
            email: req.body.email
        },
    });
    
    if (!user || user.deleted_at || !user.password_hash)
        throw new AppError('Bad email or password', 401);

    const isMatch = await bcrypt.compare(req.body.password, user.password_hash);
    if (!isMatch)
        throw new AppError('Bad email or password', 401);

    
    if (user.two_fa_enabled)
    {
        const pendToken = generatePendingToken(user.id);
        return res.status(200).json({ two_fa_enabled: true, pendingToken: pendToken });
    }

    const { accessToken, refreshToken } = generateToken(user.id, user.email);
    setAuthCookies(res, { accessToken, refreshToken });
    await refreshTokenRow(refreshToken, user.id, prisma);
    res.status(200).json(SafeUser(user));
});

const refreshController = catchAsync(async function (req, res) {
    const rawRefreshToken = req.signedCookies.refreshToken;
    
    if (!rawRefreshToken)
        throw new AppError('no refreshToken found', 401);

    const payload = verifyRefreshToken(rawRefreshToken);
 
    const hashedToken = hashToken(rawRefreshToken);
    const storedToken = await prisma.refreshToken.findUnique({
        where: {
            token_hash: hashedToken
        }
    });

    if (!storedToken)
        throw new AppError('invalid or expired session', 401);

    req.user = await prisma.user.findUnique({
        where: {
            id: payload.userId
        }
    });

    if (!req.user || req.user.deleted_at)
        throw new AppError('invalid or expired session', 401);

    clearTokenCookie(req, res);
    const { accessToken, refreshToken } = generateToken(req.user.id, req.user.email);
    
    await runTransaction(async (tx) => {
        await deleteRefreshTokenRow(req.signedCookies.refreshToken, tx);
        await refreshTokenRow(refreshToken, req.user.id, tx);
    })
    setAuthCookies(res, { accessToken, refreshToken });
    res.status(200).json({message: 'token refreshed'});
});

const meController = function (req, res) {
    res.status(200).json({
        status: 'success',
        user: SafeUser(req.user)
    });
}

const logoutController = catchAsync( async function(req, res) {
    clearTokenCookie(req, res);
    await deleteRefreshTokenRow(req.signedCookies.refreshToken, prisma);
    res.status(201).json({
        status: "success",
        message: "Logged out successfully."
    })
});

const meUpdateInfo = catchAsync(async function(req, res) {
    const ALLOWED_UPDATE_FIELDS = [
        'username',
        'display_name',
        'avatar_url',
        'bio'
    ];

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);

    const newBody = pickAllowedFields(req.body, ALLOWED_UPDATE_FIELDS);
    
    if (newBody.username) {
        const findUserWithName = await prisma.user.findUnique({ where: { username: newBody.username }});
        if (findUserWithName && findUserWithName.id !== user.id)
            throw new AppError('username is taken', 409);
    }

    const updatedUser = await prisma.user.update({
        where : { id: user.id },
        data: newBody
    });

    res.status(200).json({
        status: 'success',
        data: SafeUser(updatedUser)
    })
});

const meUpdatePassword = catchAsync(async function(req, res) {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);
    if(!user.password_hash)
        throw new AppError('user doesn\'t have a password', 400)

    if (!req.body.new_password)
        throw new AppError('new_password field is empty', 400);
    
    const isMatch = await bcrypt.compare(req.body.current_password, user.password_hash);
    if (!isMatch)
        throw new AppError('wrong password', 401);

    const newMatch = await bcrypt.compare(req.body.new_password, user.password_hash);
    if (newMatch)
        throw new AppError('password already in use', 400);

    const new_password_hash = await bcrypt.hash(req.body.new_password, 10);

    await prisma.user.update({
        where: { id: user.id },
        data: {
            password_hash: new_password_hash
        }
    });

    const hashedToken = hashToken(req.signedCookies.refreshToken);
    const refreshToken = await prisma.refreshToken.findUnique({
        where: {
            token_hash: hashedToken
        }
    });

    await prisma.refreshToken.deleteMany({
        where: { 
            user_id: user.id,
            id: {
                not: refreshToken.id
            }
        }
    })

    res.status(200).json({
        status: 'success',
        message: 'password changed successfully (all other devices are now signedout)'
    })
});

const authGoogle = catchAsync(async function(request, accessToken, refreshToken, profile, done) {
    const user = await prisma.user.findUnique({
        where: {
            email: profile.emails[0].value
        },
    });

    if (user) {
        if (user.deleted_at) return done(null, false);              
        if (!profile.emails[0].verified) return done(null, false); 
        return done(null, user);
    }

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

    if (user.two_fa_enabled) {
        const token = generatePendingToken(user.id);
        return res.redirect(`${process.env.FRONTEND_URL}/api/users/2fa/validate?pendingToken=${token}`);
    }

    const { accessToken, refreshToken } = generateToken(user.id, user.email);
    setAuthCookies(res, { accessToken, refreshToken });
    await refreshTokenRow(refreshToken, user.id, prisma);
    res.redirect(process.env.FRONTEND_URL);
});

export { 
    registerController,
    loginController,
    refreshController,
    meController,
    logoutController,
    meUpdateInfo,
    meUpdatePassword,
    callbackGoogle,
    authGoogle
};
