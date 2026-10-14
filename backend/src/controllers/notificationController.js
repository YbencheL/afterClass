const prisma = require('../db');
const catchAsync = require('../utils/catchAsync');
const codes = require('../utils/errorCodes');

const notificationsController = catchAsync(async (req, res) => {
    const notifications = await prisma.notification.findMany({
        take: 50,
        orderBy: { created_at: 'desc' },
        where: { user_id: req.user.id }
    })

    res.status(200).json({
        status: "success",
        data: notifications
    });
});

module.exports = notificationsController;