---
title: "Deployment Plan"
document_id: "LSK-DOC-086"
version: "0.1.0"
status: "DRAFT"
owner: "Operations"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Deployment Plan

## 1. Document Purpose

Defines lean, repeatable deployment workflows for development, staging, and production environments appropriate for a private friend-group web application.

## 2. Environments

| Environment | Purpose | Hosting Shape | TLS | Data |
|---|---|---|---|---|
| **Local Dev** | Active coding & unit tests | Vite (`:5173`) + Node (`:3000`) + Docker Postgres (`:5432`) | HTTP local (or `mkcert` for iOS test) | Disposable seed/test data |
| **Staging** | Pre-release QA & phone tests | Low-cost PaaS service / small VPS + separate DB | Managed HTTPS/WSS | Disposable QA data |
| **Production (Private)** | Friend-group game nights | Single Node.js container serving SPA + API + WSS + Postgres 16 | Managed HTTPS/WSS | Real match history + daily backups |

## 3. Single-Service Production Build (`Dockerfile` Strategy)

1. **Stage 1 (`builder`):** Install workspace deps (`pnpm install --frozen-lockfile`), build `packages/shared`, `packages/game-engine`, `apps/server` (TS → JS), and `apps/web` (Vite static bundle).
2. **Stage 2 (`runtime`):** Slim `node:22-alpine` non-root user, production deps only, compiled server JS + `apps/web/dist` served statically from Express (**same-origin!**).
3. Healthcheck targets `GET /api/v1/ready`.

### Render Blueprint (`render.yaml`)

1. Render Dashboard → **New → Blueprint** → select this repository.
2. Enter `DATABASE_URL` (Supabase **Session pooler** URI) and `DATABASE_CA_CERT` (Supabase CA PEM). Never commit either value.
3. Verify `/api/v1/ready` returns `{"ok":true,"db":"ok"}` (`"db":"memory"` means `DATABASE_URL` is missing and nothing is saved), then create a room and join it from a second device.

### Public address on Vercel (`vercel.json`)

Players use `https://lisko.vercel.app`. Vercel serves the SPA and proxies `/api/*` to `https://lisko.onrender.com`, so auth cookies stay first-party. The Vercel build variable `VITE_SOCKET_URL` connects Socket.IO directly to Render; if it is unset, `/socket.io/` is proxied too. If the Render address changes, update `vercel.json` and `VITE_SOCKET_URL`; if the public address changes, update `CORS_ORIGIN` in the `Dockerfile`.

> [!WARNING]
> Without those rewrites, deploying only `apps/web/dist` to a static host (e.g. Vercel) loads the home page, but `/api/*`, `/socket.io/*` and `/room/CODE` return 404, so rooms cannot be created.

The free plan sleeps after 15 minutes without inbound traffic and takes about a minute to wake; use an always-on plan for uninterrupted game nights.

## 4. Deployment Workflow (CI/CD — e.g., GitHub Actions)

```mermaid
flowchart LR
    PR["Push / PR"] --> CI["CI Checks\n(typecheck, lint, Vitest,\naudit, Vite build)"]
    CI --> Main["Merge to main\n(or Release Tag)"]
    Main --> Stg["Deploy Staging\n+ Run DB Migrate\n+ Smoke Test"]
    Stg --> Approve{"Manual Owner\nApproval"}
    Approve --> Backup["Pre-Migrate DB Backup"]
    Backup --> Prod["Deploy Prod\n(Drain notice if breaking)"]
    Prod --> Verify["Verify /health & /ready\n+ Quick Room Smoke"]
```

## 5. Safe Rollout & Rollback Steps

- **Before deploying breaking engine change:** Temporarily disable new-room creation via maintenance notice; wait for active matches to finish.
- **Rollback:** Re-deploy previous immutable image/commit tag; restore pre-migration DB snapshot only if a destructive migration occurred (avoid destructive migrations in-place — use expand/contract!).

## 6. Dependencies

- [HOSTING_INFRASTRUCTURE.md](HOSTING_INFRASTRUCTURE.md)
- [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md)
- [BACKUP_RECOVERY.md](BACKUP_RECOVERY.md)
- [RELEASE_STRATEGY.md](../01-product-strategy/RELEASE_STRATEGY.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Operations | Initial lean same-origin deployment plan. |
