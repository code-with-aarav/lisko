---
title: "Environment Setup"
document_id: "LSK-DOC-073"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Environment Setup

## 1. Document Purpose

Defines prerequisites and the planned local onboarding guide for human developers and AI agent environments once Phase 1 begins. **Do not install dependencies during Phase 0.**

## 2. Planned Prerequisites (Phase 1+)

- **Node.js:** Active LTS (`22.x` recommended at bootstrap; pin via `.nvmrc` / `engines`).
- **Package Manager:** `pnpm` (pinned via `packageManager` field / Corepack).
- **Database (Local):** Docker Desktop / Docker Engine running `postgres:16-alpine` (or local PostgreSQL 16+ installation).
- **Browser Testing:** Playwright Chromium/WebKit/Firefox binaries (installed only in Phase 1).
- **Git:** 2.40+.
- **Recommended Editor:** VS Code with Volar (Vue Official), ESLint, Prettier, Tailwind IntelliSense.

## 3. Planned First-Time Setup Steps (After Phase 1 Scaffold)

```bash
# 1. Install workspace dependencies (exact lockfile)
pnpm install --frozen-lockfile

# 2. Configure local environment variables
cp .env.example .env
# Edit .env with local dev DB URL & random local SESSION_SECRET

# 3. Start local PostgreSQL container
docker compose up -d postgres

# 4. Run database migrations
pnpm db:migrate

# 5. Run dev server + web client
pnpm dev

# 6. Verify health & baseline checks
pnpm typecheck && pnpm lint && pnpm test
```

*(Note for Windows PowerShell users: copy with `Copy-Item .env.example .env` and chain checks with `;` rather than `&&` in PowerShell 5.1.)*

## 4. Planned Local Ports

| Service | Default Local Port | Notes |
|---|---|---|
| Vite Web Dev Server | `5173` | Proxies `/api` and `/socket.io` to server (same-origin dev!) |
| Node.js API / Socket.IO | `3000` | Serves built SPA in production mode |
| PostgreSQL (Docker) | `5432` | Bound to `127.0.0.1:5432` only |

## 5. Troubleshooting Placeholders

Update this section with real issues encountered during bootstrap (e.g., CORS/proxy WS upgrade flags, iOS Safari testing over LAN HTTPS via mkcert/tunnel, Docker port collisions).

## 6. Dependencies

- [ENVIRONMENT_VARIABLES.md](../08-deployment-operations/ENVIRONMENT_VARIABLES.md)
- [TECH_STACK.md](../05-technical-architecture/TECH_STACK.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial planned environment setup guide. |
