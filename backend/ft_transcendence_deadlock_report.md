# ft_transcendence Backend — Concurrency Deadlock Report

**Date:** 16 November 2026  
**Priority:** High — fix before merging Events & Applications  
**Areas involved:** Shared transaction helper (`src/utils/transaction.js`) and event application service (`src/services/applicationService.js`)  
**Status:** Reproduced; proposed fix needs implementation and testing

## 1. Summary

Two concurrent requests attempted to accept different pending applicants into an event with **one free slot**.

- **First response:** `200 OK`; applicant accepted; event locked.
- **Second response:** `500 Internal Server Error`.
- **Database outcome:** Correct — exactly **one** accepted participant (`accepted_count: 1`, `free_slots: 0`).
- **Log evidence:** PostgreSQL `40P01: deadlock detected`, surfaced by Prisma 7.10.0 as `PrismaClientKnownRequestError`, code `P2010`.

**Problem:** The capacity rule held, but the second request failed as an unhandled database error. It should normally see the updated state and return a controlled `409 Conflict` (application no longer pending / event full).

**Action:** Fix locking in the shared helper, update relevant call sites, and make transaction retry handling resilient. Do not add a local, one-off workaround that bypasses the shared utility.

## 2. Reproduction and exact error

Endpoint:

```http
POST /api/applications/:applicationId/accept
```

Scenario:

1. A future `open` event has `needed_people = 1` and no accepted members.
2. Two different users apply; both applications are `pending`.
3. The event creator sends two `/accept` requests at almost the same time.
4. One succeeds; the other returns 500.

Relevant output:

```text
Request A: HTTP 200
{"application":{"status":"accepted"},"event_status":"locked"}

Request B: HTTP 500
{"statusCode":500,"code":"INTERNAL","message":"Internal server error"}
```

Backend log excerpt:

```text
PrismaClientKnownRequestError:
Invalid `prisma.$queryRawUnsafe()` invocation:
Raw query failed. Code: `40P01`. Message: `deadlock detected`
...
code: 'P2010'
...
 at lockRow (.../src/utils/transaction.js:16:5)
 at getApplicationForDecision (.../src/services/applicationService.js:268:5)
```

The error **confirms a PostgreSQL deadlock**. The stack identifies the lock-acquisition path, but it **does not by itself show the full database wait-for graph**. The exact row-to-row cycle below is a *strong hypothesis*, not a proven diagnosis from these application logs alone.

## 3. Likely root cause

Current shared helper (as previously shared in the project):

```js
const lockRow = async function (tx, table, id) {
    const allowedTables = ['users', 'events', 'applications', 'rooms'];
    if (!allowedTables.includes(table)) {
        throw new Error(`Unsafe table name injection attempt: ${table}`);
    }
    await tx.$queryRawUnsafe(
        `SELECT * FROM ${table} WHERE id = $1 FOR UPDATE`,
        id
    );
};
```

The application decision path takes locks in this order:

```js
await lockRow(tx, 'users', snapshot.applicant_id);
await lockRow(tx, 'events', snapshot.event_id);
```

Possible deadlock cycle during the last-slot acceptance:

```text
Transaction A                       Transaction B
-------------                       -------------
Locks user A (FOR UPDATE)           Locks user B (FOR UPDATE)
Locks event E                       Waits for event E
Accepts A; rejects pending B
Creates notification for B
  -> may need a FK KEY SHARE
     lock on user B
Waits for user B                    Holds user B, waits for event E

                    DEADLOCK
```

PostgreSQL uses `FOR KEY SHARE` locks when checking certain foreign-key references. `FOR UPDATE` conflicts with `FOR KEY SHARE`, but **`FOR NO KEY UPDATE` does not**. Therefore, locking a user row with `FOR UPDATE` can unnecessarily block a notification insert that references that user. Similar considerations apply when using an event row as an application-level mutex.

This is why simply increasing timeouts is **not** a root-cause fix. It is also why we should not remove the event lock: the event lock is important to serialize capacity checks.

## 4. Permanent fix — shared transaction utility

### A. Give `lockRow()` an explicit, validated lock mode

**Owner:** Shared/backend infrastructure maintainer.

Rather than permanently hard-coding `FOR UPDATE` for *every* table, support a named lock mode. Keep the original mode as the default so unrelated call sites are not silently changed.

Suggested implementation in `src/utils/transaction.js`:

```js
const lockRow = async function (tx, table, id, mode = 'update') {
    const allowedTables = ['users', 'events', 'applications', 'rooms'];
    const lockModes = {
        update: 'FOR UPDATE',
        noKeyUpdate: 'FOR NO KEY UPDATE'
    };

    if (!allowedTables.includes(table)) {
        throw new Error(`Unsafe table name: ${table}`);
    }
    if (!Object.hasOwn(lockModes, mode)) {
        throw new Error(`Unsafe lock mode: ${mode}`);
    }

    await tx.$queryRawUnsafe(
        `SELECT id FROM ${table} WHERE id = $1 ${lockModes[mode]}`,
        id
    );
};
```

**Why this is the correct shared design:**

- Call sites explicitly choose the lock strength appropriate for their operation.
- The `table` and `mode` strings are checked against allowlists, so untrusted SQL fragments are not accepted.
- The old three-argument calls continue to use `FOR UPDATE` until reviewed.
- `SELECT id` is sufficient to acquire the row lock; it avoids fetching the entire record.
- `FOR NO KEY UPDATE` still serializes conflicting row updates and deletions, but avoids unnecessary conflicts with foreign-key `FOR KEY SHARE` checks.

### B. Use the weaker lock for non-key application decisions

**Owner:** Events & Applications maintainer (our application service).

In `getApplicationForDecision()`, where we do not change the user ID or event ID:

```js
await lockRow(tx, 'users', snapshot.applicant_id, 'noKeyUpdate');
await lockRow(tx, 'events', snapshot.event_id, 'noKeyUpdate');
```

**Keep the event lock.** Two accepts for the same event must still be serialized, so the second transaction rechecks the updated status and slot count.

Review the `applyToEvent()`, `withdrawApplication()`, cancellation, and any other flows that lock `users`, `events`, or `rooms`; use a consistent acquisition order and the least-strong lock that preserves each flow's invariants. Do **not** change all call sites blindly. Also ensure retries do not mask unrelated programming errors.

### C. Retry the *whole transaction* on retryable database aborts

**Owner:** Shared/backend infrastructure maintainer.

PostgreSQL can still report deadlocks even with carefully designed locks, especially as more features are added. A retried transaction must be started from scratch; retrying a single query inside an aborted transaction is not valid.

Prisma documents `P2034` for write conflicts/deadlocks. In **this project's Prisma 7.10.0 + PostgreSQL adapter log**, the actual deadlock came through as `P2010`, with SQLSTATE `40P01` in the message. Handle both observed forms, but only when the error is clearly retryable.

Suggested replacement for the existing `runTransaction()`:

```js
const isRetryableTransactionError = (error) => {
    if (error?.code === 'P2034') return true;

    // Observed with the pg adapter and $queryRawUnsafe.
    if (error?.code === 'P2010') {
        const message = String(error.message ?? '');
        return message.includes('40P01') || message.includes('40001');
    }

    return false;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const runTransaction = async function (fn) {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            return await prisma.$transaction(async (tx) => fn(tx));
        } catch (error) {
            if (!isRetryableTransactionError(error) || attempt === maxAttempts) {
                throw error;
            }
            await sleep(25 * attempt);
        }
    }
};
```

**Implementation notes:**

- This checks the **observed** error shape. If the adapter exposes SQLSTATE as a structured field in your environment, prefer that field over matching text; confirm the shape with an actual error.
- Keep retries bounded; log retries with useful context without exposing private data.
- Only database changes should occur inside callbacks that may be retried. External emails, WebSocket sends, payments, etc. should happen **after commit**, or through a transactional outbox, otherwise retries can duplicate side effects.
- If retries are exhausted, log the underlying database error and return an appropriate temporary-server-failure response such as **503**. Do not pretend it is a business-rule `409` if the database state could not be checked reliably.
- Ensure that normal `AppError` business exceptions (403, 409, etc.) are **not retried**.

## 5. Expected behavior after the fix

With one slot left and two concurrent acceptance requests:

1. One transaction acquires the event lock and successfully accepts a user.
2. It locks the event and rejects the remaining pending applications when full.
3. The second transaction waits for the event, then rechecks the application and event state.
4. The second request returns **409 Conflict** (`Application is not pending`, or an equivalent domain message).
5. Exactly one application is `accepted`; the event is `locked`; `free_slots = 0`.
6. Notifications and system messages are stored once, with no duplicate external side effects.

## 6. Required verification (before merging)

- [ ] Review the helper changes with the teammate who maintains `transaction.js`.
- [ ] Check that changing the caller's lock modes does not break other application operations.
- [ ] Create a fresh test event (`needed_people = 1`) with two **new, pending** applications, or reopen a previous test event and use two fresh applicants.
- [ ] Fire both `/accept` requests concurrently **at least 10 times**, using fresh data each time.
- [ ] For every run: one **200**, one **409**, never **500**.
- [ ] For every run: `accepted_count = 1`, `free_slots = 0`, `status = locked`.
- [ ] The losing application is `rejected` and loses room access.
- [ ] Re-test apply, withdraw, reject, kick, automatic lock, reopen, and creator-only permissions.
- [ ] Check notifications/system messages for duplicate or missing records.
- [ ] Check Postgres logs if another deadlock occurs; the database's `DETAIL` section identifies the processes and locks in the cycle.

**Important:** The current event `3eca3754-42f9-4bc0-9904-b59ac379fbaf` is already `locked` with `testuser4` accepted and `testuser5` rejected. Reusing their existing application IDs will not reproduce the original two-pending-applications scenario.

## 7. What to tell the teammate

> We reproduced a concurrency deadlock when accepting two applicants for one remaining event slot. Postgres returned SQLSTATE `40P01`, surfaced by Prisma as `P2010`, so one HTTP request returned 500. The database kept the capacity correct. Our shared `lockRow()` always uses `FOR UPDATE`, which likely conflicts with foreign-key checks during notification creation. Please help update the shared helper to support a validated `FOR NO KEY UPDATE` mode and add bounded whole-transaction retries for deadlock/serialization errors. I will update the application-service call sites to use the correct lock mode, and then we'll rerun concurrent acceptance tests before merging.

## 8. References

- PostgreSQL — Explicit Locking (`FOR UPDATE`, `FOR NO KEY UPDATE`, `FOR KEY SHARE`, deadlock behavior): https://www.postgresql.org/docs/current/explicit-locking.html
- Prisma v7 — Transactions and retry guidance: https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions
- Prisma — Error reference (`P2034`): https://www.prisma.io/docs/orm/reference/error-reference

---

**Conclusion:** This is a real shared locking/concurrency issue, not a reason to bypass the utility locally. The exact deadlock graph is not visible in the current application logs, but the error is confirmed and the proposed central changes address the most likely cause while adding general resilience. Implement and verify both the shared-helper change and application call-site change before merging.
