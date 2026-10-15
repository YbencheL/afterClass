const createNotification = require('../utils/createRow');

exports.applied = async (tx, eventId, userId) => {
    createNotification(tx, 'applied', eventId, userId);
}

exports.withdrawn = async (tx, eventId, userId) => {
    createNotification(tx, 'withdraw', eventId, userId);
}

exports.accepted = async (tx, eventId, userId) => {
    createNotification(tx, 'accepted', eventId, userId);
}

exports.rejected = async (tx, eventId, userId) => {
    createNotification(tx, 'rejected', eventId, userId);
}

exports.locked = async (tx, eventId, userId) => {
    createNotification(tx, 'locked', eventId, userId);
}

exports.cancelled = async (tx, eventId, userId) => {
    createNotification(tx, 'cancelled', eventId, userId);
}

exports.edited = async (tx, eventId, userId) => {
    createNotification(tx, 'edited', eventId, userId);
}

exports.kicked = async (tx, eventId, userId) => {
    createNotification(tx, 'kicked', eventId, userId);
}
