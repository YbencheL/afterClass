import prisma from '../db.js';
import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import { 
    deleteUser,
    SafeUser
} from '../services/userService.js';
import { matchedData } from 'express-validator';

const adminController = catchAsync(async function(req, res) {
    const users = await prisma.user.findMany({
        where: {
            deleted_at: null
        }
    });

    const safeUsers = users.map(user => SafeUser(user));
    res.status(200).json({
        status: "success",
        data: {
            safeUsers
        }
    });
});

const userlistController = catchAsync(async function(req, res) {
    const user = await prisma.user.findUnique({
        where: {
            id: req.params.userId
        }
    });

    if (!user || user.deleted_at) {
        throw new AppError('User not found', 404);
    }
    const safeUser = SafeUser(user);
    res.status(200).json({
        status: "success",
        data: {
            safeUser
        }
    });
});

const deleteUserController = catchAsync(async function(req, res) {
    const { userId } = req.params;

    if (userId === req.user.id) {
        throw new AppError('You cannot delete your own account', 400);
    }

    const user = await prisma.user.findUnique({
        where: {
            id: userId
        }
    });

    if (!user || user.deleted_at) {
        throw new AppError('User not found', 404);
    }

    await deleteUser(user.id, user.avatar_url, req, res);

    res.status(202).json({
        status: "success",
        message: "User has been deleted successfully",
    });
    
});

const userEditController = catchAsync(async function(req, res) {
    const user = await prisma.user.findUnique({
        where: {
            id: req.params.userId
        }
    });

    if (!user || user.deleted_at) {
        throw new AppError('User not found', 404);
    }

    const Data = matchedData(req);
    if (Object.keys(Data).length === 0)
        throw new AppError('empty body', 400);
    try {
        const updatedUser = await prisma.user.update({
            where : { id: user.id },
            data: Data
        });
        res.status(200).json({
            status: 'success',
            data: SafeUser(updatedUser)
        })
    } catch (error) {
        if (error.code === 'P2002')
            throw new AppError('username taken', 409);
        else
            throw error;
    }
});

export { 
    adminController,
    deleteUserController,
    userlistController,
    userEditController
};