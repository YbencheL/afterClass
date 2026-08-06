const AppError = require('../utils/AppError');
const jwtServices = require('../services/jwt.service');
const catchAsync = require('../utils/catchAsync');
const toSafeUser = require('../services/userService');
const { generatedUserName } = require('./../utils/generatedUserName');
const prisma = require('../db');
const bcrypt = require('bcrypt');
const { use } = require('react');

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
        res.status(200).json({ two_fa_enabled: true, email: user.email });

    const { accessToken, refreshToken } = jwtServices.generateToken(user.id, user.email);
    await jwtServices.setAuthCookies(res, user.id, { accessToken, refreshToken });
    res.status(200).json(toSafeUser(user));
});

const meController = function (req, res) {
    res.status(200).json({
        status: 'success',
        user: toSafeUser(req.user)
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
        done(null,newuser);
});

module.exports = { registerController,
                    loginController,
                    meController,
                    logoutController,
                    authGoogle
};
