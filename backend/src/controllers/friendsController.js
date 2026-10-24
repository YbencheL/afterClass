import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import clock from '../utils/clock.js';
import prisma from './../db.js';
import {PublicUser} from './../services/userService.js';

const addFriendController = catchAsync(async function(req, res) {
    if (req.user.id === req.params.userId)
        throw new AppError('cant be a friend with your self', 400);
    const friend = await prisma.user.findUnique({
        where: {
            id: req.params.userId
        }
    })
    if (!friend || friend.deleted_at)
        throw new AppError('user not found', 404);

    try {
        await prisma.friendship.create({
            data: {
                user_id: req.user.id,
                friend_id: friend.id,
                created_at: clock()
            }
        })
    } catch (error) {
        if (error.code !== 'P2002')
            throw error;
    }
    res.status(200).json({
        status: "success",
        message: "friendship created"
    });
});

const DeleteFirendController = catchAsync(async function(req, res) {
    if (req.user.id === req.params.userId)
        throw new AppError('cant be a friend with your self', 400);

    try {
        await prisma.friendship.delete({
            where: {
                user_id_friend_id: {
                    user_id: req.user.id,
                    friend_id: req.params.userId
                }
            }
        });
    } catch (error) {
        if (error.code !== 'P2025')
            throw error;
    }

    res.status(202).json({
        status: "success",
        message: "removed friend form friends list"
    })
});

const friendsController = catchAsync(async function(req, res) {
    
    if (!req.user || req.user.deleted_at)
        throw new AppError('user not found', 404);
    
    const friends = await prisma.friendship.findMany({
        where: { 
            user_id: req.user.id
        },
        include: {
            friend: true
        }
    });

    const myFriends = friends.map(row => ({...PublicUser(row.friend), is_online: false}));

    res.status(200).json({
        status: 'success',
        data: myFriends
    })
});

export {
    addFriendController,
    DeleteFirendController,
    friendsController
}