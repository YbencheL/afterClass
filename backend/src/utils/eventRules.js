export function isEventPast(event, currentTime) {
    return new Date(event.ends_at) <= currentTime;
}

export function isEventActive(event, currentTime) {
    return (event.status === 'open' || event.status === 'locked')
        && !isEventPast(event, currentTime);
}

export function areApplicionOpen(event, currentTime) {
    return event.status === 'open' && new Date(event.starts_at) > currentTime;
}

export function isApplicationActive(application , event, currentTime)
{
    return (application.status === 'pending' || application.status === 'accepted')
        && !isEventPast(event, currentTime);
}

export function doEventsOverlap(startA, endA, startB, endB) {
    return new Date(startA) < new Date(endB)
        && new Date(startB) < new Date(endA);  
}

export function isRatingWindowOpen(event, currentTime)
{
    // note that getTime is a method of Date class , return the time in milliseconds .
    const endTime = new Date(event.ends_at).getTime();

    const now = currentTime.getTime();

    const sevenDays = 7 * 24 * 60 * 60 * 1000;

    return now >= endTime && now < endTime + sevenDays;
}