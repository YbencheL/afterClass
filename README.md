_This project has been created as part of the 42 curriculum by ybenchel, iel-ouar, okhourss, sdriouec._

# AfterClass (Campus Events Platform)

## Description

AfterClass is a web platform for students living on the same campus. Students find it hard to look for people who want to play chess, play football, study together, go for a walk or just chat. Today that happens through scattered social media posts that are easy to miss and impossible to organize.

A student creates a timed event (category, place, start, end, number of people needed, photo, description). Other students browse and search events and apply. Applying puts the applicant in the event's chat room (once his application is accepted). The creator accepts or rejects each applicant, and the event locks when enough people are accepted. After it ends, accepted attendees can rate it.

### Key features

- Timed events with category, place, start, end, needed people, cover photo and description.
- Apply, withdraw, accept, reject and kick workflow, with automatic locking.
- One chat room per event, real-time messages, unread badges.
- Real-time notifications for every step of the workflow.
- Search with filters, sorting and pagination.
- My Events page: every event the user created or applied to, with role, application status and event state.
- Profiles, avatars, friends list with online status.
- Ratings for finished events (7-day window).
- Interactive campus map (UM6P Benguerir) showing event markers, grouped area clusters, and category filters.
- Shared event memories feed with photo uploads, hearts, and comments for finished events.
- Sign-up with email and password, Google OAuth, two-factor authentication (TOTP), and one-click Guest login.
- GDPR data export and account deletion.
- Admin area to manage users.
- CI/CD pipeline (GitHub Actions) for linting, builds, Docker verification, and GitHub Pages + Render deployment.

## Instructions

### Prerequisites

- Docker and Docker Compose
- `make`

### First run

```bash
cp .env.example .env     # then fill in the values (see below)
make up                  # generates the self-signed certificate if missing, then builds and starts postgres, backend, frontend, nginx
```

Open `https://localhost:8443`. The browser will warn about the self-signed certificate; accept it to continue. HTTP requests are redirected to HTTPS.

### Environment variables

All variables are listed in `.env.example`. The four secrets must be different random values of at least 32 characters (`openssl rand -hex 32`). `FRONTEND_URL` must equal the browser origin exactly. Only `.env.example` is committed.

## Team Information

| Login    | Role(s)                                       | Responsibilities                                                                                                                               |
| -------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| ybenchel | Developer (backend) `TL`               | Foundation, database and migrations, auth, 2FA, Google sign-in, profile, notifications, friends and invites, account deletion, GDPR, admin API |
| iel-ouar | Developer (backend) `DEV`                     | Events, applications, chat rooms, WebSocket gateway, uploads, search, My Events, ratings, workflow and concurrency tests                       |
| okhourss | Developer (frontend logic) `PM`               | Application logic, API integration, pages and state                                                                                            |
| sdriouec | Developer (frontend styling and design) `PO` | Figma design, styling of the pages, design system components                                                                                   |

Containerization (Docker Compose, nginx, HTTPS) was done as a group.

## Project Management

- **Work organization:** the work was split by area between the two backend and the two frontend developers (see the table above). Each backend area was written as a task list with a "done when" condition, and shared decisions (error codes, lock order, result shape for real-time pushes) were written down once so both backend developers followed the same rules. Schema changes were merged by one person only, through pull requests.
- **Tools:** Git and GitHub with pull requests, Figma for the design.
- **Communication:** we used a discord group as our main communication hub.

## Technical Stack

**Frontend:** React with TypeScript, Vite, React Router, Tailwind CSS, lucide-react icons. The interface was designed in Figma.

**Backend:** Node.js 22, Express 5, JavaScript (ES modules), Prisma 7 with the `pg` adapter, express-validator, passport (Google OAuth 2.0), speakeasy (TOTP), jsonwebtoken, bcrypt, ws, multer, nodemailer.

**Database:** PostgreSQL.

**Infrastructure:** Docker Compose, nginx (reverse proxy, TLS).

### Justification of major choices

- **PostgreSQL:** strong relations and rules that must hold under concurrent actions. It gives real transactions, easy setup, useful features.
- **Prisma:** schema, migrations and typed queries in one place, with raw SQL only for row locks.
- **Express and React:** both count as frameworks, and one language family (JavaScript/TypeScript) across the stack.
- **Nginx:** one HTTPS origin for the frontend, `/api` and `/ws`.

## Database Schema

All ids are UUID strings, except `Message.id` which is an auto-increment integer. Field names are snake_case.

| Table             | Key fields                                                                                                                                                                                               | Relations and constraints                                                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **User**          | id, username (unique), email (unique), password_hash (null for OAuth), display_name, avatar_url, bio, role (user/admin), oauth_provider, oauth_id, two_fa_secret, two_fa_enabled, deleted_at, created_at | Creates many events, has many applications, ratings, messages, friendships, notifications and refresh tokens. Deleted accounts are anonymized, not removed.               |
| **Event**         | id, creator_id, title, category, place, needed_people, description, cover_image_url, starts_at, ends_at, status (open/locked/passed/cancelled), created_at                                               | Belongs to one creator. One room, many applications, many ratings. Events are never deleted, only cancelled. `passed` exists in the enum but is derived and never stored. |
| **Application**   | id, event_id, applicant_id, status (pending/accepted/rejected/withdrawn), created_at                                                                                                                     | Unique pair (event_id, applicant_id): one row per user per event.                                                                                                         |
| **Room**          | id, event_id                                                                                                                                                                                             | One to one with Event.                                                                                                                                                    |
| **Message**       | id (int), room_id, sender_id (null for system), type (user/system), content, created_at                                                                                                                  | Belongs to one room. Messages stay after a user is deleted ("Deleted User").                                                                                              |
| **RoomReadState** | room_id, user_id, last_read_message_id                                                                                                                                                                   | Unique pair (room_id, user_id). Kept after a user leaves the room.                                                                                                        |
| **Rating**        | id, event_id, rater_id, score (1 to 5), comment, created_at                                                                                                                                              | Unique pair (event_id, rater_id). Score range also checked in the database.                                                                                               |
| **Friendship**    | user_id, friend_id, created_at                                                                                                                                                                           | Unique pair (user_id, friend_id). Added directly, no approval step.                                                                                                       |
| **Notification**  | id, user_id, event_id, type (applied, withdrawn, accepted, rejected, locked, cancelled, edited, kicked, invited), is_read, created_at                                                                    | Belongs to one user and one event.                                                                                                                                        |
| **RefreshToken**  | token_hash (unique), user_id, expires_at                                                                                                                                                                 | Stored hashed, rotated on every refresh, deleted on logout and on password change.                                                                                        |
| **MemoryPhoto**   | id, event_id, uploader_id, image_url, caption, created_at                                                                                                                                                | Belongs to one finished event and one uploader.                                                                                                                           |
| **MemoryHeart**   | event_id, user_id, created_at                                                                                                                                                                            | Composite primary key (event_id, user_id): one heart per user per event memory.                                                                                           |
| **MemoryComment** | id, event_id, author_id, content, created_at                                                                                                                                                             | Belongs to one finished event and one author.                                                                                                                             |

## Features List

| Feature                             | Description                                                                                                   | Who                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Registration and login              | Email and password with hashed passwords, access and refresh tokens in signed cookies, refresh token rotation | ybenchel                                       |
| Google sign-in                      | OAuth 2.0 login that creates or reuses an account                                                             | ybenchel                                       |
| Two-factor authentication           | TOTP setup with QR code, login validation with attempt limit, disable                                         | ybenchel                                       |
| Profile                             | Edit username, display name, bio, change password                                                             | ybenchel (API), okhourss (page)                |
| Avatar and event cover upload       | Type checked from the real file bytes, 5 MB limit, random file names, preview, deletion                       | iel-ouar (API), okhourss (UI)                  |
| Friends                             | Add, remove, list, find by username, online status, invite a friend to an event                               | ybenchel (API), okhourss (UI)                  |
| Events                              | Create, detail, list, cancel (events cannot be edited)                                                        | iel-ouar                                       |
| Applications                        | Apply, withdraw, accept, reject, kick, automatic lock when full                                               | iel-ouar                                       |
| Search                              | Filters (category, place, date range, free slots), sorting, pagination                                        | iel-ouar                                       |
| My Events                           | One list of events the user created or applied to, with role, application status and state                    | iel-ouar (API), okhourss (UI)                  |
| Chat                                | One room per event, message history, unread badge, read cursor, read-only after the end                       | iel-ouar                                       |
| WebSocket gateway                   | Authenticated connections, live messages, live notifications, instant access revocation                       | iel-ouar                                       |
| Notifications                       | Stored notifications for the workflow, notification center, live push                                         | ybenchel (API), iel-ouar (push), okhourss (UI) |
| Ratings                             | One rating per attendee, from the end time until 7 days after, average shown                                  | iel-ouar (API), okhourss (UI)                  |
| GDPR                                | Data export (JSON) and account deletion with anonymization                                                    | ybenchel                                       |
| Admin area                          | List, view, edit and delete users                                                                             | ybenchel (API), okhourss (UI)                  |
| Privacy Policy and Terms of Service | Pages linked from the footer                                                                                  | okhourss, sdriouec                             |
| Campus Map                          | Interactive UM6P map with event markers, cluster popups, and category filtering                              | Team                                           |
| Memories                            | Photo feed for finished events with photo uploads, hearts, and comments                                       | Team                                           |
| Guest mode & Demo seed              | One-click guest sign-in and pre-seeded campus users, events, chats, ratings, and memories                     | Team                                           |
| CI/CD & Cloud hosting               | GitHub Actions workflow (lint, build, Docker check, GitHub Pages deploy) and Render + Neon backend setup     | Team                                           |
| Design and styling                  | Figma prototype, page styling, shared components                                                              | sdriouec                                       |
| Containerization                    | Dockerfiles, Compose, nginx, HTTPS                                                                            | Everyone                                       |

## Modules

### Chosen modules (14 points)

| Module                                               | Type  | Points |
| ---------------------------------------------------- | ----- | ------ |
| Framework for frontend and backend                   | Major | 2      |
| Real-time features with WebSockets                   | Major | 2      |
| User interaction (chat, profile, friends)            | Major | 2      |
| Standard user management and authentication          | Major | 2      |
| ORM for the database                                 | Minor | 1      |
| Complete notification system                         | Minor | 1      |
| Remote authentication with OAuth 2.0                 | Minor | 1      |
| Complete two-factor authentication (2FA)             | Minor | 1      |
| Advanced search with filters, sorting and pagination | Minor | 1      |
| File upload and management                           | Minor | 1      |
| **Total**                                            |       | **14** |

### How each chosen module is implemented

- **Frameworks (2), ybenchel, iel-ouar, okhourss:** React for the frontend and Express for the backend give structure to a project with many screens and many business rules.
- **WebSockets (2), iel-ouar:** the chat, live alerts and online status use server push. The handshake is authenticated from the session cookies and the Origin header is checked. Access is re-checked from the database on every inbound message, and a rate limit applies per user. Access is revoked immediately when an application is rejected, withdrawn or kicked, and sockets are closed when a session ends. Dead sockets are dropped by a heartbeat.
- **User interaction (2), ybenchel, iel-ouar, okhourss:** the event room is the chat system between users, profiles show public user information, and the friends system covers add, remove, list and invite.
- **Standard user management (2), ybenchel, iel-ouar, okhourss:** profile editing, avatar upload with a default avatar, friends with online status taken from live connections, and a profile page.
- **ORM (1), ybenchel:** Prisma manages models, relations and migrations, with raw locking where the concurrency rules need it.
- **Notifications (1), ybenchel, iel-ouar:** every step of the event workflow (apply, withdraw, accept, reject, lock, cancel, kick, invite) saves a notification, shown in a notification center and saved.
- **OAuth (1), ybenchel:** Google sign-in creates or reuses the account and issues the same session as a password login.
- **2FA (1), ybenchel:** TOTP with QR code setup, verification, login validation through a short-lived pending token with an attempt limit, and disable. Compatible with standard authenticator apps.
- **Advanced search (1), iel-ouar:** filters by category, place, date range and free slots, sorting by soonest start and newest, and server-side pagination with validated query values.
- **File upload (1), iel-ouar, okhourss:** avatars and event covers in JPEG, PNG, WebP and GIF, validated by size and by the real file type on both client and server, stored under random names, with preview, deletion and access control (login required).

### Bonus modules (5 points)

| Module                                        | Type  | Points |
| --------------------------------------------- | ----- | ------ |
| Advanced permissions system (roles)           | Major | 2      |
| GDPR compliance features                      | Minor | 1      |
| Support for additional browsers               | Minor | 1      |
| Custom design system with reusable components | Minor | 1      |
| **Total bonus**                               |       | **5**  |

- **Advanced permissions (2), ybenchel, okhourss:** an admin role with an admin area where administrators can view, edit and delete users and change roles. Regular users do not see the admin pages and the API refuses them. Two roles are used (admin and user). We kept a small role set on purpose, because the platform has no need for a guest or moderator, plus you can use the login credentials from the env file to automatically create an admin user.
- **GDPR compliance (1), ybenchel:** users can export all their data (profile, events, applications, messages, ratings, friends, notifications) as one JSON file, built from fixed DTOs so no secret is exposed. The file is also sent to them by email. Account deletion needs the email, plus the password or a 2FA code when the account has them. It runs in one locked transaction that cancels the user's active event, withdraws their active application, anonymizes the profile and revokes all sessions, then a confirmation email is sent. Messages and ratings stay under "Deleted User". The privacy policy and terms pages document this.
- **Additional browsers (1), everyone:** the application was tested on Chrome (reference), Firefox and Brave. Browser-specific CSS is handled through Firefox and WebKit scrollbar rules. During testing, we identified inconsistent native time input indicators between Chromium and Firefox. We addressed this by using native time input controls instead of displaying duplicate custom icons.
- **Custom design system (1), sdriouec, okhourss:** the frontend has a design system in `shared/ui` with 10 reusable components (Button, IconButton, Input, Textarea, Select, Alert, StatusBadge, Avatar, EmptyState and LoadingSpinner). Colors come from the `ac-*` palette and typography from Poppins, Inter and Comfortaa, defined as theme tokens in `globals.css`. Icons come from lucide-react. Components support variants, sizes and accessibility features such as labels, validation attributes and keyboard focus indicators. This ensures visual consistency, reduces code duplication and makes the frontend easier to maintain.

## Individual Contributions

### ybenchel (backend)

Built the backend foundation (Express app, Prisma schema and migrations, error format, transaction and row-lock helpers), authentication (registration, login, refresh token rotation, Google OAuth, 2FA), profile, notifications, friends and invites, admin API, and GDPR export and deletion.

Challenges: refresh token rotation with parallel requests, keeping the 2FA login safe (short-lived pending token and attempt limit), and making account deletion safe against a double click and against concurrent actions of the same user. These were solved with a fixed lock order (user row first, then event row), re-reading the user after the lock, and doing all pushes, file deletions and socket closing only after the commit.

### iel-ouar (backend)

Built events, applications, rooms and chat, the WebSocket gateway and connection registry, uploads, search, My Events, ratings, and the workflow and concurrency tests.

Challenges: keeping the capacity and one-active-item rules correct under simultaneous actions, and revoking chat access at once, including on an already open socket. These were solved with transactions and row locks, rules derived from stored status plus the clock, access re-checked from the database on every message, and concurrency tests that fire parallel requests against a real database.

### okhourss (frontend logic)

Built the frontend architecture using React and TypeScript, including routing, shared API utilities, authentication state and protected routes. Implemented the frontend logic for registration, login, Google OAuth, 2FA, Explore, event creation, event details, My Events, participation management, ratings, friends, invitations, group chat, notifications, profile settings and the admin area.

Integrated the frontend with the backend APIs, including form validation, error handling, loading states, image previews, upload indicators and GDPR functionality.

Challenges: handling session expiration when multiple API requests fail simultaneously, and managing real-time communication across different components. These were solved using a shared API wrapper with a single refresh request and automatic retry, and a centralized WebSocket provider with a subscription mechanism, automatic reconnection and listener cleanup.

### sdriouec (Product Owner / frontend design)

As the Product Owner, my main role was to take a general idea and turn it into a more specific project with a clear focus and a set of useful, realistic features. I then designed the project in Figma, turning my vision into a visual prototype that my colleague could use as a reference when developing the React components. After the components were implemented, after my team-mates finished the project i had to made some improvements to the Tailwind CSS styling to make the final result closer to what i imagined.

Challenges: As a beginner UX/UI designer, i had to learn how to use figma, then i found out that figma was not the biggest challenge, my biggest challenge was creating the entire design prototype from scratch. Imagine starting with a completely blank page and having to figure out the color, size, and position of every button, text, and image. No AI, no ready-made components, nothing. Every detail, from the colors and border radiuses to the color gradients, was carefully created through creativity, inspiration, and a lot of love for the work.

## Resources

### Documentation and tutorials

- **YouTube videos and online tutorials** for the concepts we had not used before: JWT and refresh token rotation, OAuth 2.0 with Google, TOTP two-factor authentication, WebSockets with `ws`, Docker Compose, nginx reverse proxy and HTTPS, React and TypeScript.
- **Prisma documentation:** schema, migrations, relations, interactive transactions and raw queries.
- **Passport documentation:** the Google OAuth 2.0 strategy.
- **Figma** for the interface design and prototype.
- Official documentation for Express, PostgreSQL (row-level locking), `ws`, `multer`, React, React Router, Tailwind CSS, Docker and nginx.

### Use of AI

We used AI as an easy-to-access documentation page and as a complement to a Google search. We used it to:

- get a picture of how a concept works before implementing it (transactions and row locks, token rotation, WebSocket authentication, GDPR anonymization);
- compare approaches and understand how something should be implemented;
- review our own planning notes and spot bugs or missing edge cases;
- help with debugging errors and understanding error messages;
- help write and review parts of this README.

Everything generated was reviewed, tested and discussed in the team, and every member can explain the code they submitted.
