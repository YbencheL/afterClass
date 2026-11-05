import test from 'node:test'
import assert from 'node:assert/strict'

import { 
    isEventPast,
    isEventActive,
    areApplicionOpen,
    isApplicationActive,
    doEventsOverlap,
    isRatingWindowOpen
} from "../src/utils/eventRules.js";

const event= {
    status: 'open',
    starts_at: '2026-12-01T15:00:00Z',
    ends_at: '2026-12-01T17:00:00Z'
};


const before = new Date('2026-12-01T14:00:00Z');
const atStart = new Date('2026-12-01T15:00:00Z');
const atEnd = new Date('2026-12-01T17:00:00Z');
const after = new Date('2026-12-01T18:00:00Z');

test('Event past', () => {
    assert.equal(isEventPast(event, before), false);
    assert.equal(isEventPast(event, atEnd), true);
});

test('Event active', () => {
    assert.equal(isEventActive(event, before), true);
    assert.equal(isEventActive(event, after) , false);
    assert.equal(isEventActive({...event, status: 'cancelled'}, before), false);
});

test('Applications open', () => {
    assert.equal(areApplicionOpen(event, before), true);
    assert.equal(areApplicionOpen(event, atStart), false);
    assert.equal(areApplicionOpen({...event, status: 'locked'}, before), false);
});

test('Application active', () => {
    assert.equal(isApplicationActive({status: 'pending'}, event, before), true);
    assert.equal(isApplicationActive({status: 'accepted'}, event, before), true);
    assert.equal(isApplicationActive({status: 'rejected'}, event, before), false);
    assert.equal(isApplicationActive({status: 'accepted'}, event, after), false);
});

test('Event time overlap', () => {
    assert.equal(doEventsOverlap(
        '2026-12-01T14:00:00Z',
        '2026-12-01T16:00:00Z',
        '2026-12-01T15:00:00Z',
        '2026-12-01T17:00:00Z'
    ), true);

    assert.equal(doEventsOverlap(
        '2026-12-01T14:00:00Z',
        '2026-12-01T16:00:00Z',
        '2026-12-01T16:00:00Z',
        '2026-12-01T18:00:00Z'
    ), false);
});

test('Rating window', () => {
    assert.equal(isRatingWindowOpen(event, before), false);
    assert.equal(isRatingWindowOpen(event, atEnd), true);
    assert.equal(isRatingWindowOpen(
        event,
        new Date('2026-12-08T17:00:00Z')
    ), false);
});