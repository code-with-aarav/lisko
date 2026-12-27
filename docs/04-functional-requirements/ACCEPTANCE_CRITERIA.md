---
title: "Acceptance Criteria"
document_id: "LSK-DOC-045"
version: "0.1.0"
status: "DRAFT"
owner: "QA"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Acceptance Criteria

## 1. Document Purpose

Defines verifiable Given/When/Then acceptance criteria (`AC-001`–`AC-018`) for all MVP stories and core invariants. Linked directly to test cases in [TEST_CASES.md](../07-quality-assurance/TEST_CASES.md).

## 2. MVP Acceptance Criteria

| ID | Linked | Given / When / Then Criteria |
|---|---|---|
| **AC-001** | `US-001`, `FR-001`–`FR-004`, `DEC-017`, `DEC-018` | **Given** a host creates a room (no name/passcode asked), **Then** a unique 6-letter (`A–Z`) room code (generated via `crypto.randomInt`, case-insensitive on lookup) is generated immediately. Failed join attempts are limited to 10/min/IP (`429 RATE_LIMITED`). **When** a 7th distinct player attempts to join, **Then** join is rejected with `ROOM_FULL`. No public endpoint lists active rooms. |
| **AC-002** | `US-002`, `FR-005`, `DEC-018` | **Given** a valid 6-letter room code (no passcode or invite token), **When** a guest enters the code, **Then** the `HI! / What's your player name?` prompt appears (with *Make Me One* + *Confirm*) before seating them with an opaque `sessionToken`. HTML in names is rendered strictly as text. |
| **AC-003** | `US-003`, `FR-006`–`FR-008`, `FR-023` | **Given** 2–6 players are in `LOBBY`, **Then** Host can change mode, lock room (blocking new joins with `ROOM_LOCKED`), kick a player (revoking their seat), and click *Start Game* without any manual Ready button. A non-host calling host actions receives `FORBIDDEN`. |
| **AC-004** | `US-004`, `FR-009` | **Given** a new base-deck match starts, **Then** deck contains exactly 60 unique cards (`4×13` Lizards + `4` Dragons + `4` Snakes), shuffled server-side with zero duplicates. Identical seeded RNG produces identical deal sequences in unit tests. |
| **AC-005** | `US-004`, `FR-010`–`FR-012` | **Given** `classic` mode in Round 3 with 3 players whose first two bids sum to `2`, **When** the 3rd player attempts to bid `1`, **Then** server rejects with `BID_RESTRICTED` and UI shows `1` disabled. In `classic` Round 1 OR any round of `beginner`, bidding to match `roundTricks` **is accepted**. |
| **AC-006** | `US-005`, `FR-013`–`FR-015` | **Given** trick lead is `Blue 7` and player holds `Blue 3`, `Red 13`, and `Dragon`, **When** player attempts `Red 13`, **Then** server rejects with `MUST_FOLLOW_SUIT`; `Blue 3` and `Dragon` **are accepted**. Trick resolves strictly per `GAME-012`. Exact bid `3/3` scores `+50`; `0/0` scores `+20`; missed `4` vs `1` scores `−30`. |
| **AC-007** | `US-006`, `FR-017` | **Given** a 3-player active match, **When** inspecting every WebSocket frame and HTTP response received by Player A, **Then** Player B's and C's card IDs, suits, ranks, and undealt deck array **never appear** anywhere in payload or error messages. |
| **AC-008** | `US-008`, `FR-025`–`FR-029` | **Given** Player B loses WebSocket connectivity mid-Round 4 during their turn, **Then** seats/hand/scores remain intact, peers see *Reconnecting*, and **when** Player B reconnects with their `sessionToken`, **Then** full current state snapshot (`stateVersion`) arrives automatically and Player B can submit their play without reloading. |
| **AC-009** | `US-007`, `US-009`, `FR-019`, `FR-024` | **Given** 360px mobile viewport and 1440px desktop viewport, **Then** zero horizontal overflow occurs, every suit displays distinct color + emblem shape, unplayable cards are dimmed with reason, keyboard-only user can bid and play, and `prefers-reduced-motion` suppresses card flight/shake animations. |
| **AC-010** | `US-010`, `FR-016`, `FR-022` | **Given** active match, **When** player opens Rules or Scoreboard drawer, **Then** drawer overlays cleanly without dropping socket. **When** final round completes, **Then** top-3 podium displays highest cumulative scores accurately (handling ties per `DEC-004`). |
| **AC-011** | `US-011`, `FR-030` | **Given** active match at Round 5 Trick 2, **When** Node.js server restarts cleanly or crashes and restarts, **Then** room & Round 5 Trick 2 snapshot reload from PostgreSQL, reconnecting players finish Round 10, and match results persist. |
| **AC-012** | `US-012`, `FR-020`, `FR-021` | **Given** two simultaneous `game:play_card` frames sent with identical `commandId` (or two different cards on the same turn), **Then** state advances **exactly once**; duplicate `commandId` returns original ACK; second distinct command is rejected with `NOT_YOUR_TURN` / `INVALID_STATE`. |
| **AC-013** | `US-013`, `FR-007`, `FR-027` | **Given** Host disconnects beyond host-grace timeout while 2+ guests remain connected, **Then** Host role transfers to longest-present connected guest, who gains valid host actions; returning original Host rejoins as non-host player. |
| **AC-014** | `US-014`, `NFR-019` | **Given** repo asset inspection, **Then** zero images/SVGs/CSS/audio/logos originate from `playlisko.com`, and all OSS packages/fonts are logged in `THIRD_PARTY_LICENSES.md`. |
| **AC-015** | `FR-013` | **Given** player attempts to play a card not in their hand or play during `BIDDING` phase, **Then** server rejects cleanly without crashing, altering state, or leaking hand info. |
| **AC-016** | `FR-003` | **Given** room has a passcode set, **When** attacker submits repeated wrong passcodes, **Then** rate limiter returns `429 RATE_LIMITED` without timing leak (constant-time hash compare). |
| **AC-017** | `FR-023` | **Given** `MATCH_COMPLETE` state, **When** Host clicks *Rematch (Same Settings)*, **Then** a fresh match record initializes at Round 1 with all scores reset to `0`, preserving connected seats and room settings. |
| **AC-018** | `FR-008`, `FR-025` | **Given** all players disconnect permanently and idle expiry elapses, **Then** room transitions to `EXPIRED` and temporary session/invite tokens stop granting access. |
| **AC-019** | `FR-041` | **Given** a player leaves mid-match, **When** they choose *Rejoin Game*, re-enter the room code, or open the room link in the same browser, **Then** they return to the same seat, hand, and score without a name prompt. **Given** the room expired, the match ended, or they were kicked, **Then** no rejoin is offered. |
| **AC-020** | `FR-042` | **Given** a lobby with 2+ players, **When** one leaves, **Then** their seat disappears for everyone, host passes on if needed, and they can join again with the room code. |
| **AC-021** | `FR-043` | **Given** the default setting, **When** a player opens *Card history*, **Then** finished rounds are listed and the current round is not. |
| **AC-022** | `FR-044` | **Given** a match in progress, **When** someone with the code chooses *Watch it*, **Then** they see the table with no cards from any hand and cannot act. |
| **AC-023** | `FR-045` | **Given** a running round, **When** the host confirms *Kick*, **Then** the player is out for good, the round is dealt again, and earlier scores stay. |
| **AC-024** | `FR-046` | **Given** a player left mid-match, **Then** a bot plays legal moves for them and stops when they return. |
| **AC-025** | `FR-047` | **Given** a limit of 2, **When** a player has risked twice, **Then** a third risk is refused. |
| **AC-026** | `FR-053`–`FR-057` | **Given** a running match, **Then** the stopwatch, card zoom, hand sort, quick phrases and keyboard play all work. |
| **AC-027** | `FR-048` | **Given** two signed-in accounts finish a match, **Then** both appear on the leaderboard once; guests get `401`. |
| **AC-028** | `FR-049` | **Given** *Stay signed in* is off, **Then** the sign-in cookie has no `Max-Age`. **Given** a forged Google `state` or wrong audience, **Then** sign-in fails. |
| **AC-029** | `FR-050` | **Given** a Komodo wins 3 tricks, **Then** *+3 tricks* shows once; events from before joining are not replayed. |
| **AC-030** | `FR-051` | **Given** the podium, **When** a player copies or shares, **Then** the recap lists ranks, scores, exact guesses and awards. |
| **AC-031** | `FR-052` | **Given** no GIPHY key, **Then** the GIF button is hidden. **Given** a key, **Then** it never reaches the browser and chat accepts only a GIF id. |
| **AC-032** | `FR-058` | **Given** a phone browser, **Then** the manifest and icons are served with the right types. |
| **AC-033** | `FR-059` | **Given** Chaos Rounds is on, **When** a round is dealt, **Then** one twist is drawn that fits the round and differs from the last one; when off, there is none. |
| **AC-034** | `FR-059` | **Given** each twist, **Then** scoring, trick winner or trump follows its rule, and Trump Storm's next colors are never sent to players. |
| **AC-035** | `FR-060` | **Given** a visible guess, **Then** the player card shows *On target*, *Needs N* or *Over by N*; hidden guesses show nothing. |
| **AC-036** | `FR-061` | **Given** a 390×844 phone, **Then** the hand is above the chat and nothing scrolls sideways. |

## 3. Verification Status Note

`AC-001`–`AC-018` are recorded as `NOT VERIFIED` (Phase 0). `AC-019` has automated coverage in `tests/e2e/match.spec.ts` and `apps/web/src/rejoin.test.ts`. `AC-020` is covered in `tests/e2e/match.spec.ts` and `apps/server/src/audit.test.ts`.

## 4. Dependencies

- [USER_STORIES.md](USER_STORIES.md)
- [TEST_CASES.md](../07-quality-assurance/TEST_CASES.md)
- [DEFINITION_OF_DONE.md](../06-development/DEFINITION_OF_DONE.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | QA | Initial 18 MVP acceptance criteria. |
| 0.2.0 | 2026-12-27 | QA | Added `AC-021`–`AC-032` (`DEC-019`). |
| 0.3.0 | 2026-12-27 | QA | Added `AC-033`–`AC-036` (`DEC-020`). |
