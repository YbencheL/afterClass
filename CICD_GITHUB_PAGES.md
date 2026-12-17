# CI/CD & GitHub Pages Guide

A copy-paste ready GitHub Actions workflow that automatically lints, type-checks, builds the full project (Frontend + Backend + Docker Compose), and deploys the frontend to **GitHub Pages** so you get a live shareable link on every push to `main`.

---

## 1. One-Time GitHub Repository Setup

1. Push your repository to GitHub (make sure `main` is your default branch, or update `branches: [main]` below).
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Create the workflow file in your project:

```bash
mkdir -p .github/workflows
```

Then copy the YAML below into **`.github/workflows/ci-cd.yml`**.

---

## 2. Copyable Workflow File (`.github/workflows/ci-cd.yml`)

```yaml
name: AfterClass CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  actions: read
  pages: write
  id-token: write

concurrency:
  group: pages-${{ github.ref }}
  cancel-in-progress: true

jobs:
  ci:
    name: Lint, Build & Docker Check
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Install backend dependencies & validate Prisma
        working-directory: backend
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/afterclass
        run: |
          npm ci
          npx prisma validate
          node --check src/index.js
          node --check src/app.js
          node --check prisma/seed.js

      - name: Install frontend dependencies, lint & build
        working-directory: frontend
        run: |
          npm ci
          npm run lint
          npm run build

      - name: Build Docker Compose services
        run: |
          make cert
          docker compose --env-file .env.example -f infra/docker-compose.yml build

  build-pages:
    name: Build Frontend for GitHub Pages
    needs: ci
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 22
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Setup GitHub Pages
        uses: actions/configure-pages@v5

      - name: Install & build frontend for GitHub Pages
        working-directory: frontend
        env:
          # Set VITE_API_BASE_URL in GitHub Repository Variables if pointing to a hosted backend
          VITE_API_BASE_URL: ${{ vars.VITE_API_BASE_URL || '/api' }}
        run: |
          npm ci
          npx tsc -b
          npx vite build --base="/${{ github.event.repository.name }}/"
          cp dist/index.html dist/404.html

      - name: Upload GitHub Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: frontend/dist

  deploy-pages:
    name: Deploy Frontend to GitHub Pages
    needs: build-pages
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}

    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

---

## 3. Your Live Link & Notes

- After pushing to `main`, open the **Actions** tab to watch `Lint, Build & Docker Check` → `Deploy Frontend to GitHub Pages`.
- Once finished, GitHub prints your live link right inside the workflow summary (and in **Settings → Pages**):
  `https://<your-username>.github.io/<your-repo>/`
- **SPA Routing**: `AppRouter` uses `basename={import.meta.env.BASE_URL}` and the workflow copies `dist/index.html` to `dist/404.html`, so sub-routes work cleanly on GitHub Pages.
- **Backend / API**: GitHub Pages hosts static frontend files only. For authenticated features (login, events, chat, memories) on the hosted link, deploy the `backend` + PostgreSQL container (e.g. Render/Railway/VPS) and set the `VITE_API_BASE_URL` repository variable (**Settings → Secrets and variables → Actions → Variables**). For full local testing with Postgres & Nginx, run:
  ```bash
  make up
  make seed
  ```
