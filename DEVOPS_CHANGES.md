# DevOps & Infra Changes

A simple summary of build, seed, and CI/CD automation updates.

## What Changed

- **`Makefile` Seed Target**: Added `make seed` (`$(COMPOSE) exec backend node prisma/seed.js`) to populate the database inside the running backend container.
- **`.env.example`**: Added `COOKIE_SAME_SITE=lax` (set to `none` for cross-origin Render + GitHub Pages deployments).
- **CI/CD & GitHub Pages Guide (`CICD_GITHUB_PAGES.md`)**: Added an easy copy-paste GitHub Actions workflow guide (`.github/workflows/ci-cd.yml`) to automatically validate Prisma/backend syntax, lint and build the frontend, verify Docker Compose builds, and publish the frontend to GitHub Pages with SPA `404.html` routing support.
