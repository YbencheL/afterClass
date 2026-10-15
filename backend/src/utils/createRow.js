const GdprNotification = require('../dto/gdprfunctionDto');

const createNotification = async function(tx, type, eventId, userId) {
    const row = await tx.notification.create({
        data: {
            user_id: userId,
            event_id: eventId,
            type: type
        },
        include: { event: { select: { title: true } } }
    });
    return GdprNotification(row);
};

module.exports = createNotification;