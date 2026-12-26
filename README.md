---
title: "Lisko — Repository Guide"
document_id: "LSK-DOC-002"
version: "0.2.0"
status: "ACTIVE"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Lisko — Private Multiplayer Card Game

> **Current Status:** Phases 0.5–5 complete (working full-stack monorepo, hardened security, automated unit/integration/component/E2E tests, ESLint & CI). Next gate: **Phase 6 — Deployment & Release**.
> **Stack (`DEC-010`, `ADR-001`–`009`):** React 18 + TypeScript + Vite 6 + Tailwind CSS v4 · Node.js + Express 5 + Socket.IO 4 · Supabase PostgreSQL (`pg`, optional in-memory fallback) · `@lisko/shared` (Zod) · pure `@lisko/game-engine`.
> **Access Model (`DEC-014`, `DEC-017`, `DEC-018`):** Private code-only **6-letter (`A–Z`)** room codes (`crypto.randomInt`), no passcode, no invite token, no public room directory. Shared `10 failed attempts/min/IP` limit across `/preview` & `/join`. Video/audio chat excluded (`DEC-008`).

## Authoritative Live Spec (`specs/`)

All implemented rules, card definitions, edge cases, scoring, multiplayer contracts, and UI bindings live in **`specs/`**:

- [specs/GAME_RULES.md](specs/GAME_RULES.md) — Player count, 10 rounds, bidding, follow-suit, modes (`Battle Royale`, `Teams`, `Twister`, `Until The Bitter End`, `Secret guessing`).
- [specs/CARD_CATALOG.md](specs/CARD_CATALOG.md) — Locked `60` base (`52` numbered + `4` Dragons + `4` Snakes) / `102` max deck (`card_inventory_updated_ranges.xlsx`), 18 special cards.
- [specs/RESOLUTION_AND_EDGE_CASES.md](specs/RESOLUTION_AND_EDGE_CASES.md) — Deterministic trick resolver, `Salamander` Stage 0 void, `Komodo` count, `Anaconda` deferred reveal, `Raccoon`, `Hedgehog`, `MAX_CHAIN_DEPTH`.
- [specs/SCORING_SYSTEM.md](specs/SCORING_SYSTEM.md) — Exact/miss formulas, `Risk it!`, 5 Room Challenges (`DEC-009`), shared-rank tiebreaker (`DEC-004`).
- [specs/MULTIPLAYER_AND_STATE_SPEC.md](specs/MULTIPLAYER_AND_STATE_SPEC.md) — REST/WS contracts, `room_snapshots`, `schema_migrations`, turn timer, rate limits, security headers, `/api/v1/ready`.
- [specs/UI_RULE_BINDINGS.md](specs/UI_RULE_BINDINGS.md) — Phase-to-view mapping, prompt modals, `InGameChatDrawer`, `AvatarPicker`, `ErrorBoundary`, dark-only theme.

> Legacy Phase 0 research and draft architecture files under `docs/` referencing Vue 3, Drizzle ORM, passcodes, invite tokens, global gates, or `TRUMP_SELECTION` carry a `Superseded / Archived (Phase 0)` notice pointing to `specs/`.

## Repository Structure

```text
apps/
  server/   # Express 5 + Socket.IO + pg (Supabase SSL, migrations v1–v3, snapshots, async scrypt)
  web/      # React 18 + Vite 6 + Tailwind v4 SPA (dark-only UI, ErrorBoundary, Vitest + RTL)
packages/
  shared/      # Zod schemas, DTOs, card catalog & SpecialRules normalizer
  game-engine/ # Pure deterministic rules engine (zero framework/I/O/time/random globals)
specs/      # 6 canonical live spec documents
tests/e2e/  # Playwright multi-client smoke test
docs/       # Governance (DECISION_LOG, TASK_TRACKER, DOCUMENTATION_AUDIT) + Phase 0 archive
```

## Key Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Builds `shared` + `game-engine` then watches all 4 workspaces in parallel |
| `pnpm typecheck` | Runs `tsc --noEmit` across all workspaces (`strict: true`) |
| `pnpm lint` | Runs flat ESLint across TypeScript/React sources |
| `pnpm build` | Builds `shared` → `game-engine` → `server` → `web` |
| `pnpm test` | Runs Vitest across `@lisko/game-engine`, `@lisko/server`, and `@lisko/web` |
| `pnpm test:e2e` | Runs Playwright multi-client E2E smoke test |
| `pnpm start` | Runs built server (`node --env-file-if-exists=.env dist/index.js`) |

## Governance Files

- [AGENTS.md](AGENTS.md) — Operating rules for AI coding agents and contributors.
- [DECISION_LOG.md](docs/09-project-management/DECISION_LOG.md) — Product & scope decisions (`DEC-001`–`DEC-018`).
- [TASK_TRACKER.md](docs/09-project-management/TASK_TRACKER.md) — Current execution progress (Phases 0.5–5).
- [CHANGELOG.md](CHANGELOG.md) & [CONTRIBUTING.md](CONTRIBUTING.md).
- [DOCUMENTATION_AUDIT.md](docs/DOCUMENTATION_AUDIT.md) — Documentation audit & Phase 5 reconciliation note.
