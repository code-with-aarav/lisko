---
title: "Decision Log"
document_id: "LSK-DOC-095"
version: "0.10.0"
status: "ACTIVE"
owner: "Project Management"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Decision Log

## 1. Document Purpose

Tracks **product, governance, research, and operational decisions** (`DEC-001`–`DEC-021`) alongside open questions (`OQ-001`–`OQ-009`). Technical architecture decisions live authoritatively in [ARCHITECTURE_DECISION_RECORDS.md](../05-technical-architecture/ARCHITECTURE_DECISION_RECORDS.md).

## 2. Decisions Registry

| ID | Topic | Options | Recommended / Current Status | Owner | Date |
|---|---|---|---|---|---|
| **DEC-001** | Final Display Name & Branding | (A) Keep private working name *Lisko* (strictly private); (B) Choose original name | **APPROVED — A (private working name *Lisko*).** Rename before any public share (`INTELLECTUAL_PROPERTY.md`). | Owner | 2026-12-26 |
| **DEC-002** | Documentation-First Approach | No app code until Phase 0 reviewed & approved | **APPROVED** (User mandate) | Owner | 2026-12-25 |
| **DEC-003** | Default Trump Rule (`OBS-009`) | Random trump color each round (present live behavior) | **APPROVED — Random trump each round.** Legacy flipped-trump rule and toggle removed from scope per 2026-12-26 owner directive. | Owner | 2026-12-26 |
| **DEC-004** | Equal Final Score Tiebreaker (`OBS-034`) | Shared rank on podium; sort display order by `exactBids` desc, then `name` | **APPROVED (2026-12-26).** Shared rank kept as locked rule. | Owner | 2026-12-26 |
| **DEC-005** | Private Access Gate (`OQ-008`) | (A) Invite-token URL + optional room passcode; (B) Global passcode; (C) Per-person allowlist/accounts | **SUPERSEDED by `DEC-018` (2026-12-26).** | Owner | 2026-12-26 |
| **DEC-006** | Database / Persistence Provider | Supabase PostgreSQL (`pg` pool via `DATABASE_URL` with automatic SSL) | **APPROVED — Supabase PostgreSQL.** In-memory fallback stays active locally when `DATABASE_URL` is unset. | Owner | 2026-12-26 |
| **DEC-007** | Special Cards Implementation Order (`OQ-002`) | Sequence special-card work by dependencies and verification readiness | **PENDING SEQUENCE ONLY** — All special cards verified in the selected baseline are in final parity scope; sequencing does not remove them from scope. | Owner / Engineering | Pending |
| **DEC-008** | Built-In Video/Audio Chat (`OQ-004`) | Excluded | **EXCLUDED (2026-12-26).** Owner directed complete removal of video/audio chat from scope and docs. Text room chat remains. | Owner | 2026-12-26 |
| **DEC-009** | Room Challenges & Solo-Correct Bonus (`OBS-040`) | Once per player per game: `Highlander` +20, `Saboteur` +30 (3+ players), `Kidnapper` +20, `Balls of Steel` +50, `Relentless` +50 | **VERIFIED FROM LIVE SCREENSHOT (2026-12-26).** Ready for engine scoring implementation. | Owner | 2026-12-26 |
| **DEC-010** | Approve Technical Stack (`ADR-001`–`009`) | React 18 / TS / Vite / Tailwind / Node / Express / Socket.IO / Postgres / Vitest / Playwright | **APPROVED — React 18 stack.** Supersedes Vue 3 draft in `ADR-002`. Phase 1 scaffolding authorized 2026-12-26. | Owner | 2026-12-26 |
| **DEC-011** | Repository Root Naming | Use `lisko/` as repository root | **PROPOSED DEFAULT** — This revised archive uses `lisko/` for consistency; retain or change the local workspace folder name as the owner prefers. Keep `AGENTS.md` at repository root. | Owner | 2026-12-25 |
| **DEC-012** | Deck Inventory & Ranges (`OBS-028`) | 52 fixed numbered + **4 Dragons fixed** + **4 Snakes fixed** = **60 base (always ON)**; 18 specials OFF by default, each strictly `0..maxCount` (max **102** total) | **APPROVED — `card_inventory_updated_ranges.xlsx` (2026-12-26).** | Owner | 2026-12-26 |
| **DEC-013** | Recreation Fidelity | (A) Reduced core-game MVP; (B) Full parity with selected PlayLisko baseline | **APPROVED — B**. All verified original-baseline features belong in the final recreation target; engineering may sequence delivery but must not silently exclude them. | Owner | 2026-12-25 |
| **DEC-014** | Application Access Model | (A) Public; (B) Private, owner + invited people only | **APPROVED — B**. No public matchmaking, public room directory, or public registration. Exact authorization mechanism remains `DEC-005`. | Owner | 2026-12-25 |
| **DEC-015** | Reference Baseline Version | Current live PlayLisko as it works today (no changelogs, older releases, or legacy toggles) | **APPROVED — Current live PlayLisko only.** Outdated static `/rules` text and prior releases are explicitly discarded in favor of live behavior. See `RECREATION_POLICY.md`. | Owner | 2026-12-26 |
| **DEC-016** | Target Platform | Web application vs native applications | **APPROVED — WEB**. Responsive browser-based desktop and mobile web; native app binaries are not in current scope. | Owner | 2026-12-25 |
| **DEC-017** | Room Code Format & Failed-Join Limit | 6 letters (`A–Z`) via `crypto.randomInt`, unique among active rooms, case-insensitive, lobby Copy Code + single auto-uppercasing join input, 10 failed joins/min/IP | **APPROVED** — Replaces earlier unambiguous alphanumeric `A–Z`/`2–9` (6-char) / `4–8` regex spec for private personal use. | Owner | 2026-12-26 |
| **DEC-018** | Code-Only Join & Player Name Prompt | No room passcode and no invite token; join solely by 6-letter room code. Show `HI! / What's your player name?` prompt (with *Make Me One* + *Confirm*) on both create and join. | **APPROVED** — Supersedes `DEC-005`. No public room directory remains enforced (`DEC-014`). | Owner | 2026-12-26 |
| **DEC-019** | Owner Feature Backlog | Round history, leaderboard, GIFs, spectators, mid-match kick, bot takeover, stopwatch, neutral round results, Google sign-in, risk limit, zoom, sorting, superlatives, recap, phrases, shortcuts, install, animations and sounds | **APPROVED** from the owner's backlog. Choices made while implementing, open to change: history shows finished rounds only by default (card counting); only signed-in accounts count on the leaderboard, visible to signed-in players only (`DEC-014`); kicking is off mid-match in `Teams` (sides would be uneven); GIFs come from GIPHY. Supersedes the pause in `FR-028`. | Owner | 2026-12-27 |
| **DEC-020** | Livelier Table & Chaos Rounds | The owner asked for a better-looking table and a crazier game. Added a redesigned table (visual only) and an optional **Chaos Rounds** rule, off by default, which draws one twist per round: Double Trouble, Upside Down, No Trump, Trump Storm or Jackpot. The new *Total Chaos* lobby mode turns it on with all special cards and 3 risks. `PROPOSED`: not part of the original game, and existing modes play exactly as before. | `APPROVED` | 2026-12-27 |
| **DEC-021** | Friend Avatars | The owner wants his friend group to be able to play as themselves. `AvatarId` gains `crew_01`–`crew_12`: cartoon avatars of the twelve friends, offered in the avatar picker next to the animals. Because the repository is public, their names and pictures ship only in an encrypted vault (`apps/web/public/crew`, AES-GCM, key derived from a group password with PBKDF2); a password field under the avatar picker opens it on that device, and anyone without the password sees a neutral placeholder. A full restyle of the site was tried under this decision and withdrawn at the owner's request: the original look is kept unchanged. Game rules and server events are unchanged; the server must be deployed with the web app so it accepts the new ids. `PROPOSED`: not part of the original game. | `APPROVED` | 2026-12-30 |


## 3. Open Questions Quick Cross-Index

| OQ ID | Question | Linked Decision / File |
|---|---|---|
| `OQ-001` | Final project display name / trademark check | `DEC-001` |
| `OQ-002` | Special cards in v1.0 vs v1.1 | `DEC-007` |
| `OQ-003` | ~~Private-access authorization mechanism~~ | **Resolved (`DEC-018`)** — Code-only 6-letter `A–Z` room codes |
| `OQ-004` | ~~Built-in video/audio chat~~ | **Resolved (`DEC-008`)** — Excluded by owner |
| `OQ-005` | Friend-group pain-point interviews | [PROBLEM_STATEMENT.md](../00-project-foundation/PROBLEM_STATEMENT.md) |
| `OQ-006` | Headcount, simultaneous rooms, geography | [TARGET_AUDIENCE.md](../00-project-foundation/TARGET_AUDIENCE.md), `HOSTING_INFRASTRUCTURE.md` |
| `OQ-007` | ~~Classic solo-correct bonus formula~~ | **Resolved (`DEC-009`)** — 5 Room Challenges verified |
| `OQ-008` | ~~Exact private-access authorization mechanism~~ | **Resolved (`DEC-018`)** — Code-only 6-letter `A–Z` room codes |
| `OQ-009` | ~~Random trump vs flipped trump toggle~~ | **Resolved (`DEC-003`)** — Random trump each round only |

## 4. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Project Management | Initial 12-decision log and 9-question index. |
| 0.2.0 | 2026-12-25 | Project Management | Recorded owner-approved full parity and private access; added reference-baseline decision; corrected special-card and video/audio scope assumptions; resolved repository root naming. |
| 0.3.0 | 2026-12-26 | Project Management | Approved `DEC-015` (current live PlayLisko only; no changelog/legacy scope), `DEC-003` (random trump each round), and `DEC-012` (locked `card_inventory.xlsx` 60/102 deck & per-card toggles). Updated `DEC-008` and `OQ-009`. |
| 0.4.0 | 2026-12-26 | Project Management | Approved `DEC-001` (working name *Lisko* privately), `DEC-005` (invite-token URL + optional room passcode), and `DEC-010` (React 18 + TS + Vite + Tailwind + Node/Express + Socket.IO + Postgres + Vitest/Playwright); authorized Phase 1 build. |
| 0.5.0 | 2026-12-26 | Project Management | Recorded `DEC-017`: 6-letter `A–Z` room codes via `crypto.randomInt`, unique among active rooms, case-insensitive, and 10 failed join attempts/min/IP limit. |
| 0.6.0 | 2026-12-26 | Project Management | Recorded `DEC-018` (superseding `DEC-005`): removed room passcode and invite token; rooms join solely via 6-letter room code. (`HI!` player-name prompt updated to both create and join.) |
| 0.7.0 | 2026-12-26 | Project Management | Resolved `DEC-009` / `OBS-040` from owner-supplied live Room Challenges screenshot (`Highlander` +20, `Saboteur` +30, `Kidnapper` +20, `Balls of Steel` +50, `Relentless` +50; once per player per game). |
| 0.8.0 | 2026-12-26 | Project Management | Approved `DEC-006` (Supabase PostgreSQL via `DATABASE_URL`) and resolved `DEC-008` / `OQ-004` (built-in video/audio chat excluded and removed). |
| 0.9.0 | 2026-12-26 | Project Management | Locked `DEC-004` (shared rank), Squirrel (`kind !== 'number'`), Hedgehog-vs-Hedgehog (destroyed), Salamander void leader (original leader), Battle Royale Sudden Death, Teams (4p/6p only), Risk it! (`2x`/`4x` base only), and all 5 Room Challenges in `@lisko/game-engine`. |
| 0.10.0 | 2026-12-26 | Project Management | Updated `DEC-012` from `card_inventory_updated_ranges.xlsx`: Dragons (`4–4`) & Snakes (`4–4`) fixed ON (base always `60`); all 18 specials strictly capped `0..maxCount` (max `102`). |
| 0.11.0 | 2026-12-27 | Project Management | Recorded `DEC-019` (owner feature backlog). |
| 0.12.0 | 2026-12-27 | Project Management | Recorded `DEC-020` (livelier table and Chaos Rounds). |
| 0.13.0 | 2026-12-30 | Project Management | Recorded `DEC-021` (friend avatars; restyle withdrawn). |
