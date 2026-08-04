const AppError = require('../utils/AppError');
const catchAsync = require('./../utils/catchAsync');
const prisma = require('./../db');
const bcrypt = require('bcrypt');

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

module.exports = { registerController };