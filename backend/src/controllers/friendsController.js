import AppError from '../utils/AppError.js';
import catchAsync from '../utils/catchAsync.js';
import clock from '../utils/clock.js';
import prisma from './../db.js';

const friendsController = catchAsync(async function(req, res) {
    if (req.user.id === req.params.id)
        throw new AppError('cant be a friend with your self', 400);

    await prisma.friendship.create({
        data: {
            user_id: req.user.id,
            friend_id: req.params.id,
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