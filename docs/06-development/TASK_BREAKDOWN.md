---
title: "Task Breakdown"
document_id: "LSK-DOC-077"
version: "0.2.0"
status: "DRAFT"
owner: "Project Management"
created: "2026-12-25"
last_updated: "2026-12-26"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Task Breakdown

> **Authoritative Source:** Single source of truth for **implementable development task definitions** (`TASK-000A`–`TASK-000C` and `TASK-001` onward). Live completion status lives solely in [TASK_TRACKER.md](../09-project-management/TASK_TRACKER.md).

## 1. Document Purpose

Breaks roadmap phases and functional requirements into granular, dependency-ordered tasks ready for human developers or AI coding agents once Phase 0 sign-off completes.

## 2. Phase 0 — Research & Approval Gate Tasks

| Task ID | Task | Deliverable / Trace | Depends On | Size |
|---|---|---|---|---|
| **TASK-000A** | Live Solo Audit of `playlisko.com` | Restore Chrome remote debugging; inspect `SCR-001`–`SCR-006`, `SCR-014`, resolve `OBS-026`–`OBS-029`, `OBS-031`, `OBS-036`, `OBS-037`. | Browser access | M |
| **TASK-000B** | Live 2–6 Player Parity Playtest | Record `OBS-009` (trump), `OBS-012`/`040` (bonus), `OBS-032`–`035`, `OBS-038`–`039`; update `GAME_RULEBOOK.md` & `CARD_CATALOG.md`. | `TASK-000A` + friends | M |
| **TASK-000C** | Owner Approval Gate | Approve `DEC-001`–`DEC-010`, `ADR-001`–`ADR-010`, `PRD.md`, `PRODUCT_SCOPE.md`. | `TASK-000A`, `TASK-000B` | S |

## 3. Implementation Track A — First Playable Private Build

These tasks produce an early playable increment, not the completed full recreation. Do not use this milestone as a reason to exclude later original-baseline features from the final target.

| Task ID | Area | Task | Linked IDs | Depends On | Size |
|---|---|---|---|---|---|
| **TASK-001** | Repo | Scaffold `pnpm` monorepo (`shared`, `game-engine`, `server`, `web`), TS strict, ESLint, Prettier, Vitest, Docker Compose Postgres. | `ADR-001`, `NFR-014` | `TASK-000C` | M |
| **TASK-002** | Shared | Define card, room, match, command, error code, and projection Zod schemas & TS types. | `FR-001`–`030`, `ADR-003` | `TASK-001` | M |
| **TASK-003** | Engine | Seeded RNG adapter + 60-card base deck builder + Fisher-Yates shuffle + unit tests. | `GAME-002`, `FR-009`, `TC-001` | `TASK-002` | S |
| **TASK-004** | Engine | Random trump selection module (`DEC-003`) + unit tests. | `GAME-005`, `FR-011` | `TASK-003` | S |
| **TASK-005** | Engine | Bidding validation & Classic last-bidder restriction (skip R1; Beginner skips all) + tests. | `GAME-006`, `GAME-007`, `FR-012` | `TASK-003` | S |
| **TASK-006** | Engine | Following-suit legality (`getPlayableCardIds`) + Dragon/Snake exemption + tests. | `GAME-009`–`011`, `FR-013`, `FR-019` | `TASK-003` | S |
| **TASK-007** | Engine | Base trick resolution hierarchy + scoring math + tie/podium ranking + tests. | `GAME-012`–`016`, `FR-014`–`016` | `TASK-004`–`006` | M |
| **TASK-008** | Engine | Top-level FSM reducer (`createInitialMatch`, `applyCommand`), idempotency helper, `projectForSeat`, invariant checker + full 10-round simulation tests. | `ADR-006`, `FR-017`, `FR-020`, `NFR-015` | `TASK-007` | L |
| **TASK-009** | Server/DB | Drizzle schema & SQL migrations for 6 MVP tables + repos + health/ready endpoints. | `DATABASE_SCHEMA.md`, `FR-030` | `TASK-001`, `TASK-002` | M |
| **TASK-010** | Server | Express app, Helmet/CSP, rate limiting, optional global gate, room create/preview/join/leave/rules REST routes, hashed invite/session tokens. | `FR-001`–`005`, `ADR-005` | `TASK-009` | M |
| **TASK-011** | Server | Socket.IO gateway, handshake auth, `RoomManager`, FIFO `roomLock`, `roomCoordinator`, `projector`, multi-tab replace. | `FR-006`–`008`, `FR-017`–`021` | `TASK-008`, `TASK-010` | L |
| **TASK-012** | Server | Reconnection recovery, host auto-transfer timer, idle TTL sweep, graceful shutdown, startup DB hydration. | `FR-025`–`030`, `NFR-007`, `NFR-009` | `TASK-011` | L |
| **TASK-013** | Design | Create original MVP assets (`AST-001`–`AST-008`): logo, 4 suit emblems, card frames, Dragon/Snake art, card back, synthesized SFX. | `CON-001`, `DESIGN_SYSTEM.md` | `TASK-000C` | M |
| **TASK-014** | Web | Vite + Vue 3 + Pinia + Tailwind setup, design tokens, UI primitives, `api.client`, `socket.client`, `session`/`connection`/`room`/`prefs` stores. | `ADR-002`, `FRONTEND_ARCHITECTURE.md` | `TASK-002`, `TASK-013` | M |
| **TASK-015** | Web | Home / Private Gate, Create Room modal, Join Room view (fragment token extraction), active-session resume card. | `SCREEN_SPECIFICATIONS.md` | `TASK-010`, `TASK-014` | M |
| **TASK-016** | Web | Lobby view: share/copy link, player seats, connection badges, mode selector, lock/kick/transfer/start controls. | `FR-006`–`008` | `TASK-011`, `TASK-015` | M |
| **TASK-017** | Web | Active Game Table: responsive opponent ring, Trump Pill, center pile, BidPicker, fanned hand, mobile preview+confirm, in-flight lock. | `FR-019`, `FR-024`, `RESPONSIVE_BEHAVIOUR.md` | `TASK-011`, `TASK-014` | L |
| **TASK-018** | Web | Rules/Card Ref drawer, Scoreboard matrix, Trick Log, Round Summary overlay, Top-3 Podium, Rematch controls, Reconnect banners. | `FR-016`, `FR-022`, `FR-023` | `TASK-017` | M |
| **TASK-019** | Web | Keyboard roving focus, ARIA labels/live regions, reduced-motion fallbacks, Web Audio SFX integration. | `ACCESSIBILITY.md`, `NFR-012` | `TASK-017`, `TASK-018` | M |
| **TASK-020** | QA | Playwright multi-context E2E (2–6 players full match, privacy leak check, duplicate click, mobile 360px, reconnect & server restart recovery). | `TEST_PLAN.md`, `AC-001`–`018` | `TASK-012`, `TASK-019` | L |
| **TASK-021** | Ops | Dockerfile, prod config, TLS host setup, DB backup script + restore drill, monitoring ping, Private Alpha & Beta rollout. | `DEPLOYMENT_PLAN.md`, `NFR-017` | `TASK-020` | M |

## 4. Implementation Track B — Remaining Reference-Baseline Parity

These tasks are part of the approved final recreation scope whenever their linked features are verified in the selected baseline. Expand task definitions and add any missing tasks after the complete reference inventory is approved.

| Task ID | Phase | Summary |
|---|---|---|
| **TASK-022** | Track B | Implement pluggable `SpecialCardHandler` pipeline (`FEAT-013`). |
| **TASK-023** | Track B | Implement Wave 1 specials: Hedgehog, Iguana, Chameleon, Egg, Golden Egg, Lizard Wizard, T-Rex + unit tests (`FEAT-014`). |
| **TASK-024** | Track B | Custom deck configurator UI + card reactions (`FEAT-019`, `FEAT-021`). |
| **TASK-025** | Track B | Implement Wave 2 specials: Crocodile, Raccoon, Copycat, Golden Retriever, Unicorn, Komodo Dragon, Anaconda, Squirrel, Armadillo, Salamander, Blizzard (`FEAT-015`). |
| **TASK-026** | Track B | Battle Royale, Candy Mountain, Go Big Or Go Home modes (`FEAT-016`–`018`). |
| **TASK-027** | Track B | Saved house-rule presets (`FEAT-020`). |
| **TASK-028** | Track B | Ephemeral private room text chat (`FEAT-022`). |
| **TASK-029** | Track B | Optional turn timers, AFK indicator, host pause/resume (`FEAT-023`). |
| **TASK-030** | Track B | Optional friend accounts, match history archive, group leaderboard (`FEAT-024`, `FEAT-025`). |
| **TASK-031** | Track B | Solo 5-round practice AI + optional bot takeover (`FEAT-026`, `FEAT-027`). |
| **TASK-032** | Track B | Interactive tutorial (`FEAT-028`), spectator mode (`FEAT-029`), free themes (`FEAT-030`), PWA (`FEAT-031`), replays (`FEAT-033`), subject to baseline verification for original features. |
| **TASK-033** | Track B | Implement baseline account and player-profile behavior if verified (`FEAT-037`). |
| **TASK-034** | Track B | Implement baseline progression, quests, and virtual-currency behavior if verified; assess any real-money/store elements separately (`FEAT-038`). |
| **TASK-035** | Track B | Implement baseline rankings/leaderboards with private-group visibility adaptation (`FEAT-039`). |
| **TASK-036** | Track B | Implement baseline cosmetic inventory, unlocks, card backs, and themes using original replacement assets (`FEAT-040`). |
| **TASK-037** | — | ~~Voice/video communication~~ — Cancelled/removed per `DEC-008` (2026-12-26). |

## 5. Dependencies

- [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md)
- [TASK_TRACKER.md](../09-project-management/TASK_TRACKER.md)
- [MILESTONES.md](../09-project-management/MILESTONES.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Project Management | Initial granular MVP + post-MVP task breakdown. |
| 0.2.0 | 2026-12-26 | Project Management | Updated `TASK-004` to random trump only (`DEC-003`) and added Blizzard to `TASK-025` (18 specials total). |
