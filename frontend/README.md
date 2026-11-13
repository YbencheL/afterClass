# After Class frontend

University student activity platform built with React, TypeScript, and Vite.
The application currently displays the Vite starter screen. Feature folders
reserve space for future After Class functionality.

## Development

- `npm install` installs the existing dependencies.
- `npm run dev` starts the development server.
- `npm run build` checks TypeScript and creates the production build.
- `npm run lint` runs ESLint.
- `npm run preview` serves the production build locally.

## Source structure

```text
src/
├── main.tsx
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   └── providers.tsx
├── features/
│   ├── auth/
│   ├── events/
│   ├── participation/
│   ├── chat/
│   ├── notifications/
│   └── profiles/
├── shared/
│   ├── ui/
│   ├── layouts/
│   ├── api/
│   ├── hooks/
│   ├── utils/
│   ├── types/
│   └── config/
├── styles/
│   └── globals.css
└── assets/
```

`main.tsx` mounts the application. `app/App.tsx` composes the providers and
screen entry point. `app/providers.tsx` retains React Strict Mode and is the
place for future application-wide context providers. `app/router.tsx` currently
renders the original starter screen; it does not implement URL routing or add
a routing dependency.

## Feature ownership

| Feature | Responsibility |
| --- | --- |
| auth | Registration, sign-in, and session handling |
| events | Discovering, viewing, creating, and editing activities |
| participation | Join requests, approvals, membership, and leaving activities |
| chat | Conversations and messages |
| notifications | Notifications and read state |
| profiles | Student profiles and profile editing |

Keep feature-specific components, hooks, API operations, types, and styles
inside their feature. Add subfolders as real code needs them.

`shared/ui` holds reusable UI components; `shared/layouts` holds reusable page
shells. `shared/api` is for common HTTP transport, while feature endpoints stay
in their owning feature. Generic hooks, utilities, shared types, and application
configuration belong in their respective shared folders. Feature-owned domain
types should remain in the feature rather than moving into shared by default.

Dependencies flow from `app` to `features` to `shared`. Shared code must not
import features or the app. Keep cross-feature imports limited to explicit
public exports when needed. Add infrastructure only when a feature requires it.

`styles/globals.css` preserves the existing global and starter-screen styles
in their original order. Existing images remain in `assets/`, and public icons
remain in `public/`. Empty feature and shared directories contain `.gitkeep`
files so Git preserves the structure.
