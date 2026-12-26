---
title: "Test Cases"
document_id: "LSK-DOC-081"
version: "0.2.0"
status: "DRAFT"
owner: "QA"
created: "2026-12-25"
last_updated: "2026-12-26"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Test Cases

## 1. Document Purpose

Provides the reusable test-case template and the master v1.0 MVP test-case catalog (`TC-001`–`TC-036`) traced to `AC-*`, `FR-*`, and `GAME-*`. **All test cases are `NOT EXECUTED`.**

## 2. Reusable Test-Case Template

```markdown
### TC-XXX: <Concise Title>
- **Layer:** Unit | Integration | E2E | Manual
- **Trace:** `AC-xxx`, `FR-xxx`, `GAME-xxx`
- **Preconditions:** ...
- **Steps:** 1. ... 2. ...
- **Expected Result:** ...
- **Status:** NOT EXECUTED | PASS | FAIL | BLOCKED
```

## 3. Master Test-Case Catalog (MVP v1.0)

| ID | Area | Scenario Summary | Layer | Trace | Status |
|---|---|---|---|---|---|
| **TC-001** | Deck | Base deck contains exactly 60 unique cards (`4×13` Lizards, 4 Dragons, 4 Snakes); seeded shuffle is repeatable. | Unit | `AC-004`, `GAME-002` | NOT EXECUTED |
| **TC-002** | Dealing | Rounds 1–10 deal exact `r` cards per player (2p..6p); 6p Round 10 deals all 60 cards with zero duplicates. | Unit | `AC-005`, `GAME-003` | NOT EXECUTED |
| **TC-003** | Trump | Random trump selects a valid suit color each round with zero deck cards consumed (`DEC-003`). | Unit | `FR-011`, `GAME-005` | NOT EXECUTED |
| **TC-004** | Bidding | Classic Round 2–10 blocks last bidder value making `sum == roundTricks`; returns `BID_RESTRICTED`. | Unit | `AC-005`, `GAME-007` | NOT EXECUTED |
| **TC-005** | Bidding | Classic Round 1 allows `sum == roundTricks` (`EC-005`). | Unit | `AC-005`, `GAME-007` | NOT EXECUTED |
| **TC-006** | Bidding | Beginner mode allows `sum == roundTricks` in every round 1–10. | Unit | `AC-005`, `OBS-015` | NOT EXECUTED |
| **TC-007** | Bidding | Classic when prior bids already exceed `roundTricks` permits all `0..roundTricks` (`EC-006`). | Unit | `GAME-007` | NOT EXECUTED |
| **TC-008** | Legality | Holding led suit rejects off-suit Lizard with `MUST_FOLLOW_SUIT`. | Unit | `AC-006`, `GAME-010` | NOT EXECUTED |
| **TC-009** | Legality | Holding led suit permits Dragon and Snake (`EC-004`). | Unit | `AC-006`, `GAME-011` | NOT EXECUTED |
| **TC-010** | Legality | Void in led suit permits any card; Dragon/Snake led first leaves `ledSuit = null` until first Lizard (`EC-003`). | Unit | `GAME-009`, `GAME-010` | NOT EXECUTED |
| **TC-011** | Resolution | Two Dragons played → **first** Dragon wins (`EC-002`). | Unit | `AC-006`, `GAME-012` | NOT EXECUTED |
| **TC-012** | Resolution | Trump Lizard beats higher off-suit led Lizard; highest trump wins. | Unit | `GAME-012` | NOT EXECUTED |
| **TC-013** | Resolution | No Dragon & no Trump → highest led-suit Lizard wins; off-suit non-trump loses. | Unit | `GAME-012` | NOT EXECUTED |
| **TC-014** | Resolution | All Snakes played → **first** Snake wins (`EC-001`). | Unit | `GAME-012` | NOT EXECUTED |
| **TC-015** | Scoring | Exact bids: `0/0 → +20`, `1/1 → +30`, `3/3 → +50`, `10/10 → +120`. | Unit | `AC-006`, `GAME-013` | NOT EXECUTED |
| **TC-016** | Scoring | Missed bids: `4/1 → -30`, `0/2 → -20`, `2/3 → -10`; negative total allowed (`EC-008`). | Unit | `AC-006`, `GAME-014` | NOT EXECUTED |
| **TC-017** | Fuzz | 1,000 random legal 2–6p 10-round matches finish cleanly passing `assertStateInvariants`. | Unit | `NFR-015` | NOT EXECUTED |
| **TC-018** | Rooms | Create room returns 6-char unambiguous code & 128-bit fragment invite URL; no `/rooms` list endpoint exists. | Integration | `AC-001`, `FR-001`–`002` | NOT EXECUTED |
| **TC-019** | Rooms | 7th simultaneous join attempt rejected with `ROOM_FULL` (`EC-022`). | Integration | `AC-001`, `FR-004` | NOT EXECUTED |
| **TC-020** | Security | Invalid invite token, locked room, wrong passcode rejected; repeated bad passcodes hit `429 RATE_LIMITED`. | Integration | `AC-016`, `FR-003` | NOT EXECUTED |
| **TC-021** | Authz | Non-host emitting `lobby:start_match`, `kick`, `lock`, `update_config` gets `FORBIDDEN`. | Integration | `AC-003`, `FR-006` | NOT EXECUTED |
| **TC-022** | Security | XSS payload display name (`<script>alert(1)</script>`) stored safely & rendered verbatim as text (`EC-025`). | E2E | `AC-002` | NOT EXECUTED |
| **TC-023** | Privacy | Capture all WS frames & REST payloads for Seat A in 3p match; zero Seat B/C cards or deck array present! | Integration / E2E | `AC-007`, `NFR-005` | NOT EXECUTED |
| **TC-024** | Concurrency | Two simultaneous `game:play_card` with same `commandId` mutate once; second distinct card returns `NOT_YOUR_TURN`. | Integration | `AC-012`, `FR-020`–`021` | NOT EXECUTED |
| **TC-025** | Reconnect | Simulate network drop mid-turn, restore → auto-reconnect + snapshot resync without reload. | E2E | `AC-008`, `NFR-009` | NOT EXECUTED |
| **TC-026** | Multi-tab | Open same `sessionToken` in 2nd tab → 1st tab receives `session:replaced`, zero split-brain (`EC-024`). | E2E | `FR-026` | NOT EXECUTED |
| **TC-027** | Recovery | Kill/restart server process during Round 5 Trick 2 → reloads Postgres snapshot; match finishes Round 10! | Integration / E2E | `AC-011`, `NFR-007` | NOT EXECUTED |
| **TC-028** | Failover | Host disconnects past grace timeout → longest-present guest becomes Host; original returns as Guest (`EC-026`). | Integration | `AC-013`, `FR-027` | NOT EXECUTED |
| **TC-029** | Expiry | Expired idle room rejects old tokens with `ROOM_EXPIRED` and stops WS retry loop. | Integration | `AC-018` | NOT EXECUTED |
| **TC-030** | Rematch | Host triggers rematch from Top-3 podium → scores reset to `0`, Round 1 starts, seats retained. | E2E | `AC-017`, `FR-023` | NOT EXECUTED |
| **TC-031** | Accessibility | Grayscale view distinguishes all 4 suits + trump by shape; keyboard-only full turn works; `prefers-reduced-motion` honored. | E2E / Manual | `AC-009`, `NFR-012` | NOT EXECUTED |
| **TC-032** | Responsive | Zero horizontal overflow & clickable controls on `360×640`, `390×844`, `768×1024`, `1280×720`, `1440×900` with 10-card hand. | E2E | `AC-009`, `NFR-011` | NOT EXECUTED |
| **TC-033** | UX | Opening Rules & Scoreboard drawers during active play never disconnects WS or loses turn prompt. | E2E | `AC-010`, `FR-022` | NOT EXECUTED |
| **TC-034** | IP Hygiene | Repo scan confirms zero copied `playlisko.com` assets & all OSS deps in `THIRD_PARTY_LICENSES.md`. | Manual / Script | `AC-014`, `NFR-019` | NOT EXECUTED |
| **TC-035** | Special Wave 1 | *(v1.1 placeholder)* Unit tests per verified Wave 1 card + interactions (`OBS-038`). | Unit | `FEAT-014` | NOT EXECUTED |
| **TC-036** | Special Wave 2 | *(v1.2 placeholder)* Unit tests per Wave 2 card (incl. Blizzard) + Anaconda+Hedgehog + Stage 0 Salamander + Komodo counting & Lizard Wizard exclusion. | Unit | `FEAT-015` | NOT EXECUTED |

## 4. Dependencies

- [ACCEPTANCE_CRITERIA.md](../04-functional-requirements/ACCEPTANCE_CRITERIA.md)
- [EDGE_CASES.md](../04-functional-requirements/EDGE_CASES.md)
- [QA_STRATEGY.md](QA_STRATEGY.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | QA | Initial 36 test cases (all `NOT EXECUTED`). |
| 0.2.0 | 2026-12-26 | QA | Updated `TC-003` for random trump (`DEC-003`) and `TC-036` for Blizzard, Stage 0 Salamander, Komodo counting, and Lizard Wizard exclusion. |
