const AppError = require('../utils/AppError');
const crypto = require('crypto');
const jwtServices = require('../services/jwt.service');
const catchAsync = require('../utils/catchAsync');
const { SafeUser,
        PublicUser,
        pickAllowedFields,
} = require('../services/userService');
const { generatedUserName,
        generatedNumbers
} = require('../utils/generatedNameNum');
const { generateSecret, generateQRCode, verifyCode } = require('./../services/twoFactorService')
const prisma = require('../db');
const bcrypt = require('bcrypt');
const {
    GdprExport,
    GdprDeletedUserData
} = require('./../dto/gdprfunctionDto')
const {runTransaction, lockRow} = require('./../utils/transaction')
const now = require('./../utils/clock')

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
            throw new AppError('user already exists', 409);

        const hashedPassword = await bcrypt.hash(req.body.password, 10);

        const newuser = await prisma.user.create({
            data: {
                username: req.body.username,
                email: req.body.email,
                password_hash: hashedPassword,
                display_name: req.body.display_name,
                created_at: now()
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
    
    if (!user)
        throw new AppError('Bad email or password', 401);

    const isMatch = await bcrypt.compare(req.body.password, user.password_hash);
    if (!isMatch)
        throw new AppError('Bad email or password', 401);

    if (user.two_fa_enabled)
        return res.status(200).json({ two_fa_enabled: true, email: user.email });

    const { accessToken, refreshToken } = jwtServices.generateToken(user.id, user.email);
    await jwtServices.setAuthCookies(res, user.id, { accessToken, refreshToken });
    res.status(200).json(SafeUser(user));
});

const refreshController = catchAsync(async function (req, res) {
    const rawRefreshToken = req.signedCookies.refreshToken;
    
    if (!rawRefreshToken)
        throw new AppError('no refreshToken found', 401);

    const payload = jwtServices.verifyRefreshToken(rawRefreshToken);
 
    const hashedToken = crypto.createHash('sha256').update(rawRefreshToken).digest('hex');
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

    if (!req.user)
        throw new AppError('invalid or expired session', 401);

    jwtServices.clearTokenCookie(req, res);

    const { accessToken, refreshToken } = jwtServices.generateToken(req.user.id, req.user.email);
    await jwtServices.setAuthCookies(res, req.user.id, { accessToken, refreshToken });
    res.status(200).json({message: 'token refreshed'});
});

const meController = function (req, res) {
    res.status(200).json({
        status: 'success',
        user: SafeUser(req.user)
    });
}

const logoutController = catchAsync( async function(req, res) {
    await jwtServices.clearTokenCookie(req, res);
    res.status(201).json({
        status: "success",
        message: "Logged out successfully."
    })
});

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
            created_at: clock.now()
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
    await jwtServices.setAuthCookies(res, user.id, { accessToken, refreshToken });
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
        await jwtServices.setAuthCookies(res, user.id, { accessToken, refreshToken });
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

    res.status(200).json({
        status: 'success',
        message: 'password changed successfully'
    })
});

const deleteController = catchAsync(async function(req, res) {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);

    await runTransaction(async (tx) => {
        await lockRow(tx, 'users', user.id)
        await tx.user.update({
            where: {id: user.id },
            data: GdprDeletedUserData(generatedNumbers(), now())
        });

        await tx.friendship.deleteMany({
            where: {
                OR: [
                    { user_id: user.id },
                    { friend_id: user.id }
                ]
            }
        });

        await tx.notification.deleteMany({ where: { user_id: user.id }});

        await tx.refreshToken.deleteMany({ where: { user_id: user.id } });

        await tx.event.updateMany({ 
            where: {
                creator_id: user.id,
                status: 'open'
            },
            data: {
                status: 'cancelled'
            }
        });

    });

    jwtServices.clearTokenCookie(req, res);
    
    res.status(202).json({
        status: "success",
        message: "Account has been deleted successfully",
    });
});

const exportController = catchAsync(async function(req, res) {
    
    const data = await prisma.user.findUnique({ where: { id: req.user.id } ,
        include: { 
            events: true,
            applications: true,
            messages: true,
            ratings: true,
            friendships: true,
            notifications: { include: {event: { select: { title: true } } } }
        }
    });
    if (!data)
        throw new AppError('user not found', 404);

    res.status(200).json({
        data: GdprExport(data)
    });

});

module.exports = { registerController,
                    loginController,
                    refreshController,
                    meController,
                    logoutController,
                    authGoogle,
                    callbackGoogle,
                    generate2Fa,
                    verifyQrcode,
                    verify2Fa,
                    disable2Fa,
                    findingUser,
                    meUpdateInfo,
                    meUpdatePassword,
                    exportController,
                    deleteController
};
