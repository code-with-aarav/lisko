---
title: "Task Tracker"
document_id: "LSK-DOC-093"
version: "0.2.0"
status: "ACTIVE"
owner: "Project Management"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Task Tracker

> **Live Spec Authority:** All implemented gameplay, API/WS, and UI contracts live in **`specs/`**.

## Status Summary (2026-12-26)

| Phase / Track | Status | Notes |
| --- | --- | --- |
| **Phase 0.5 — Audit** | `DONE` | Full read-only audit completed; findings tracked (`STR-*`, `DOC-*`, `ENG-*`, `BE-*`, `FE-*`, `SEC-*`). |
| **Phase 1 — Critical Corrections** | `DONE` | `Anaconda` deferred reveal, `BR` Hook Rule, `Raccoon` vs `Anaconda`, physical card tracking, `BR`/`UTBE` exclusion, async `scrypt`, `.env` loader, `room:rename` guard, 4 broken links fixed, `specs.zip` & unused `zod` removed. |
| **Phase 2 — Core Gameplay Completion** | `DONE` | `room:set_team`, balanced `2v2`/`3v3`, `winningTeam`, `standings`, `MAX_CHAIN_DEPTH` log, `destroyedBy`, strengthened `assertStateInvariants`, dead-code cleanup. |
| **Phase 3 — Multiplayer Reliability** | `DONE` | `schema_migrations` (`v1`–`v2`), `room_snapshots` & boot hydration, enriched `matches`, `turnTimerSeconds`, per-socket rate limits, seated guards, `room:chat_history`, single `game:state` emit, graceful shutdown, `packages/*` dev watch. |
| **Phase 4 — UI/UX Completion** | `DONE` | Decomposed `App.tsx`/`LobbyView.tsx`, `ErrorBoundary`, `AvatarPicker`, `Lock room`, `Max players`, `InGameChatDrawer`, dark-only UI, honest copy, `serverNow` clock offset, scoped `Anaconda` burst. |
| **Phase 5 — Testing & Security** | `IN REVIEW` | Shared `/preview`+`/join` lockout, `TRUST_PROXY`, CSP/HSTS, CSRF check, `auth_sessions` v3 TTL, verified Postgres TLS default, limiter eviction, per-IP room cap, `/api/v1/ready`, ESLint, CI, server/web/Playwright tests, doc reconciliation. |
| **Phase 6 — Deployment & Release** | `NOT STARTED` | Pending owner review of Phase 5, hosting config, and staging soak test (Supabase DB & verified TLS now live). |

## Remaining External / Deferred Items

| Item | Status | Notes |
| --- | --- | --- |
| Live Supabase PostgreSQL connection & migration test | `DONE` | Connected `ndditehcdziyniahegrb` (`ap-south-1`, Postgres 17) via Session pooler + verified TLS (`prod-ca-2021.crt` in `DATABASE_CA_CERT`); RLS enabled on all 5 tables; `/api/v1/ready`, auth, and `room_snapshots` round-trips verified. |
| Custom card artwork & lobby GIF picker | `PAUSED` | Awaiting owner-supplied assets. |
| Full rewrite of Phase 0 archived `docs/` files | `DEFERRED` | Superseded files carry archive banners pointing to `specs/`. |
