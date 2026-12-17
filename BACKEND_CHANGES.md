# Backend Changes

A simple summary of backend updates made alongside the frontend improvements.

## What Changed

### Live Partial User Search
- Added `searchUsers` in `backend/src/controllers/userController.js` and `GET /users/search?q=...` in `backend/src/routes/usersRoute.js` (with `express-validator` query validation).
- Matches active (non-deleted) users excluding the current user using case-insensitive partial matching (`contains`) on both `username` and `display_name`, returning up to 15 public user profiles so the Find Friends search updates live as each letter is typed.
- Kept the existing `GET /users/:username` endpoint intact for exact lookups.

### Guest Login & Event Card Preview Avatars
- Added `guestLoginController` in `backend/src/controllers/authController.js` and `POST /auth/guest` in `backend/src/routes/authRoute.js` to create a temporary guest user (`oauth_provider: 'guest'`) and issue signed session cookies.
- Updated `getEvents` in `backend/src/services/eventService.js` and `mapListEvent` in `backend/src/services/eventMapper.js` to include `preview_members` (up to 2 accepted participants' `id`, `username`, `display_name`, and `avatar_url`) on event list items for the card participant badge.

### Event Memories (Photos, Hearts & Comments)
- Added `MemoryPhoto`, `MemoryHeart`, and `MemoryComment` models in `backend/prisma/schema.prisma` along with migration `20261217143000_add_event_memories`.
- Extended `backend/src/services/uploadService.js` to support the `memories` image upload category (`/api/uploads/files/memories/...`).
- Added `backend/src/services/memoryService.js`, `backend/src/controllers/memoryController.js`, and `backend/src/routes/memoriesRoute.js` mounted at `/api/memories` in `backend/src/app.js` for listing past event memories, viewing full memory details, uploading/deleting attendee photos, toggling heart reactions, and posting comments.

### Edit Open Events
- Added `updateEvent` in `backend/src/services/eventService.js`, `updateEventController` in `backend/src/controllers/eventController.js`, and `PATCH /api/events/:id` in `backend/src/routes/eventsRoute.js` (reusing `createEventRules` and `param('id').isUUID()`).
- Enforces creator ownership, active `open` upcoming status (not started/cancelled/locked), capacity `>= accepted_count`, and start/end overlap checks inside a database transaction, and notifies accepted participants (`notifService.edited`).

### Comprehensive Demo Seed (`backend/prisma/seed.js`)
- Rewrote `backend/prisma/seed.js` and removed `seed.js` from [backend/.gitignore](file:///home/ybenchel/goinfre/trans/backend/.gitignore) so Render and CI/CD receive `prisma/seed.js`. Populates 40 campus users (`amine_01@seed.local` .. `dounia_40@seed.local`, password `Password123!`), friendships, 26 upcoming open events distributed across UM6P Benguerir landmarks (covering single pins and area clusters), accepted and pending applications, group chat messages, notifications, and 9 past completed events with ratings, memory photos, hearts, and comments.

### Render / Cross-Domain Hosting Support
- Updated [app.js](file:///home/ybenchel/goinfre/trans/backend/src/app.js) (`trust proxy`, `helmet` `crossOriginResourcePolicy: 'cross-origin'`, `new URL(FRONTEND_URL).origin` CORS check, and optional Google OAuth registration when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are unset).
- Updated [gateway.js](file:///home/ybenchel/goinfre/trans/backend/src/realtime/gateway.js) to compare WebSocket `Origin` against `new URL(FRONTEND_URL).origin`.
- Updated [jwtService.js](file:///home/ybenchel/goinfre/trans/backend/src/services/jwtService.js) to support `COOKIE_SAME_SITE=none` (`Secure` + `SameSite=None`) for cross-domain GitHub Pages + Render auth cookies while keeping `lax` as the local default.
