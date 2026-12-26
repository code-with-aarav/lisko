---
title: "Architecture Decision Records (ADRs)"
document_id: "LSK-DOC-068"
version: "0.2.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-26"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Architecture Decision Records (ADRs)

> **Authoritative Source:** Single source of truth for **technical architecture decisions** (`ADR-001`–`ADR-010`). Changing an approved ADR requires adding a superseding ADR.

## 1. Status Overview

> [!NOTE]
> `ADR-001`–`ADR-009` are **`ACCEPTED` (2026-12-26)** per owner build-gate approval (`DEC-010`, `DEC-006` Supabase PostgreSQL). `ADR-002` uses **React 18** (superseding the earlier Vue 3 draft). `ADR-010` is **REJECTED / REMOVED** (`DEC-008` — no video/audio chat).

| ADR ID | Title | Status |
|---|---|---|
| `ADR-001` | Monorepo with TypeScript (`strict: true`) & pnpm Workspaces | ACCEPTED |
| `ADR-002` | React 18 + Vite + Tailwind CSS for Frontend | ACCEPTED |
| `ADR-003` | Node.js LTS + Express 5 + Socket.IO + Zod Modular Monolith | ACCEPTED |
| `ADR-004` | PostgreSQL (`pg` parameterized SQL; optional in-memory dev fallback) | ACCEPTED |
| `ADR-005` | Guest Seat Sessions + URL-Fragment Invite Tokens + Optional Room Passcode (`DEC-005`) | ACCEPTED |
| `ADR-006` | Pure Deterministic Game-Engine Package Decoupled from I/O | ACCEPTED |
| `ADR-007` | Vitest (Unit/Integration) + Playwright (Multi-Context E2E) | ACCEPTED |
| `ADR-008` | Versioned Full Sanitized Projections Over JSON-Patch Deltas | ACCEPTED |
| `ADR-009` | Same-Origin Deployment & No Redis in v1.0 | ACCEPTED |
| `ADR-010` | Video/Audio Communications Integration | **REJECTED / REMOVED (`DEC-008`)** |

## 2. Detailed Records

### ADR-001: Monorepo with TypeScript (`strict: true`) & pnpm Workspaces
- **Context:** Shared card types, Zod schemas, error codes, and game rules must stay aligned between server and client.
- **Options:** (A) Separate repos; (B) Single flat app; (C) `pnpm` workspaces (`packages/shared`, `packages/game-engine`, `apps/server`, `apps/web`).
- **Decision (Proposed):** Option C. Enforces zero-I/O boundary on `game-engine` while keeping single-repo simplicity for AI coding agents.
- **Trade-offs:** Minor initial workspace config; no Turborepo overhead needed yet.

### ADR-002: React 18 + Vite + Tailwind CSS
- **Context:** Interactive card game needs snappy animations, responsive layout, clean state management, zero SSR.
- **Decision (Accepted 2026-12-26):** React 18 + Vite + TypeScript + Tailwind CSS v4 (superseding earlier Vue 3 draft per owner decision `DEC-010`). Uses React `useReducer`/`useState` and lightweight CSS transitions to avoid unnecessary dependencies.
- **Trade-offs:** Keeps bundle small and aligned with the earlier React prototype.

### ADR-003: Node.js LTS + Express 5 + Socket.IO + Zod Modular Monolith
- **Context:** Real-time 2–6 player turns, robust auto-reconnect, low operational burden.
- **Options:** (A) Express + Socket.IO; (B) Fastify + raw `ws`; (C) Go + Gorilla WS; (D) Serverless / Durable Objects.
- **Decision (Proposed):** Option A — Socket.IO removes fragile hand-rolled reconnect/ACK plumbing; Express + Zod are widely understood by developers & AI agents.
- **Trade-offs:** Slightly higher protocol overhead than raw `ws` (irrelevant for 1–20 rooms).

### ADR-004: PostgreSQL 16+ with Drizzle ORM
- **Context:** Need ACID match history, restart-safe `JSONB` snapshots, and future user/preset relations.
- **Options:** (A) PostgreSQL + Drizzle; (B) SQLite (WAL) + Drizzle; (C) Prisma + Postgres; (D) MongoDB.
- **Decision (Proposed):** Option A for managed PaaS friendliness (Neon/Supabase/Railway/Render Postgres have ephemeral app disks!). *Re-evaluate Option B (SQLite) only if deploying on a dedicated single VPS with backed-up persistent volume.*
- **Trade-offs:** Slightly higher ops/tier dependency vs zero-daemon SQLite.

### ADR-005: Guest Seat Sessions + URL-Fragment Invite Tokens
- **Context:** Private friend group needs instant entry without signup walls yet strong privacy against strangers.
- **Options:** (A) Mandatory accounts/OAuth; (B) Plain room code only; (C) Fragment-borne 128-bit invite token + optional passcode + `HttpOnly` guest session cookie (optional accounts v1.3).
- **Decision (Proposed):** Option C — frictionless on phones, prevents referrer/log leaks of invite secrets.
- **Trade-offs:** Cross-device stats wait for optional accounts in v1.3.

### ADR-006: Pure Deterministic Game-Engine Package
- **Context:** Exact rule parity and 18 special cards create high bug risk if mixed with Socket.IO/frontend code.
- **Decision (Proposed):** Strict pure `(state, cmd, rng) -> (nextState, events)` module with zero framework/time/random/I/O imports (`NFR-014`).
- **Trade-offs:** Extra boilerplate mapping commands & projections; massive payoff in unit testability and bug prevention.

### ADR-007: Vitest + Playwright
- **Context:** Need fast deterministic engine tests AND real multi-player (2–6 tabs) + mobile/offline E2E tests.
- **Decision (Proposed):** Vitest for unit/integration + Playwright for multi-context E2E.
- **Trade-offs:** Playwright browser downloads add CI minutes; run full matrix on release/PR to main.

### ADR-008: Versioned Full Sanitized Projections
- **Context:** Desync bugs from missed JSON-patch deltas ruin multiplayer card games.
- **Decision (Proposed):** Send full sanitized seat state (~2–8 KB) + discrete animation `events[]` with monotonic `stateVersion`.
- **Trade-offs:** Negligibly higher bandwidth for 6-player rooms in exchange for rock-solid zero-drift correctness.

### ADR-009: Same-Origin Deployment & No Redis in v1.0
- **Context:** Expected scale is 1–3 concurrent rooms (ceiling tested ≥ 20 rooms).
- **Decision (Proposed):** Serve built SPA + REST + WSS from one Node.js service behind TLS; omit Redis until multi-replica scaling is actually required.
- **Trade-offs:** Single node restart briefly pauses active matches (mitigated by PostgreSQL snapshots).

### ADR-010: Video/Audio Communications Integration (REMOVED)
- **Decision (2026-12-26):** **REJECTED / REMOVED (`DEC-008`).** Owner explicitly excluded all built-in video/audio chat and WebRTC features from this private recreation. Text room chat remains implemented over Socket.IO.

## 3. Dependencies

- [TECH_STACK.md](TECH_STACK.md)
- [DECISION_LOG.md](../09-project-management/DECISION_LOG.md)

## 4. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial 10 proposed ADRs awaiting human approval. |
| 0.2.0 | 2026-12-26 | Engineering | Accepted `ADR-001`–`ADR-009`; switched `ADR-002` to React 18 + Vite + Tailwind CSS per owner decision `DEC-010`. |
