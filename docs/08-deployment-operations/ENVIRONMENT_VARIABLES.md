---
title: "Environment Variables"
document_id: "LSK-DOC-088"
version: "0.1.0"
status: "DRAFT"
owner: "Operations"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Environment Variables

## 1. Document Purpose

Authoritative catalog of all planned server/client environment variables, formats, defaults, and secret-handling rules. **Never commit real values or `.env` files to Git.**

## 2. Server Environment Variables (`apps/server` — Zod-validated on boot)

| Variable | Required? | Default (Dev) | Secret? | Purpose |
|---|---|---|---|---|
| `NODE_ENV` | Yes | `development` | No | `development` \| `test` \| `production` |
| `PORT` | No | `3000` | No | HTTP + WebSocket listen port |
| `APP_ORIGIN` | Yes (prod) | `http://localhost:5173` | No | Exact allowed origin for CORS, CSRF, and Socket.IO handshake |
| `TRUST_PROXY` | No | `false` | No | `true` / hop count behind reverse proxy so `req.ip` is accurate |
| `DATABASE_URL` | Yes | *(local Docker URL)* | **Yes** | PostgreSQL connection string (`sslmode=require` in prod) |
| `SESSION_SECRET` | Yes | *(dev-only random)* | **Yes** | ≥ 32-byte random secret for signed cookie integrity |
| `APP_GATE_ENABLED` | No | `false` | No | Enable optional global private-family passcode gate (`OQ-008`) |
| `APP_GATE_PASSCODE` | If gate enabled | `""` | **Yes** | Plaintext or Argon2id hash compared timing-safely |
| `ROOM_LOBBY_TTL_MINUTES` | No | `120` | No | Idle lobby expiry (2 h default) |
| `ROOM_IN_GAME_TTL_HOURS` | No | `24` | No | Preserve abandoned active match for 24 h |
| `HOST_GRACE_SECONDS` | No | `45` | No | Delay before auto-transferring Host crown on disconnect |
| `PUBLIC_URL` | For Google sign-in | — | No | Public site address, no trailing slash. Google redirect URI: `<PUBLIC_URL>/api/v1/auth/google/callback` |
| `GOOGLE_CLIENT_ID` | No | — | No | Turns on *Continue with Google* together with the next variable |
| `GOOGLE_CLIENT_SECRET` | No | — | **Yes** | Google OAuth client secret |
| `GIPHY_API_KEY` | No | — | **Yes** | Turns on GIF search in chat |
| `LOG_LEVEL` | No | `info` | No | `debug` \| `info` \| `warn` \| `error` |
| `FEATURE_SPECIAL_CARDS_WAVE1` | No | `false` | No | Gate Wave 1 special cards (`v1.1+`) |
| `FEATURE_SPECIAL_CARDS_WAVE2` | No | `false` | No | Gate Wave 2 special cards (`v1.2+`) |
| `FEATURE_REACTIONS_ENABLED` | No | `false` | No | Gate card emoji reactions (`v1.1+`) |
| `FEATURE_CHAT_ENABLED` | No | `false` | No | Gate private room text chat (`v1.3+`) |

## 3. Client Build-Time Variables (`apps/web`)

| Variable | Required? | Default | Secret? | Purpose |
|---|---|---|---|---|
| `VITE_APP_TITLE` | No | `Lisko (Private)` | No | Display title (confirm after `DEC-001`) |
| `VITE_API_BASE` | No | `""` (same-origin) | No | Leave blank for same-origin prod serving |

> [!CAUTION]
> **Never put secrets in `VITE_*` variables!** Every `VITE_*` value is embedded publicly in the browser JS bundle.

## 4. Secret Generation & Rotation

- Generate secrets using CSPRNG: e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` (or `openssl rand -base64 32`).
- Maintain a committed `.env.example` containing keys and placeholder comments only.
- Rotate `APP_GATE_PASSCODE` immediately if shared outside the intended friend group; rotate `SESSION_SECRET` if compromise suspected (forces clean re-join).

## 5. Dependencies

- [ENVIRONMENT_SETUP.md](../06-development/ENVIRONMENT_SETUP.md)
- [SECURITY_ARCHITECTURE.md](../05-technical-architecture/SECURITY_ARCHITECTURE.md)
- [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Operations | Initial environment variable catalog and secret hygiene rules. |
