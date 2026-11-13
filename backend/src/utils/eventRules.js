//  * Check whether an event has finished
// Problem: Imagine a football event:
// - Starts at 15:00
// - Ends at 17:00
// - Current time is 18:00

export function isEventPast(event, currentTime) {
    return new Date(event.ends_at) <= currentTime;
}

// * Is an event active?
// Problem: We need to know whether an event is still active.
// According to our project rules, an event is active when:
// - Its status is open or locked.
// - Its ending time has not passed.

export function isEventActive(event, currentTime) {
    return (event.status === 'open' || event.status === 'locked')
        && !isEventPast(event, currentTime);
}

//  * Can users apply to an event?
// Problem: Imagine a football event that starts at 15:00.
// - At 14:00, users can apply.
// - At 15:00, applications close.
// - If the event is locked or cancelled, users cannot apply.

export function areApplicionOpen(event, currentTime) {
    return event.status === 'open' && new Date(event.starts_at) > currentTime;
}

//  * Is a user's application active?
// Problem: A user applies to a football event.
// Their application has a status:
// - pending — waiting for the creator's decision.
// - accepted — the creator accepted them.
// - rejected — the creator refused them.
// - withdrawn — the user cancelled their application.

export function isApplicationActive(application , event, currentTime)
{
    return (application.status === 'pending' || application.status === 'accepted')
        && !isEventPast(event, currentTime);
}

//  * Check whether two events overlap
// Problem: Our project must prevent scheduling conflicts.
// Imagine a user has two events:
// - Event A: 14:00 → 16:00
// - Event B: 15:00 → 17:00
// These events overlap because they share time between 15:00 and 16:00.
// But if Event B starts exactly at 16:00, they do not overlap.

export function doEventsOverlap(startA, endA, startB, endB) {
    return new Date(startA) < new Date(endB)
        && new Date(startB) < new Date(endA);  
}

//  * Is the rating window open?
// Problem: After a football event finishes, accepted participants can rate it.
// According to our project:
// - Before the event ends → Cannot rate.
// - After the event ends → Can rate.
// - After 7 days → Cannot rate anymore.

export function isRatingWindowOpen(event, currentTime)
{
    // note that getTime is a method of Date class , return the time in milliseconds .
    const endTime = new Date(event.ends_at).getTime();

    const now = currentTime.getTime();

    const sevenDays = 7 * 24 * 60 * 60 * 1000;

    return now >= endTime && now < endTime + sevenDays;
}