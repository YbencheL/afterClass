import createNotification from '../utils/createRow.js';

const applied = async (tx, eventId, userId) => {
    return await createNotification(tx, 'applied', eventId, userId);
}

const withdrawn = async (tx, eventId, userId) => {
    return await createNotification(tx, 'withdrawn', eventId, userId);
}

const accepted = async (tx, eventId, userId) => {
    return await createNotification(tx, 'accepted', eventId, userId);
}

const rejected = async (tx, eventId, userId) => {
    return await createNotification(tx, 'rejected', eventId, userId);
}

const locked = async (tx, eventId, userId) => {
    return await createNotification(tx, 'locked', eventId, userId);
}

const cancelled = async (tx, eventId, userId) => {
    return await createNotification(tx, 'cancelled', eventId, userId);
}

const edited = async (tx, eventId, userId) => {
    return await createNotification(tx, 'edited', eventId, userId);
}

const kicked = async (tx, eventId, userId) => {
    return await createNotification(tx, 'kicked', eventId, userId);
}

const invited = async (tx, eventId, userId) => {
    return await createNotification(tx, 'invited', eventId, userId);
}

const waitlistPromoted = async (tx, eventId, userId) => {
    return await createNotification(tx, 'waitlist_promoted', eventId, userId);
}

export { 
    applied, 
    withdrawn, 
    accepted, 
    rejected, 
    locked, 
    cancelled, 
    edited, 
    kicked,
    invited,
    waitlistPromoted
};