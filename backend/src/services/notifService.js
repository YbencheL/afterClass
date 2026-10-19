import createNotification from '../utils/createRow.js';

const applied = async (tx, eventId, userId) => {
    createNotification(tx, 'applied', eventId, userId);
}

const withdrawn = async (tx, eventId, userId) => {
    createNotification(tx, 'withdraw', eventId, userId);
}

const accepted = async (tx, eventId, userId) => {
    createNotification(tx, 'accepted', eventId, userId);
}

const rejected = async (tx, eventId, userId) => {
    createNotification(tx, 'rejected', eventId, userId);
}

const locked = async (tx, eventId, userId) => {
    createNotification(tx, 'locked', eventId, userId);
}

const cancelled = async (tx, eventId, userId) => {
    createNotification(tx, 'cancelled', eventId, userId);
}

const edited = async (tx, eventId, userId) => {
    createNotification(tx, 'edited', eventId, userId);
}

const kicked = async (tx, eventId, userId) => {
    createNotification(tx, 'kicked', eventId, userId);
}

export { applied, withdrawn, accepted, rejected, locked, cancelled, edited, kicked };