const AppError = require('../utils/AppError');
const crypto = require('crypto');
const jwtServices = require('../services/jwt.service');
const catchAsync = require('../utils/catchAsync');
const { SafeUser,
        PublicUser,
        pickAllowedFields,
        gdprProfile,
        gdprProduct,
        gdprReviewReceived,
        gdprReviewGiven,
        gdprPurchase,
        gdprFollowers,
        gdprFollowing,
        gdprNotification
} = require('../services/userService');
const { generatedUserName,
        generatedNumbers
} = require('./../utils/generatedUserName');
const { generateSecret, generateQRCode, verifyCode } = require('./../services/twoFactorService')
const prisma = require('../db');
const bcrypt = require('bcrypt');
const { raw } = require('@prisma/client/runtime/client');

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
                created_at: new Date(Date.now())
            },
            select: {
                id: true,
                username: true,
                email: true,
                display_name: true,
                is_seller: true,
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
    const rawRefreshToken = req.cookies.refreshToken;
    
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
            created_at: new Date(Date.now())
        },
        select: {
            id: true,
            username: true,
            email: true,
            display_name: true,
            is_seller: true,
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

const exportController = catchAsync(async function(req, res) {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);

    let userInfo = gdprProfile(user);
    let productInfo = [];

    if (user.is_seller)
    {
        const product = await prisma.product.findMany(
            { where: { seller_id: user.id } },
        )
        productInfo = product.map(gdprProduct);
    }

    const reviewsGiven = await prisma.review.findMany({
        where: { purchase: { buyer_id: user.id } },
        include: {
            purchase: {
                include: {
                    product: { include: { seller: true } },
                    buyer: true
                }
            }
        }
    });

    const reviewsGivenInfo = reviewsGiven.map(gdprReviewGiven);

    const reviewsReceived = await prisma.review.findMany({
        where: { purchase: { product: { seller_id: user.id } } },
        include: {
            purchase: {
                include: {
                    product: { include: { seller: true } },
                    buyer: true
                }
            }
        }
    });

    const reviewsReceivedInfo = reviewsReceived.map(gdprReviewReceived);

    const purchases = await prisma.purchase.findMany({
        where: { buyer_id: user.id },
        include: {
            product: true
        }
    }); 

    const purchasesInfo = purchases.map(gdprPurchase);

    const following = await prisma.follow.findMany({
        where: {follower_id: user.id },
        include: {
            seller: true
        }
    });

    const followingInfo = following.map(gdprFollowing);

    const follower = await prisma.follow.findMany({
        where: {seller_id: user.id },
        include: {
            follower: true
        }
    });

    const followerInfo = follower.map(gdprFollowers);

    const notification = await prisma.notification.findMany({
        where: { user_id: user.id },
        include: {
            user: true
        }
    });

    const notificationInfo = notification.map(gdprNotification);

    res.status(200).json({
        userInfo,
        productInfo,
        reviewsGivenInfo,
        reviewsReceivedInfo,
        purchasesInfo,
        followerInfo,
        followingInfo,
        notificationInfo
    });

});

const deleteController = catchAsync(async function(req, res) {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user)
        throw new AppError('user not found', 404);

    const deletedUsername = "deleted_user_" + generatedNumbers();
    const deletedEmail = "deleted_email_" + generatedNumbers();
    await prisma.$transaction([
        prisma.user.update({
            where: {id: user.id },
            data: {
                username: deletedUsername,
                email: deletedEmail,
                password_hash: null,
                display_name: deletedUsername,
                avatar_url: null,
                bio: null,
                is_seller: false,
                oauth_provider: null,
                oauth_id: null,
                two_fa_secret: null,
                two_fa_enabled: false,
                deletion_requested_at: new Date(Date.now()),
                status: 'deleted'
            }
        }),

        prisma.follow.deleteMany({
            where: {
                OR: [
                    { follower_id: user.id },
                    { seller_id: user.id }
                ]
            }
        }),

        prisma.notification.deleteMany({
            where: { user_id: user.id }
        })
    ]);

    jwtServices.clearTokenCookie(req, res);
    
    res.status(202).json({
        status: "success",
        message: "Account has been deleted successfully"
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
