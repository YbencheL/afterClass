# AfterClass

A full-stack campus events platform where students can discover, host, and join timed activities — from chess matches and football games to study sessions and casual hangouts — with real-time chat, notifications, an interactive campus map, and shared event memories.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Getting Started](#getting-started)
- [Deployment & CI/CD](#deployment--cicd)
- [Security & Privacy](#security--privacy)
- [Contributors](#contributors)

---

## Features

### Events & Discovery
- **Create & manage timed events** with category, campus location, start/end schedule, capacity, cover image, and description.
- **Interactive ticket-cutting modal** when applying to an event: slide the scissors across the perforation seam to progressively peel, tear, and detach the ticket stub with a smooth confirmation transition (with reduced-motion support).
- **Application workflow:** apply, withdraw, accept, reject, and kick participants, with automatic event locking once capacity is reached.
- **Search & filtering:** filter by category, place, date range, and available slots, with sorting and server-side pagination.
- **My Events:** unified view of every event you created or applied to, showing your role, application status, and event state.
- **Ratings:** accepted attendees can rate finished events (1–5 stars + comment) within a 7-day window after the event ends.

### Real-Time Interaction
- **Per-event chat rooms** powered by WebSockets (`ws`) with message history, unread badges, read cursors, and automatic read-only mode after an event ends.
- **Live notifications** pushed for every workflow step (`applied`, `withdrawn`, `accepted`, `rejected`, `locked`, `cancelled`, `edited`, `kicked`, `invited`) with a persistent notification center.
- **Access & presence control:** WebSocket handshakes are cookie-authenticated with origin verification, heartbeats, per-user rate limiting, live online status, and immediate revocation when a user leaves, is kicked, or logs out.

### Campus Map & Event Memories
- **Interactive UM6P Benguerir campus map** displaying event markers, grouped area clusters, and category filters.
- **Shared event memories feed** for finished events with photo uploads, hearts, and comments.

### Profiles, Friends & Design System
- **User profiles** with editable username, display name, bio, password updates, and avatar uploads.
- **Friends & invites:** search by username, add/remove friends, view real-time online status, and invite friends directly to events.
- **Reusable UI system** in `frontend/src/shared/ui` (`Alert`, `Avatar`, `Button`, `ConfirmModal`, `EmptyState`, `FilterDropdown`, `IconButton`, `Input`, `LoadingSpinner`, `Select`, `StatusBadge`, `Textarea`, and Toast notifications) built on Tailwind CSS theme tokens (`Poppins`, `Inter`, `Comfortaa`) and `lucide-react` icons.
- **Cross-browser tested** across Chrome, Firefox, and Brave, with consistent scrollbar styling and native input controls.

### Auth, Guest Mode & Admin
- **Authentication:** email/password registration and login with bcrypt hashing, signed HTTP-only cookies, and rotating refresh tokens (with single-flight refresh retry on the frontend).
- **Google OAuth 2.0** sign-in seamlessly creating or linking accounts.
- **Two-factor authentication (TOTP)** with QR code setup, short-lived pending login token, attempt limits, and disable flow.
- **One-click Guest login & demo seed** to quickly explore pre-seeded campus users, events, chats, ratings, and memories.
- **Admin dashboard** for role-protected user management (list, view, edit roles/details, delete users), bootstrapped from environment credentials.

---

## Tech Stack

| Layer              | Technologies                                                                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**       | React, TypeScript, Vite, React Router, Tailwind CSS, `lucide-react`                                                                               |
| **Backend**        | Node.js 22, Express 5 (ES modules), Prisma 7 (`@prisma/adapter-pg`), `ws`, Passport (Google OAuth 2.0), `speakeasy`, `qrcode`, `jsonwebtoken`, `bcrypt`, `multer`, `nodemailer`, `helmet`, `express-validator`, `rate-limiter-flexible` |
| **Database**       | PostgreSQL 17 with transactional row-level locking for concurrency-safe capacity, auth, and deletion workflows                                    |
| **Infrastructure** | Docker Compose, Nginx (reverse proxy + TLS termination on a single origin for `/`, `/api`, and `/ws`), GitHub Actions CI/CD, GitHub Pages         |

---

## Project Structure

```text
.
├── .github/workflows/ci-cd.yml   # CI checks & GitHub Pages deployment
├── backend/
│   ├── prisma/                   # Prisma schema, migrations & seed script
│   └── src/
│       ├── controllers/          # HTTP request handlers
│       ├── dto/                  # Data transfer objects (e.g. GDPR export)
│       ├── middleware/           # Auth, validation, upload & error middleware
│       ├── realtime/             # WebSocket gateway, registry & publisher
│       ├── routes/               # Express API routes
│       ├── services/             # Business logic & database transactions
│       └── utils/                # Error codes, locking, clock & file validation helpers
├── frontend/
│   └── src/
│       ├── app/                  # App shell, providers & router (supports hash routing)
│       ├── assets/               # Static media assets
│       ├── features/             # admin, auth, chat, events, friends, landing, legal, memories, notifications, profiles
│       ├── shared/               # API client, WebSocket provider, UI components, layouts & URL helpers
│       └── styles/               # Tailwind theme tokens & global styles
├── infra/
│   ├── docker-compose.yml        # PostgreSQL, backend, frontend & nginx services
│   └── nginx/                    # Reverse proxy configuration & local TLS certs
├── .env.example                  # Environment variable template
└── Makefile                      # Convenience commands for local Docker stack
```

---

## Database Schema

All IDs are UUID strings except `Message.id` (auto-increment integer). Fields use `snake_case`.

| Model             | Key Fields                                                                                                                       | Notes & Constraints                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **User**          | `id`, `username`, `email`, `password_hash`, `display_name`, `avatar_url`, `bio`, `role`, `oauth_provider`, `oauth_id`, `two_fa_enabled`, `two_fa_secret`, `deleted_at`, `created_at` | Unique `username` & `email`. Roles: `user` / `admin`. Deleted accounts are anonymized, not purged.   |
| **Event**         | `id`, `creator_id`, `title`, `category`, `place`, `needed_people`, `description`, `cover_image_url`, `starts_at`, `ends_at`, `status`, `created_at` | Status enum: `open`, `locked`, `passed` (derived at read time), `cancelled`.                         |
| **Application**   | `id`, `event_id`, `applicant_id`, `status`, `created_at`                                                                         | Unique `(event_id, applicant_id)`. Statuses: `pending`, `accepted`, `rejected`, `withdrawn`.         |
| **Room**          | `id`, `event_id`                                                                                                                 | One-to-one chat room per event.                                                                      |
| **Message**       | `id` (int), `room_id`, `sender_id`, `type`, `content`, `created_at`                                                              | `type`: `user` or `system`. Retained after account deletion under `"Deleted User"`.                  |
| **RoomReadState** | `room_id`, `user_id`, `last_read_message_id`                                                                                     | Unique `(room_id, user_id)` for unread badge tracking.                                               |
| **Rating**        | `id`, `event_id`, `rater_id`, `score`, `comment`, `created_at`                                                                   | Unique `(event_id, rater_id)`. Score constrained to `1–5`.                                           |
| **Friendship**    | `user_id`, `friend_id`, `created_at`                                                                                             | Unique `(user_id, friend_id)`.                                                                       |
| **Notification**  | `id`, `user_id`, `event_id`, `type`, `is_read`, `created_at`                                                                     | Persisted workflow notifications pushed live over WebSockets.                                        |
| **RefreshToken**  | `token_hash`, `user_id`, `expires_at`                                                                                            | Stored hashed, rotated on every refresh, cleared on logout/password change.                          |
| **MemoryPhoto**   | `id`, `event_id`, `uploader_id`, `image_url`, `caption`, `created_at`                                                            | Uploaded photos attached to finished events.                                                         |
| **MemoryHeart**   | `event_id`, `user_id`, `created_at`                                                                                              | Composite primary key `(event_id, user_id)`.                                                         |
| **MemoryComment** | `id`, `event_id`, `author_id`, `content`, `created_at`                                                                           | Comments on finished event memories.                                                                 |

---

## Getting Started

### Prerequisites

- Docker & Docker Compose
- `make`

### Local Setup

1. **Create your environment file:**

   ```bash
   cp .env.example .env
   ```

   Update the values in `.env`. All four token/cookie secrets (`ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `PENDING_TOKEN_SECRET`, `COOKIE_SECRET`) should be distinct 32-byte random strings generated with:

   ```bash
   openssl rand -hex 32
   ```

   Make sure `FRONTEND_URL` matches the exact browser origin (`https://localhost:8443` by default).

2. **Build and start the stack:**

   ```bash
   make up
   ```

   This generates local self-signed TLS certificates (if missing) and starts PostgreSQL, backend, frontend, and Nginx.

3. **Open the app:**

   Visit `https://localhost:8443` and accept the browser's self-signed certificate warning. HTTP traffic on port `8080` redirects to HTTPS.

4. **(Optional) Seed demo data:**

   ```bash
   make seed
   ```

### Useful `make` Commands

| Command        | Description                                            |
| -------------- | ------------------------------------------------------ |
| `make up`      | Generate certs if missing, build, and start containers |
| `make down`    | Stop and remove running containers                     |
| `make rebuild` | Rebuild and force-recreate all services                |
| `make reset`   | Stop containers and remove volumes (wipes database)    |
| `make logs`    | Follow logs from all services                          |
| `make status`  | Show container status                                  |
| `make seed`    | Run the database seed script inside the backend        |

---

## Deployment & CI/CD

The GitHub Actions workflow in `.github/workflows/ci-cd.yml` runs automatically on pushes and pull requests to `main`:

1. **CI (`Lint, Build & Docker Check`):**
   - Installs backend dependencies, validates the Prisma schema, and syntax-checks core backend entry points (`src/index.js`, `src/app.js`, `prisma/seed.js`).
   - Installs frontend dependencies, runs ESLint, and builds the production bundle.
   - Builds the full Docker Compose stack using `.env.example`.
2. **GitHub Pages (`build-pages` & `deploy-pages`):**
   - On pushes to `main` (or manual dispatch), builds the frontend with `VITE_HASH_ROUTER=true`, repository-scoped `--base`, and a `404.html` SPA fallback, then deploys to GitHub Pages.
   - Set `VITE_API_BASE_URL` as a GitHub Repository Variable (or Secret) to point the deployed frontend at a hosted backend API (normalized cleanly in `frontend/src/shared/api/apiConfig.ts`).
   - When the backend is unreachable or cold-starting on free-tier hosting, auth screens display a clear connection/wake-up status notice via `BackendStatusNotice`, while image URL resolution handles both hosted backends and local/default assets cleanly.

---

## Security & Privacy

- **File upload validation:** avatars and event cover images (JPEG, PNG, WebP, GIF; max 5 MB) are validated by file signature bytes on both client and server, stored under randomized filenames, and served behind authenticated access checks.
- **GDPR compliance:** users can export their data as a structured JSON file (excluding secrets, built from fixed DTOs and emailed to the user) and delete their account via a locked transaction that cancels active events, withdraws active applications, anonymizes the profile, revokes all sessions, and sends a confirmation email.
- **Legal pages:** Privacy Policy and Terms of Service pages are built in and linked from the footer.

---

## Contributors

| GitHub / Handle | Focus                                                                                                                               |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **ybenchel**    | Backend foundation, Prisma schema & migrations, auth, OAuth, 2FA, profile, notifications, friends & invites, GDPR, admin API        |
| **iel-ouar**    | Events, applications, chat rooms, WebSocket gateway, uploads, search, My Events, ratings, concurrency tests                         |
| **okhourss**    | Frontend architecture, routing, API client & refresh handling, WebSocket integration, pages & feature state                         |
| **sdriouec**    | Product design (Figma), UI/UX prototyping, Tailwind CSS styling & design system components                                          |
