import {GdprNotification} from '../dto/gdprfunctionsDto.js';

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

export default createNotification;