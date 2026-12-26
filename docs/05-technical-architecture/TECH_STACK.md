---
title: "Technology Stack Evaluation"
document_id: "LSK-DOC-055"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Technology Stack Evaluation

## 1. Document Purpose

Evaluates the candidate technology stack (not rubber-stamped blindly!) against alternatives, trade-offs, private-app scale, cost, and AI coding-agent ergonomics. **All selections remain `PROPOSED` pending approval in [ARCHITECTURE_DECISION_RECORDS.md](ARCHITECTURE_DECISION_RECORDS.md).**

## 2. Evaluation Summary

| Layer | Proposed Choice | Alternatives Considered | Why Proposed / Trade-Offs | ADR |
|---|---|---|---|---|
| **Language (Shared)** | **TypeScript (`strict: true`)** | JavaScript, Go, Python | Single language across frontend, backend, shared protocol schemas, and pure game engine. Catch invalid state shapes at compile time; strong AI coding-agent accuracy. Trade-off: minor build/config overhead. | `ADR-001` |
| **Frontend Framework** | **Vue 3 (Composition API + Pinia)** | React 19, Svelte 5, Solid | Ergonomic SFCs, built-in scoped CSS/transitions for card animations, lightweight reactivity, clean Pinia stores, aligns with reference ecosystem (`OBS-025`). Trade-off: slightly smaller ecosystem than React, though rich enough for a card game. | `ADR-002` |
| **Build Tool** | **Vite** | Webpack, Nuxt | Near-instant HMR, lean ESBuild/Rollup output, zero SSR complexity needed for a private SPA behind auth. Trade-off: no built-in SSR (unnecessary since SEO/indexing is explicitly undesired — `FR-002`). | `ADR-002` |
| **Styling** | **Tailwind CSS v4** (or CSS custom properties + Tailwind) | Vanilla CSS Modules, UnoCSS | Fast responsive utility styling, consistent spacing/tokens mapped directly to `DESIGN_SYSTEM.md`, tiny purged bundle. Trade-off: long class strings if componentized poorly (mitigated via clean UI primitives). | `ADR-002` |
| **Runtime & HTTP** | **Node.js LTS + Express 5** | Fastify, Hono, Go `net/http` | Mature, boring, massive middleware ecosystem (Helmet, rate-limit, CORS), tiny footprint for 1–20 rooms. Trade-off: Fastify offers slightly higher raw req/s & built-in schema hooks, but raw throughput is irrelevant for a turn-based friends' game (`PP-08`). | `ADR-003` |
| **Real-Time Transport** | **Socket.IO** | Raw `ws`, PartyKit/Cloudflare Durable Objects, Supabase Realtime | Built-in automatic reconnect backoff, rooms abstraction, ACK callbacks, fallback transport if strict proxy blocks WS, well-known TypeScript types. Trade-off: slight protocol overhead vs raw `ws`; worth it for reliable reconnect ergonomics (`SM-05`). | `ADR-003` |
| **Runtime Validation** | **Zod** | Valibot, TypeBox, Ajv | Shared request/socket schemas generating TS types directly; clear validation errors. Trade-off: slightly larger client bundle than Valibot (only import minimal schemas on client). | `ADR-003` |
| **Database** | **PostgreSQL 16+** | SQLite (WAL), MongoDB, Redis | Strong ACID transactions for match results/history, native `JSONB` for versioned game-state snapshots, cheap managed tiers (Neon/Supabase/Railway/Render Postgres or Docker). Trade-off: slightly heavier than SQLite for single-VPS apps. *(Note: SQLite is a viable ultra-lean alternative documented in `ADR-004` if strictly self-hosting on 1 VPS with persistent disk.)* | `ADR-004` |
| **DB Access / Migrations** | **Drizzle ORM** (or `pg` + SQL migrations) | Prisma, Kysely, raw SQL | Lightweight SQL-first TS ORM with clean migration files and zero heavy binary engine. Trade-off: Prisma offers nicer studio DX; Drizzle keeps bundle/cold-starts lean. | `ADR-004` |
| **Unit / Integration Tests** | **Vitest** | Jest | Native Vite/TS speed, drop-in ESM support, clean coverage reporting for the pure game engine. | `ADR-007` |
| **E2E / Multi-Browser Tests** | **Playwright** | Cypress | Native multi-context browser tabs (essential for simulating 2–6 players in one test!), mobile viewport emulation, offline/reconnect simulation, Chromium + WebKit + Firefox coverage. | `ADR-007` |
| **Repo Layout** | **pnpm Workspaces Monorepo** (`packages/shared`, `packages/game-engine`, `apps/web`, `apps/server`) | Single package, Turborepo | Clean compiler-enforced boundary keeping `game-engine` free of Vue/Express/DB (`NFR-014`). No Turborepo needed initially (`PP-08`). | `ADR-001` |

## 3. What We Intentionally Did NOT Adopt (YAGNI)

- **No Redis** in v1.0: Single Node.js server holds active rooms in memory backed by PostgreSQL snapshots (`NFR-004`). Revisit only if running multiple server replicas.
- **No GraphQL / gRPC / microservices:** REST + typed Socket.IO events are simpler and easier to inspect/debug.
- **No Nuxt / Next.js SSR:** Private invite-only SPA requires zero search-engine rendering.
- **Database (`DEC-006`):** **Supabase PostgreSQL** connected via `pg.Pool` (`DATABASE_URL`, auto-SSL). No built-in video/audio or WebRTC stack (`DEC-008`, excluded by owner 2026-12-26).
- **No Kubernetes / Terraform:** Disproportionate to a small private app (`PP-08`).

## 4. Open Technical Choices Requiring Approval

- `ADR-002`: Confirm Vue 3 vs React if owner strongly prefers React.
- `ADR-004`: Confirm PostgreSQL vs SQLite depending on chosen hosting provider ([HOSTING_INFRASTRUCTURE.md](../08-deployment-operations/HOSTING_INFRASTRUCTURE.md)).

## 5. Dependencies

- [ARCHITECTURE_DECISION_RECORDS.md](ARCHITECTURE_DECISION_RECORDS.md)
- [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md)
- [DEPENDENCY_MANAGEMENT.md](../06-development/DEPENDENCY_MANAGEMENT.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial stack evaluation comparing proposed choices vs alternatives. |
