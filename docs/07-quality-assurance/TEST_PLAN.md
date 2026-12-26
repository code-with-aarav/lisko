---
title: "Test Plan"
document_id: "LSK-DOC-080"
version: "0.1.0"
status: "DRAFT"
owner: "QA"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Test Plan

## 1. Document Purpose

Concrete test plan for **MVP Release v1.0** covering scope, environments, browser/device matrix, entry/exit criteria, and test deliverables.

## 2. Test Scope (v1.0 MVP)

- **In scope:** Private rooms, invite tokens, optional passcodes, guest join, lobby/host controls, 60-card base game, Classic & Beginner modes, trump selection, bidding restrictions, following suit, trick resolution, scoring, hidden-hand privacy, reconnection, host transfer, server restart recovery, responsive UI, accessibility basics, basic performance baseline.
- **Not in the first playable increment:** Some special cards, additional modes, social features, statistics, and practice features may be sequenced later. They remain required parity test areas whenever verified in the selected baseline; they are not product exclusions.

## 3. Environments & Browser/Device Matrix

| Environment | Purpose | Database |
|---|---|---|
| Local / CI | Automated Vitest + Playwright | Ephemeral Docker PostgreSQL 16 |
| Staging | Release candidate smoke + mobile phone LAN/HTTPS check | Dedicated staging DB |
| Production (Private Alpha/Beta) | Real friend-group evening sessions | Prod DB + daily backup |

**Browser Matrix:**
- Desktop: Chrome (latest), Edge (latest), Firefox (latest), Safari macOS (latest).
- Mobile/Tablet: Safari iOS (latest, incl. app-switch!), Chrome Android (latest), iPadOS Safari.
- Viewports: `360×640`, `390×844`, `768×1024`, `1280×720`, `1440×900`, `2560×1440`.

## 4. Entry & Exit Criteria

- **Entry to QA Cycle:** Feature code complete, `typecheck` + `lint` pass, deployable to Staging.
- **Exit for v1.0 Release:**
  - All `Must` automated tests (`TC-001`–`TC-034`) passing.
  - Zero open S0/S1 defects ([BUG_TRACKING.md](BUG_TRACKING.md)).
  - At least 2 real 10-round Alpha/Beta matches completed with desktop + mobile players.
  - Unverified live-research items resolved or explicitly flagged & agreed.

## 5. Planned Test Suite Structure (Phase 1+)

- `packages/game-engine/tests/*.test.ts` — rules, scoring, FSM, fuzz simulation, privacy projector.
- `apps/server/tests/*.test.ts` — REST, auth, rate limit, room lock concurrency, DB persistence/hydration.
- `tests/e2e/*.spec.ts` — multi-player match, reconnect, mobile overflow, keyboard/axe.

## 6. Current Execution Status

**`NOT STARTED` — Phase 0 documentation only. Zero test executions performed.**

## 7. Dependencies

- [QA_STRATEGY.md](QA_STRATEGY.md)
- [TEST_CASES.md](TEST_CASES.md)
- [GAMEPLAY_TESTING.md](GAMEPLAY_TESTING.md)
- [MULTIPLAYER_TESTING.md](MULTIPLAYER_TESTING.md)
- [PERFORMANCE_TESTING.md](PERFORMANCE_TESTING.md)

## 8. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | QA | Initial v1.0 MVP test plan. |
