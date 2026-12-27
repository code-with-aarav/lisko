---
title: "Functional Requirements"
document_id: "LSK-DOC-042"
version: "0.2.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-26"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Functional Requirements

> **Authoritative Source:** Single source of truth for **functional system behavior** (`FR-001`–`FR-061`). Game rules live in [GAME_RULEBOOK.md](../02-reverse-engineering/GAME_RULEBOOK.md); product intent lives in [PRD.md](../01-product-strategy/PRD.md).

## 1. Document Purpose

Specifies testable, implementation-ready functional requirements covering room lifecycle, gameplay, multiplayer sync, reconnection, edge-case defense, and post-MVP expansions.

## 2. Requirements Registry (`FR-001` – `FR-061`)

### 2.1 Private Rooms & Access (`PRD-001`, `PRD-002`, `PRD-003`)

| ID | Requirement | Type | Priority | Trace |
|---|---|---|---|---|
| **FR-001** | System SHALL allow creating a private room immediately (no name/passcode prompt) returning a unique 6-letter (`A–Z`) room code generated via `crypto.randomInt` (case-insensitive, unique among active rooms; `DEC-017`, `DEC-018`). | APPROVED | Must | `FEAT-001`, `US-001`, `AC-001` |
| **FR-002** | System SHALL NOT expose any public room directory, browse endpoint, or search-engine-indexed room pages. | PROPOSED | Must | `FEAT-001`, `AC-001` |
| **FR-003** | *(Removed per `DEC-018`)* No room passcode or invite token is required; private rooms rely on 6-letter codes, no public directory, and 10 failed joins/min/IP rate limiting. | APPROVED | — | `DEC-018` |
| **FR-004** | System SHALL cap active seated players per room at **min 2, max 6** (`OBS-002`). Attempting a 7th join returns `ROOM_FULL`. | ORIGINAL | Must | `FEAT-001`, `GAME-001` |
| **FR-005** | System SHALL allow guests to join with a display name (trimmed, 1–20 printable chars, XSS-escaped) and issue an opaque seat-bound `sessionToken` without requiring email/password. | PROPOSED | Must | `FEAT-002`, `US-002`, `AC-002` |
| **FR-006** | System SHALL designate the room creator as initial **Host**, authorizing them to edit config, lock/unlock room, kick seated players, pause/resume match, abort match, start game, and trigger rematch. | PROPOSED | Must | `FEAT-003`, `US-003`, `AC-003` |
| **FR-007** | System SHALL auto-transfer Host role to the longest-present connected player if the Host leaves or stays disconnected past the host-grace timeout. | PROPOSED | Must | `FEAT-003`, `FR-027` |
| **FR-008** | System SHALL allow starting a match without a manual "Ready" button when `2 ≤ connected players ≤ 6` (`OBS-018`). | ORIGINAL | Must | `FEAT-003`, `OBS-018` |

### 2.2 Game Initialization & Core Loop (`PRD-004`, `PRD-005`, `PRD-006`)

| ID | Requirement | Type | Priority | Trace |
|---|---|---|---|---|
| **FR-009** | Server SHALL build and shuffle the configured deck (52 fixed numbered cards + toggled Dragons/Snakes/18 specials per `DEC-012`; default 60 cards) using CSPRNG (or injected seeded RNG in tests) and enforce `totalDeckSize >= playerCount * 10` before match start. | ORIGINAL / OWNER-LOCKED | Must | `FEAT-004`, `FEAT-019`, `GAME-002`, `AC-004` |
| **FR-010** | Server SHALL execute rounds `1..maxRounds` (default `10`; `5` short optional), dealing `roundNumber` cards per player. | ORIGINAL | Must | `FEAT-005`, `GAME-003`, `AC-005` |
| **FR-011** | Server SHALL select one random trump color (`red`, `blue`, `green`, `yellow`) each round (`DEC-003`, `OBS-009`) and broadcast it before bidding starts. | APPROVED | Must | `OBS-009`, `GAME-005`, `FEAT-034` |
| **FR-012** | Server SHALL collect sequential bids (`0..roundTricks`); in `classic` mode for `roundNumber ≥ 2`, reject the last bidder's forbidden value where `sum(bids) === roundTricks`; in `beginner` mode or `roundNumber === 1`, permit all values (`OBS-010`, `OBS-015`). | ORIGINAL | Must | `FEAT-005`, `GAME-006`, `GAME-007`, `AC-005` |
| **FR-013** | Server SHALL validate every `PLAY_CARD` command against: active turn ownership, card ownership in player's hand, legal following-suit rules (`GAME-009`–`GAME-011`), and game phase `TRICK_PLAY`. | ORIGINAL | Must | `FEAT-006`, `AC-006` |
| **FR-014** | Server SHALL resolve trick winners deterministically per `GAME-012` (and verified special overrides in v1.1+), award trick count, record trick history, and assign next-trick lead to winner (`OBS-013`). | ORIGINAL | Must | `FEAT-006`, `GAME-012`, `AC-006` |
| **FR-015** | Server SHALL compute round scores at end of final trick per `SCORING_SPECIFICATION.md` (`+20 + 10×won` exact; `−10×\|bid−won\|` miss; solo bonus pending `OBS-040`). | ORIGINAL | Must | `FEAT-006`, `GAME-013`, `GAME-014` |
| **FR-016** | System SHALL transition to `MATCH_COMPLETE` after final round, rank players, display top-3 podium (`OBS-019`) + full standings, and persist match record. | ORIGINAL / PROPOSED | Must | `FEAT-010`, `FEAT-011`, `AC-010` |

### 2.3 Realtime Sync, Privacy & UI Support (`PRD-007`, `PRD-009`, `PRD-010`)

| ID | Requirement | Type | Priority | Trace |
|---|---|---|---|---|
| **FR-017** | Server SHALL generate a **per-recipient sanitized player projection** for every outbound state broadcast: zero opponent hand contents, zero undealt deck order, zero hidden Anaconda/Crocodile secrets. | PROPOSED | Must | `FEAT-007`, `NFR-005`, `AC-007` |
| **FR-018** | Server SHALL tag every room state change with a monotonically increasing `stateVersion` integer so clients detect and repair missed events. | PROPOSED | Must | `FEAT-007`, `REALTIME_SYNCHRONIZATION.md` |
| **FR-019** | System SHALL compute `playableCardIds[]` on the server (included in private hand projection) so client highlights stay guaranteed-consistent with server validation. | PROPOSED | Must | `FEAT-010`, `INTERACTION_SPECIFICATIONS.md` |
| **FR-020** | System SHALL enforce **idempotency** via client-generated `commandId` (UUID): duplicate commands return cached ACK without mutating game state twice. | PROPOSED | Must | `FEAT-008`, `ERROR_HANDLING.md` |
| **FR-021** | System SHALL serialize all state mutations per room through a single-room command queue / lock preventing concurrent race conditions. | PROPOSED | Must | `FEAT-007`, `BACKEND_ARCHITECTURE.md` |
| **FR-022** | Client SHALL display a non-destructive Rules & Card Reference drawer, round scoreboard matrix, and trick log accessible anytime without leaving `/room/:code`. | PROPOSED | Must | `FEAT-010`, `AC-010` |
| **FR-023** | Client SHALL support rematch (*Same Settings* or *Return to Lobby*) resetting match state while keeping seated players connected. | PROPOSED | Must | `FEAT-003`, `US-003` |
| **FR-024** | Client SHALL clearly expose color-independent suit symbols, keyboard playability, and `prefers-reduced-motion` support. | PROPOSED | Must | `FEAT-009`, `AC-009` |

### 2.4 Reconnection & Resilience (`PRD-008`, `PRD-011`)

| ID | Requirement | Type | Priority | Trace |
|---|---|---|---|---|
| **FR-025** | On WebSocket drop, server SHALL mark player `DISCONNECTED`, preserve their seat, hand, bids, and score, and notify other seated players immediately. | PROPOSED | Must | `FEAT-008`, `RECONNECTION_HANDLING.md`, `AC-008` |
| **FR-026** | On reconnect with valid `sessionToken`, server SHALL rebind socket, mark player `CONNECTED`, cancel any pending abandon timer, and push fresh authoritative snapshot. | PROPOSED | Must | `FEAT-008`, `AC-008` |
| **FR-027** | If Host disconnects past grace timeout (default `45 s`, configurable), server SHALL auto-promote next connected player to Host; original Host rejoins as Guest if returning later. | PROPOSED | Must | `FEAT-003`, `FR-007` |
| **FR-028** | *(Superseded by `FR-046` unless the host turns bots off.)* If a player disconnects during their turn, match SHALL remain paused on their turn (no silent auto-kick) until they reconnect, host pauses/acts, or (v1.3) optional turn timer expires. | PROPOSED | Must | `FEAT-008`, `RECONNECTION_HANDLING.md` |
| **FR-029** | Client SHALL attempt automatic WebSocket reconnection with exponential backoff + jitter and offer a manual *Reconnect Now* button. | PROPOSED | Must | `FEAT-008`, `AC-008` |
| **FR-041** | After leaving an unfinished room, client SHALL offer to rejoin the same seat from the home page, room code screen, or room link, using the stored `sessionToken` only. | PROPOSED | Must | `FEAT-008`, `AC-019` |
| **FR-042** | Leaving a lobby that has other players SHALL free the seat and pass host to a remaining player. | PROPOSED | Must | `FEAT-008`, `AC-020` |
| **FR-030** | Server SHALL persist room metadata and versioned game state snapshots to PostgreSQL after every committed state transition (or batched reliably before ACK for critical transitions: round start, trick complete, match complete) so server restarts recover active matches. | PROPOSED | Must | `FEAT-011`, `AC-011` |

### Owner backlog (`DEC-019`)

| ID | Requirement | Label | Priority | Trace |
|---|---|---|---|---|
| **FR-043** | Players SHALL be able to look back at each round's tricks; the host chooses off, finished rounds (default) or all. | PROPOSED | Should | `DEC-019`, `AC-021` |
| **FR-044** | People with the room code SHALL be able to watch and chat without ever receiving a hand, unless the host turns this off. | PROPOSED | Should | `DEC-019`, `AC-022` |
| **FR-045** | Host SHALL be able to kick a player mid-match; the current round is dealt again and the match continues. | PROPOSED | Should | `DEC-019`, `AC-023` |
| **FR-046** | A bot SHALL play for a player who leaves or disconnects until they return, unless the host turns this off. | PROPOSED | Should | `DEC-019`, `AC-024` |
| **FR-047** | Host SHALL set how many times each player may use *Risk it!* per game (1–10). | PROPOSED | Should | `DEC-019`, `AC-025` |
| **FR-048** | Signed-in players SHALL have a permanent leaderboard with clans and head-to-head rivals. | PROPOSED | Should | `DEC-019`, `AC-027` |
| **FR-049** | Accounts SHALL support *Stay signed in*, optional Google sign-in, and clearing data stored in the browser. | PROPOSED | Should | `DEC-019`, `AC-028` |
| **FR-050** | Client SHALL show distinct animations and sounds for special cards, trick wins, exact and missed guesses, and the last 5 seconds. | PROPOSED | Should | `DEC-019`, `AC-029` |
| **FR-051** | The podium SHALL show superlatives and offer a text or image recap. | PROPOSED | Should | `DEC-019`, `AC-030` |
| **FR-052** | Chat SHALL support GIFs when the server has a GIPHY key. | PROPOSED | Should | `DEC-019`, `AC-031` |
| **FR-053** | Host SHALL be able to show a game stopwatch. | PROPOSED | Should | `DEC-019`, `AC-026` |
| **FR-054** | Client SHALL enlarge any card on hover or long-press. | PROPOSED | Should | `DEC-019`, `AC-026` |
| **FR-055** | Client SHALL offer hand sorting by color, trump first, or specials first. | PROPOSED | Should | `DEC-019`, `AC-026` |
| **FR-056** | Client SHALL offer quick reaction phrases. | PROPOSED | Should | `DEC-019`, `AC-026` |
| **FR-057** | Client SHALL support keyboard guessing and card play. | PROPOSED | Should | `DEC-019`, `AC-026` |
| **FR-058** | The site SHALL be installable as a home-screen app (web manifest and icons). | PROPOSED | Should | `DEC-019`, `AC-032` |
| **FR-059** | Host SHALL be able to turn on Chaos Rounds, which draws one random twist per round and announces it before anyone guesses. | PROPOSED | Should | `DEC-020`, `AC-033`, `AC-034` |
| **FR-060** | Client SHALL show how each player stands against their guess, and their run of exact guesses. | PROPOSED | Should | `DEC-020`, `AC-035` |
| **FR-061** | On phones, the players, pile and hand SHALL come before the chat. | PROPOSED | Should | `DEC-020`, `AC-036` |

### 2.5 Post-MVP Requirements (v1.1 – v2.0 Summary)

| ID | Requirement | Type | Priority | Release |
|---|---|---|---|---|
| **FR-031** | Pluggable special-card effect pipeline supporting immediate effects, deferred reveal, and mandatory interactive player prompts (`PENDING_CHOICE`). | PROPOSED | Should | v1.1 |
| **FR-032** | Wave 1 & Wave 2 special cards once live-verified against `CARD_CATALOG.md` and `OBS-038`. | ORIGINAL / PENDING | Should | v1.1–v1.2 |
| **FR-033** | Additional modes: Battle Royale, Candy Mountain, Go Big Or Go Home, Custom deck configurator. | ORIGINAL | Should | v1.1–v1.2 |
| **FR-034** | Lightweight card emoji reactions with per-user rate limit (`OBS-020`). | ORIGINAL | Should | v1.1 |
| **FR-035** | Saved named house-rule presets. | PROPOSED | Should | v1.3 |
| **FR-036** | Ephemeral private room text chat (host-toggleable, XSS-safe, length-capped). | PROPOSED | Should | v1.3 |
| **FR-037** | Optional turn timer, AFK badge, and host pause/resume match. | PROPOSED | Should | v1.3 |
| **FR-038** | Optional lightweight friend accounts + match history + group stats leaderboard. | PROPOSED | Should | v1.3 |
| **FR-039** | Solo practice mode vs AI bots (5 rounds, `OBS-016`) + optional bot seat takeover. | ORIGINAL / PROPOSED | Could | v2.0 |
| **FR-040** | Read-only spectator role (no hidden hands exposed) & deterministic match replay viewer. | PROPOSED | Could | v2.0 |

## 3. Dependencies

- [NON_FUNCTIONAL_REQUIREMENTS.md](NON_FUNCTIONAL_REQUIREMENTS.md)
- [GAME_STATE_SPECIFICATION.md](GAME_STATE_SPECIFICATION.md)
- [SCORING_SPECIFICATION.md](SCORING_SPECIFICATION.md)
- [ROOM_MANAGEMENT.md](ROOM_MANAGEMENT.md)
- [RECONNECTION_HANDLING.md](RECONNECTION_HANDLING.md)

## 4. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial 40 functional requirements with traceability. |
| 0.2.0 | 2026-12-26 | Product | Locked `FR-009` to `DEC-012` deck toggles + lobby guard and `FR-011` to random trump each round (`DEC-003`, `DEC-015`). |
| 0.3.0 | 2026-12-27 | Product | Added `FR-043`–`FR-058` from the owner backlog (`DEC-019`). |
| 0.4.0 | 2026-12-27 | Product | Added `FR-059`–`FR-061` (`DEC-020`). |
