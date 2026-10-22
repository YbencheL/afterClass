import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import clock from '../utils/clock.js';
import prisma from './../db.js';

const friendsController = catchAsync(async function(req, res) {
    const friend = await prisma.user.findUnique({
        where: {
            id: req.params.id
        }
    })
    if (friend.deleted_at)
        throw new AppError('user not found', 404);
    if (req.user.id === friend.id)
        throw new AppError('cant be a friend with your self', 400);

    await prisma.friendship.create({
        data: {
            user_id: req.user.id,
            friend_id: friend.id,
            created_at: clock()
        }
    })
    res.status(201).json({
        status: "success",
        message: "friendship created"
    });
});

export {
    friendsController
}