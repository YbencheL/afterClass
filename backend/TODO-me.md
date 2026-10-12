# Me — Foundation, Auth, Profile, Notifications, Friends, Account deletion, Containerization (16 working days)

Stack: Node.js, Express 5, JavaScript (CommonJS), Prisma 7 with the pg adapter, PostgreSQL, express-validator, Docker Compose, nginx.

Day numbers count elapsed working days from the start: 0 is the first morning, 1.5 is the middle of the second day. Section order is the work order.

Owned by me: foundation, auth (register, login, logout, refresh, password), 2FA, Google sign-in, profile, notifications, friends, account deletion, containerization with HTTPS, hardening and seed (the seed is written together).

Not mine (Teammate, TODO-teammate.md): events, applications, chat, WebSocket gateway, uploads, search, my events, past events, ratings, workflow tests.

## Where things stand

The database part is finished: prisma/schema.prisma has every table, enum and index, and prisma/migrations holds 20261011184456_init and 20261011184532_checks (the hand-written CHECK constraints). Nothing in this TODO redoes it.

The backend folder is the old marketplace code. There is no separate cleanup section: each section below edits the files it touches, removes the old code in those files at the same time, and ends with a "no leftovers" line in its done list. Old files that are still untouched keep working until their section.

Existing files and the section that changes them:

- src/index.js and the passport setup inside it: Section 1 (split into app.js), Section 6 (Google strategy)
- src/middleware/auth.middleware.js: Section 1
- src/utils/AppError.js: Section 1
- src/controllers/userController.js (one file, 493 lines) and src/routes/usersRoute.js: Sections 4, 5, 6, 7 (handlers move out one area at a time)
- src/services/jwt.service.js: Section 4; twoFactorService.js: Section 5; userService.js: Sections 4 and 7
- src/utils/catchAsync.js: deleted at the end of Section 7, when its last use is gone
- src/utils/generatedUserName.js: kept, used in Sections 6 and 10

Target layout inside backend/src (the folder src/realtime is the teammate's):

- app.js (new), index.js, db.js
- controllers: authController, userController, notificationController, friendController, gdprController
- routes: authRoute, usersRoute, notificationsRoute, friendsRoute, gdprRoute, devRoute
- services: authService, jwt.service, twoFactorService, userService, notificationService, friendService, gdprService, googleStrategy
- middleware: auth.middleware, validate.middleware, error.middleware, rateLimit.middleware
- utils: AppError, generatedUserName, errorCodes, clock, transaction, checkEnv

Rules of the structure: services and mappers are classes exported as one instance. Controllers are thin, one service call per handler. Services use Prisma directly. Validation rules (express-validator) live next to the route and a controller reads only matchedData (the input allowlist). All routes start with /api. Each person adds their own mount lines in src/app.js.

## Decisions I rely on

1. Ids are UUID strings except message ids (Int). Prisma field names are snake_case.
2. Error response is JSON with statusCode, code and message. Codes: EVENT_NOT_OPEN, ALREADY_APPLIED, APPLICATION_REJECTED, EVENT_FULL, NOT_CREATOR, NOT_ROOM_MEMBER, ROOM_READ_ONLY, ACTIVE_APPLICATION_EXISTS, ACTIVE_EVENT_EXISTS, OVERLAP_EXISTS, EVENT_STARTED, CAPACITY_BELOW_ACCEPTED, EVENT_NOT_ENDED, RATING_WINDOW_CLOSED, VALIDATION_ERROR, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, CONFLICT.
3. Transactions use runTransaction and lockRow from src/utils/transaction.js. The tx client is passed explicitly into every service method that joins a transaction.
4. Services never push inside a transaction. They return a result, and the controller passes it to the teammate's publish helper after the commit.
5. Only I merge schema changes. The teammate asks with a pull request. One pull request per section, reviewed the same day.
6. What the teammate gives me: publish helper and eventService.cancelEvent (day 4), applicationService.withdraw (day 5.5), connection registry with sendToUser, isOnline and closeUserSockets (day 11), uploadService.deleteByUrl (day 12.5).
7. What I give the teammate: foundation and requireAuth (day 1.5), dev login route (day 2.5), notificationService with eight methods (day 3), userService.setAvatarUrl (day 9; until then they call the Prisma update directly).

---

## Section 1 — Foundation (Days 0 to 1.5, 1.5 days)

**Why this exists:** the teammate cannot start real work until the app has the error format, the transaction helpers and a clean auth middleware. Only what they need is done here; everything else is cleaned in its own section.

**What I need to understand first:**
- Express middleware order: parsers, security, routes, not-found, error handler last.
- Express 5 forwards errors from async handlers to the error middleware.
- express-validator checks fields but does not strip unknown ones, so controllers read only matchedData.
- Prisma has no built-in row lock, so lockRow is raw SQL through tx.
- dotenv comments start with #, not //.

1. One env file at the repo root. Move backend/.env to the root .env, change its // comments to #, and point prisma.config.ts at the root .env. Env names: DATABASE_URL, DATABASE_URL_TEST, ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET, PENDING_2FA_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL, FRONTEND_URL, PORT, NODE_ENV, UPLOADS_DIR. Write utils/checkEnv.js that exits at startup if one is missing.
2. package.json: scripts start (node src/index.js), dev (nodemon src/index.js), test (jest); postinstall runs prisma generate. Move nodemon to devDependencies. Add helmet and express-rate-limit, and jest and supertest as dev dependencies. Keep prisma in dependencies because the container runs migrate deploy.
3. AppError: add a third argument code (message, statusCode, code). utils/errorCodes.js lists the codes above. middleware/error.middleware.js returns the agreed JSON; anything that is not an AppError returns a generic 500 with no stack. Unknown routes return NOT_FOUND.
4. Move the validate function out of auth.middleware into middleware/validate.middleware.js; a failed validation returns VALIDATION_ERROR with status 400. Update the one import in usersRoute.
5. utils/clock.js: a Clock class with a now method and a way to set a fixed time in tests, exported as one instance.
6. utils/transaction.js: runTransaction(fn) wraps prisma.$transaction and passes tx to fn. lockRow(tx, table, id) runs a raw select-for-update through tx; the table name comes from a fixed allowlist (users, events, applications, rooms) and the id is a parameter.
7. Split index.js into src/app.js and src/index.js. app.js: JSON body limit, morgan in development, cookie-parser, helmet, CORS limited to FRONTEND_URL with credentials (it is open to everyone now), a default rate limit, passport initialize, the existing /api/users mount, not-found, error middleware, and it exports the app. Carry the current Google strategy block over to app.js untouched for now (Section 6 replaces it). index.js keeps only: load the root .env, checkEnv, listen on PORT, keep the server variable (the teammate attaches the WebSocket to it), disconnect Prisma on shutdown. Leave behind the unused PrismaClient import.
8. auth.middleware: delete requireSeller. requireAuth refuses a user with deleted_at set and uses the code UNAUTHORIZED. Add and export getUserFromCookieHeader(rawCookieHeader) for the WebSocket handshake; both functions share one verification function so they cannot drift.
9. Jest setup against DATABASE_URL_TEST: a tests folder with a helper that empties the tables, and one test per check in the done list below.
10. Open the pull request and tell the teammate.

**Done when:** the app starts from app.js and index.js, a thrown AppError returns the agreed JSON, an invalid body returns VALIDATION_ERROR, a protected sample route needs requireAuth and an open one works, the old /api/users routes still work, and the teammate confirmed they can add a route and a service. No leftovers: requireSeller and the validate function are gone from auth.middleware. Merged by day 1.5.

---

## Section 2 — Dev login, notification service, database check (Days 1.5 to 3, 1.5 days)

**Why this exists:** the schema is done, so this section is only what the teammate still needs from me to test their work.

**What I need to understand first:**
- migrate dev for local work versus migrate deploy for containers.

1. Check migrate deploy runs on an empty database through both migrations and migrate status is clean. Check the schema once more against the data model (title on events, note on applications, deleted_at on users, eight notification types). No new migration unless something is really missing.
2. Check the CHECK constraints and unique pairs directly in PostgreSQL and keep them as jest tests: a rating of 0 or 6, an event ending before it starts, needed_people of 0, a friendship with oneself, a duplicate application, a duplicate rating.
3. routes/devRoute.js: POST /api/dev/login with a user id sets the two auth cookies. Mounted only when NODE_ENV is not production. Merge by day 2.5. It is removed in Section 12.
4. services/notificationService.js as a class: eight methods (applied, withdrawn, accepted, rejected, locked, cancelled, edited, kicked). Each takes tx, an event id and a user id, saves one row and returns it. Merge by day 3.
5. Prisma cleanup: delete backend/generated (stale marketplace output, the generator is prisma-client-js so nothing imports it), replace the two /src/generated/prisma lines in .gitignore with /generated, and align the versions of prisma and @prisma/client (7.10 and 7.9 now).

**Done when:** migrate deploy runs on an empty database, the constraint tests pass, the teammate can log in with the dev route and call every notificationService method. No leftovers: no generated folder, one version of Prisma.

---

## Section 3 — Compose skeleton (Days 3 to 4, 1 day)

**Why this exists:** the whole team must run the same environment without installing PostgreSQL by hand.

**What I need to understand first:**
- Compose healthchecks and named volumes.
- Secrets come from the env file, never from the image.

1. Write backend/Dockerfile (it is empty): node image, copy package files, install dependencies, run prisma generate, copy src and prisma, run as a non-root user, run migrate deploy before starting the server.
2. docker-compose.yml at the repo root with two services, postgres and backend, and a named volume for the database. Healthcheck on postgres, backend waits for it. Both read the root .env. The test database is a second database name on the same server, created by an init script.
3. Commit .env.example with every env name from Section 1 step 1. Gitignore the real .env. Add a .dockerignore with node_modules and .env.
4. Makefile targets: up, down, rebuild, logs, reset-db (removes the database volume).
5. Post the first-run steps in the group chat.

**Done when:** on a machine with only Docker, make up starts the database and backend and the tables exist.

---

## Section 4 — Auth core (Days 4 to 6, 2 days)

**Why this exists:** every endpoint needs the current user, and the WebSocket reuses the same token check. The logic already exists in userController, so this section moves it, fixes it and removes the old version.

**What I need to understand first:**
- Short-lived access token plus rotating refresh token stored as a hash.
- Register and login failures must look identical (no user enumeration).
- Validate input shape before bcrypt (fail fast).
- A refresh token that is validly signed but not stored was already used, so it was replayed or stolen.

1. Create authController, authService (class, one instance) and routes/authRoute.js mounted at /api/auth, and add the mount line in app.js. Move register, login, refresh, logout, me and password into them, deleting each handler from userController as it moves, together with its use of catchAsync (Express 5 forwards async errors on its own). The routes /auth/refresh, /register, /login, /me, /me/password and /logout leave usersRoute. The 2FA and Google routes stay where they are until Sections 5 and 6.
2. Delete the old marketplace routes and handlers at the same time: /export with exportController, and /delete with deleteController (the new deletion is Section 10). Delete the marketplace mappers in userService (gdprProfile, gdprProduct, gdprPurchase, gdprReviewGiven, gdprReviewReceived, gdprFollowing, gdprFollowers, gdprNotification). Data export is dropped from the project.
3. userService becomes a class with one instance and methods SafeUser and PublicUser (same names, the teammate calls PublicUser). Remove is_seller from both and from the register create. Remove the unused imports at the top of userController and userService as you touch them.
4. jwt.service as a class with one instance. Keep generateToken, verifyAccessToken, verifyRefreshToken (access 15 minutes, refresh 7 days, the 7 days in one constant instead of repeated numbers). Fix the cookies: secure only when NODE_ENV is production (it is always true now, so cookies are dropped on plain http), sameSite lax (it is strict now, which breaks the Google redirect back to the app). Split the cookie setting from the database write: a function that stores the refresh hash and accepts tx, so rotation runs in one transaction.
5. Register: keep the current rules (email valid, username 3 to 30, password at least 8, display name required and at most 100). Hash with bcrypt, create the user. The same failure answer whether the email or the username exists. Today it does a findMany then a create, so two parallel registers can both pass; rely on the unique indexes and map the unique violation to the same failure.
6. Login: add validation rules (it has none today), then find the user. A Google-only account (no password_hash) gets the same generic failure as a wrong password. Same message for wrong email and wrong password. A deleted account fails the same way. If 2FA is enabled, set no cookies (Section 5).
7. Refresh: verify the refresh cookie and find the stored hash. In one transaction delete the old row, create the new one and set new cookies. If the token is validly signed but not stored, delete all refresh tokens of that user and return 401.
8. Logout: no requireAuth on this route (it has it now). Always clear both cookies, delete the stored token if the cookie exists, never fail when the cookie is missing (clearTokenCookie throws 401 today). Add a daily cleanup of expired refresh tokens, started from index.js.
9. GET /api/auth/me returns the safe user shape (id, username, email, display_name, avatar_url, bio, oauth_provider, two_fa_enabled, created_at).
10. PUT /api/auth/password: needs the old password. A Google-only account may set a first password without one. After the change delete all other refresh tokens of the user.
11. Rate limit register, login and refresh (for example 10 per minute per IP) with rateLimit.middleware.

**Done when:** from Postman with the cookie jar on, register, login, me, refresh and logout work in order over plain http; a Google-only account gets the generic login failure; reusing a rotated refresh token returns 401 and logs that user out everywhere; two parallel registers with the same email leave one user; no response contains password_hash or a secret. No leftovers: no export or delete route, no marketplace mapper, no is_seller, no moved handler left in userController.

---

## Section 5 — Two-factor authentication (Days 6 to 7, 1 day)

**Why this exists:** chosen module. The second login step must prove the first step succeeded, otherwise anyone with an email can brute force the 6 digits.

**What I need to understand first:**
- TOTP and the time window.
- Why a short-lived pending token is needed between the two steps.

1. Move the four 2FA handlers (setup, verify, validate, disable) from userController into authController and their routes from usersRoute into authRoute under /api/auth/2fa, deleting the old ones and their catchAsync use.
2. twoFactorService becomes a class with one instance. Keep generate secret, QR code and verify with a window of 1. Remove its unused catchAsync import.
3. GET /api/auth/2fa/setup (logged in): generate a secret and QR code, store the secret with two_fa_enabled still false, return the QR data url.
4. POST /api/auth/2fa/verify (logged in): check the first code, then set two_fa_enabled to true.
5. Login with 2FA enabled returns a pending token instead of cookies: a JWT signed with PENDING_2FA_SECRET, valid 5 minutes, containing only the user id and a purpose field.
6. POST /api/auth/2fa/validate: body has the pending token and the code. Verify both, then set the same cookies as a normal login. Rate limit strongly (5 per minute per IP). Today this route takes only an email and a code, which is what goes.
7. POST /api/auth/2fa/disable (logged in): needs a valid code (and the password if the account has one), then clear the secret and set two_fa_enabled to false.

**Done when:** a 2FA account cannot get cookies without the pending token, six wrong codes in a minute are blocked, and setup and disable work with a standard authenticator app. No leftovers: no 2FA route or handler under /api/users.

---

## Section 6 — Google sign-in (Days 7 to 8, 1 day)

**Why this exists:** chosen OAuth module. It must give exactly the same session as password login.

**What I need to understand first:**
- The browser redirect flow, which Postman cannot test.
- Passport is used without sessions: the strategy only finds or creates the user, then my code sets the cookies.
- Link by email only when Google says the email is verified.

1. Move the strategy block (temporarily in app.js) into services/googleStrategy.js, oauth20 only, and uninstall passport-google-oauth2. Credentials and callback URL come from env, nothing hardcoded (it is hardcoded to localhost:3000 and /api/users today); the callback URL points to /api/auth/google/callback. Drop passReqToCallback if the verify function no longer needs the request.
2. Move the Google routes from usersRoute to authRoute: GET /api/auth/google starts the flow and GET /api/auth/google/callback finishes it, with session set to false. Delete the old handler that returns the user as JSON after the start step, and delete authGoogle and callbackGoogle from userController (with their catchAsync use).
3. Verify step in authService, and it must return the user through done (the old authGoogle does not call done on some paths): find by oauth_provider plus oauth_id; else if a user has the same verified email, link it; else create a user with a generated unique username (generatedUserName, retry up to 5 times on collision) and the display name from Google. No is_seller field.
4. Set the same cookies as login and redirect to FRONTEND_URL. If the account has 2FA enabled, redirect to the frontend 2FA page with the pending token instead.
5. On any failure redirect to a frontend error page, never return a raw error. The failureRedirect today points at /login on the backend.
6. Never log in a deleted account.

**Done when:** in a browser, a new Google user is created, a returning one logs in, an existing email is linked, and a 2FA account still asks for its code. No leftovers: no strategy code in app.js or index.js, one Google package, no Google route under /api/users.

---

## Section 7 — Profile, notifications, friends (Days 8 to 10, 2 days)

**Why this exists:** editing personal info is a required feature, users must read their notifications, and the interaction module needs a friends list.

**What I need to understand first:**
- Input allowlist (matchedData) and output allowlist (mapper classes build responses from a fixed field list, never a raw row).
- Friends are added directly, no request step.

1. userService.setAvatarUrl first, for the teammate's upload service. Merge by day 9.
2. usersRoute and userController now hold only profile handlers. PUT /api/users/me with optional username (3 to 30), display_name (at most 100), bio (at most 500) through matchedData; delete pickAllowedFields from userService, which this replaces. A taken username returns CONFLICT, and a unique violation is mapped the same way so two parallel updates cannot both win. GET /api/users/:username (logged in, it is open today) returns only id, username, display_name, avatar_url, bio, created_at through PublicUser. Deleted users never appear.
3. routes/notificationsRoute.js with notificationController: GET /api/notifications with page and limit (limit capped at 50, newest first), GET /api/notifications/unread-count, PATCH /api/notifications/:id/read and PATCH /api/notifications/read-all. Owner only: another user's id returns NOT_FOUND. A mapper class builds each item from a fixed field list and carries the event id and title.
4. routes/friendsRoute.js with friendController and friendService: POST /api/friends/:userId (refuse yourself, refuse a missing or deleted user, adding twice leaves one row), DELETE /api/friends/:userId, GET /api/friends returning public user info plus an online flag. Until the registry exists, the online flag comes from a stub that returns false.
5. Last use of catchAsync is gone now: delete utils/catchAsync.js.

**Done when:** a taken username returns CONFLICT, the public profile never shows email or secrets and needs a login, one user cannot read or mark another user's notification, adding a friend twice leaves one row, and adding yourself returns an error. No leftovers: no catchAsync file, userController has no auth handler, no pickAllowedFields.

---

## Section 8 — Tests for my endpoints (Days 10 to 11, 1 day)

**Why this exists:** the evaluation attacks authentication first, and the refresh rotation and 2FA rules are easy to break while refactoring.

1. One integration test file per area against DATABASE_URL_TEST: auth (register, login, refresh rotation and reuse, logout without a cookie, password change), 2FA (pending token required, wrong codes), profile, notifications (owner only), friends (twice, self, deleted user).
2. For every endpoint of mine test the wrong user: 401 without login, NOT_FOUND or 403 for another user's data.
3. Check no response contains a raw row, password_hash, a 2FA secret or another user's email.

**Done when:** all my tests pass on a clean database.

---

## Section 9 — Live wiring (Days 11 to 11.5, 0.5 day)

**Why this exists:** the friends online flag waits for the teammate's registry, ready at day 11. Notification push is already done by their publish helper.

1. Replace the online stub in friendService with the registry's isOnline.
2. Test with two browsers and two users: a workflow notification appears live for the right user only, and the friends list shows who is online.

**Done when:** the live notification reaches the right user only and the online flag is correct. No leftovers: the stub is gone.

---

## Section 10 — Account deletion (Days 11.5 to 13, 1.5 days)

**Why this exists:** deleting an account is a required user feature. The old marketplace deleteController is already gone (Section 4), so this is written fresh.

**What I need to understand first:**
- Deleting an account means anonymizing, not removing rows other people depend on.
- Deletion calls the teammate's cancelEvent and withdraw so rooms stay consistent. They return a result, and I publish it after the commit.
- Lock order is the user row first, then the event row.

1. routes/gdprRoute.js, gdprController, gdprService and POST /api/gdpr/delete, and the mount line in app.js. Fresh proof in the body: the password if the account has one, the 2FA code if enabled, and for Google-only accounts the username typed as confirmation.
2. In one runTransaction: lockRow the user, cancel the user's active created event and withdraw their active application with the teammate's services (pass tx, keep the returned results), set deleted_at, replace username and email with unique generated deleted values (use generatedNumbers from generatedUserName and retry on collision, it is not collision-proof today), clear password_hash, bio, avatar_url, oauth_provider, oauth_id, two_fa_secret and two_fa_enabled, set display_name to a neutral value, set the note of all their applications to null, delete refresh tokens, friendships in both directions and notifications. Messages and ratings stay with the anonymized user.
3. After the commit: publish the saved results with the publish helper, delete the avatar file with uploadService.deleteByUrl, call closeUserSockets, clear the cookies.
4. Login, refresh, requireAuth and Google must all refuse an account with deleted_at set. Test each one.

**Done when:** deleting an account with an active event and an active application leaves a consistent state, the old credentials and Google login fail, and other users still see the history without personal data.

---

## Section 11 — Full containerization and HTTPS (Days 13 to 14.5, 1.5 days)

**Why this exists:** the project must start with one command on any machine, and the subject requires HTTPS.

**What I need to understand first:**
- Reverse proxy settings for WebSocket upgrade and cookies on one origin.
- Secure cookies only work over HTTPS, so NODE_ENV must be production here.

1. With the frontend developer, write the frontend Dockerfile: build stage, then nginx serving the built files.
2. Add the frontend and an nginx reverse proxy (nginx folder at the repo root) to compose. One origin: /api goes to the backend, /ws goes to the backend with the WebSocket upgrade headers, everything else goes to the frontend.
3. Self-signed certificate from a make target (make cert), HTTPS on 443, http redirects to https.
4. Set GOOGLE_CALLBACK_URL and FRONTEND_URL to the https address in the env file and in the Google console.
5. Named volume mounted at UPLOADS_DIR so uploaded images survive restarts.
6. Update .env.example with every variable.
7. README: prerequisites, first run (copy .env.example, make cert, make up), the https address, troubleshooting (certificate warning, port already used), reset commands.

**Done when:** on a clean machine one command builds and starts everything, the app works at one https address, login cookies and the WebSocket work through the proxy, and database data and uploads survive a restart.

---

## Section 12 — Hardening, seed and delivery (Days 14.5 to 16, 1.5 days)

**Why this exists:** the evaluation will try to break authentication and the data rules.

1. Delete the dev-only login route and its mount.
2. Security review: cookie flags, rate limits, error messages that leak nothing, no secrets in logs, no secrets in the image, CORS limited to one origin, helmet on.
3. Seed script (prisma/seed.js) with the teammate: 10 users, past events with ratings, open events, applications (some with notes), messages. Run it with a compose profile named seed.
4. Run the full flow from the frontend with the team on a clean machine.
5. README: endpoint list and the rules enforced. Defense notes: architecture, auth flow (rotation, reuse detection, pending 2FA token), concurrency rules.

**Done when:** all tests pass on a clean database, the seed gives a realistic demo, and a teammate can run the whole app without my help.

---

## Section 13 — Checkpoints and what to do if behind

**Why this exists:** with limited time, slipping must be caught at a fixed point, not in the last week.

Friday checkpoints:
1. Day 2.5: foundation merged, dev login route working, teammate running.
2. Day 4: notification service and compose merged, constraint tests pass.
3. Day 8: register, login, refresh, logout, 2FA and Google work.
4. Day 11: profile, notifications and friends work and are wired to the live gateway, my tests pass.
5. Day 16: account deletion works, one command starts everything over HTTPS on a clean machine, seed works.

If behind:
1. Foundation, dev login and notificationService come first because the teammate depends on them.
2. Cut the friends online flag first. Account deletion is required and stays.
3. If full containerization slips, compose with database, backend and frontend is enough for the first demo. The proxy and HTTPS come last but are required before delivery.
4. At day 10 ask the teammate if ratings or uploads should move to me.

**Done when:** each checkpoint is met on its day, or the reason and the new date are written down at the team call that day.