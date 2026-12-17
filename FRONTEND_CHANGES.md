# Frontend Polish & UX Updates

A simple summary of the recent UI and UX improvements made across the AfterClass frontend.

## What Changed

### 1. Auth Pages (`Login`, `Register`, `2FA`) & Guest Mode
- Unified the split-card dimensions across `LoginPage`, `RegisterPage`, and `TwoFactorPage` (`max-w-[1020px]`, fixed `md:h-[660px]`, and a 54% left photo column) so switching between login, registration, and 2FA is completely smooth with no card resizing.
- Added **Continue as Guest** (`POST /api/auth/guest`) on `LoginPage` and `RegisterPage`, with a `Guest` badge in `LandingNavbar` and guest session handling in `ProfileModal` and `PrivacySettings`.
- Added a soft diffused card shadow (`shadow-[0_18px_50px_rgba(88,65,137,0.10)]`) matching the Figma design.
- Prevented vertical clipping on smaller mobile screens by using scrollable full-height layouts instead of fixed overflow-hidden containers.
- Fixed the broken purple link color class (`text-[#908AE0]`) on the Login and Register pages.
- Added proper `<label>` tags, styled error alerts, hover states, loading spinners, and **show/hide password** toggles.
- Updated `TwoFactorPage` with 6 individual lavender OTP boxes matching the Figma layout and cleaned up legal link labels (`Privacy Policy`, `Terms of Service`).
- Stylized the `"Don't have an account? Register"` and `"Already have an account? Login"` links into full-line interactive lavender pills with arrow indicators.

### 1b. Full-Width Balanced Layout & Custom Filter Dropdowns
- Made the navbar (`MainLayout`) and rounded pastel frame span the full viewport width cleanly (`w-full px-2`) with zero white side gaps, while keeping `ExplorePage`'s inner filter bar and card grid capped at `max-w-[1680px]` so event cards have comfortable width without stretching on ultra-wide screens.
- Added a custom `FilterDropdown` component (`src/shared/ui/FilterDropdown.tsx`) replacing native browser `<select>` popups in `ExploreFilters` and `MyEventsHeader` with styled floating lavender menus.

### 2. Custom Confirmation Modals & Toast Feedback
- Added a reusable `ConfirmModal` component (`src/shared/ui/ConfirmModal.tsx`) to replace native browser `window.confirm()` popups when:
  - Leaving the Create Event page with unsaved changes
  - Cancelling an event, cancelling a request, leaving an event, or kicking a participant
  - Removing a friend
  - Deleting a user in the Admin dashboard
- Added a lightweight `ToastProvider` (`src/shared/ui/ToastProvider.tsx` + `src/shared/ui/useToast.ts`) for non-blocking feedback on actions like sending join requests, accepting/rejecting applicants, inviting friends, adding/removing friends, saving profile edits, and updating/deleting users.

### 3. Modals, Dropdowns & Scrollbars
- **Notifications dropdown**: Now closes when clicking outside or pressing `Escape`.
- **Invite friends modal**: Now supports `Escape` to close and locks background scrolling while open.
- **Profile modal**: Added disabled button styling on `Save changes`, styled the Google Sign-In password notice, added an unsaved-changes confirmation before closing, used `Alert` banners for feedback, and updated the avatar helper text to mention GIF support.
- **Admin modals & scrollbars**: Added pointer cursors to action buttons and applied `.custom-scrollbar` consistently across scrollable lists and modals.

### 4. Explore, Event Cards, Campus Map & Slide-to-Confirm Ticket Modal
- **Overlapping member avatars on EventCard**: Added up to 2 overlapping joined member avatars (`size-7 sm:size-8`) next to the `accepted_count/needed_people` badge in `EventCard` and `JoinEventTicketModal` (`preview_members`).
- **Unified EventCard status pills & vibrant polish**: Styled `Joined`, `Request pending`, `Request declined`, `Event full`, and `Your event` status badges in `EventCard.tsx` to share the exact same pill height, shape, and typography as the `Join Event` button while preserving clear semantic colors and icons, and added refined gradient accents and crisp hover depth across `EventCard`, `ExplorePage`, `CampusMapPage`, `LandingNavbar`, and `MemoryCard`.
- **UM6P Benguerir Campus Map (`/map`)**: Upgraded `CampusMapPage` (`src/features/events/pages/CampusMapPage.tsx`), `Um6pCampusMap` (`src/features/events/components/Um6pCampusMap.tsx`), and `um6pCampus.ts` with interactive Web Mercator **Google Maps** integration (`Map` and `Satellite` layers, plus OpenStreetMap fallback) centered on UM6P Benguerir (`32.2186, -7.9364`), real GPS landmark coordinates, mouse **scroll-wheel zoom**, drag panning, **Open in Maps** external link, and dynamic pixel-distance **area event clustering**.
- **Map Location Picker on Create/Edit Event**: Updated `CampusLocationPickerModal` (`src/features/events/components/CampusLocationPickerModal.tsx`) to use the GPS Google Maps view so clicking anywhere drops the pin at exact `(lat, lng)` coordinates, resolves the nearest campus address, and persists pins for `/map`.
- Added `JoinEventTicketModal` (`src/features/events/components/JoinEventTicketModal.tsx`) when clicking **Join Event** on `ExplorePage` / `CampusMapPage` or **Apply** on `EventDetailsPage`:
  - Displays the event card preview with a hanging **Ticket summary** stub over a blurred backdrop.
  - Features an interactive **Slide to send your request** drag/touch/keyboard slider that confirms and transitions to a green **Request sent successfully** state.
- Fixed `joinError` positioning on `EventCard` so error text no longer overlaps the `Join Event` button or organizer row.
- Changed event cards from `<main>` to `<article>`, made event titles clickable links to the event details page, and widened organizer name truncation.
- Added a **Clear** button in `ExploreFilters`, a visible event count, and `Campus map` / `Create event` shortcuts on `ExplorePage`.

### 5. My Events, Create & Edit Event
- **My Events**: Added a mobile-friendly card layout (`< md`) so users don't have to scroll horizontally on phones, made event titles clickable links, added `"Try again"` buttons on load errors, added `"Clear filters"` / action links to empty states, and added **Edit** (`Pencil`) buttons on open upcoming created events.
- **Create & Edit Event**: Moved the `"Remove image"` button outside the upload `<label>` so clicking trash doesn't reopen the file picker, blocked past dates with `min`, added live character counters for the title (`100`) and description (`2000`), and added `/events/:eventId/edit` (`CreateEventPage` edit mode + `updateEvent` / `deleteEventCover` in `events.api.ts` + `Edit event` button in `EventDetailsHeader`) so creators can update open upcoming events without lowering capacity below `accepted_count`.

### 5b. Memories Social Page (`/memories`)
- Added **Memories** (`src/features/memories/pages/MemoriesPage.tsx`, `MemoryCard.tsx`, `MemoryDetailModal.tsx`, `memories.api.ts`, `memory.types.ts`) and linked it in `LandingNavbar`, `router.tsx`, and completed `EventDetailsCard` views:
  - Displays all past (non-cancelled) events with `All past events` / `I attended` tabs, memory count pill, and a `Most recent` / `Highest rated` / `Most loved` sort dropdown.
  - Upgraded `MemoryCard` with a sharp **Community Photos Carousel** (`aspect-[16/10]`, caption + uploader credit, prev/next arrows, photo counter, and clickable thumbnail strip) and added a **Fullscreen Photo Lightbox** with arrow/keyboard navigation inside `MemoryDetailModal`.
  - Attendees can **rate events** (within the 7-day rating window) and **post or delete memory photos** with captions; all signed-in users can browse photos/reviews and react with hearts and comments.
- **Modern Glass & Depth Polish + SPA Base URL**: Refined `LandingNavbar` (`backdrop-blur-xl`), `Button`, `EventCard`, `MemoryCard`, and `MemoriesPage` with layered rings and soft gradient pills, and updated `<BrowserRouter basename={import.meta.env.BASE_URL}>` in `router.tsx` for clean subpath hosting on GitHub Pages.

### 6. Navigation, Friends & Group Chat
- **Navbar**: Highlighted the desktop `Friend zone` pill when on `/friends` and added hover transitions on the profile button.
- **Friends list**: Removed the redundant `View profile` button, kept a clean single `Remove` button per row, and added a hover overlay/ring + `"View profile"` badge when hovering over a friend's avatar or name to make clicking for their profile obvious.
- **Live friend search**: Updated `FindFriends` (`src/features/friends/components/FindFriends.tsx`) and `friends.api.ts` to perform live debounced partial searches (`GET /users/search?q=...`) as each letter is typed instead of requiring an exact username submit.
- **Group Chat**: Added a live WebSocket status badge (`Live` / `Reconnecting…`) in the header and a **"Jump to latest"** button when scrolled up in message history.
- **Error recovery**: Added a `"Try again"` button to the `EventDetailsPage` and `MyEventsPage` error states.
