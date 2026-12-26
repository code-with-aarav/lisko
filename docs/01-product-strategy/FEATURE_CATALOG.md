---
title: "Feature Catalog"
document_id: "LSK-DOC-015"
version: "0.2.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-26"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Feature Catalog

> **Authoritative Source:** Single source of truth for the **exhaustive feature inventory**, classification (`ORIGINAL` / `PROPOSED` / `PENDING`), priority, complexity, and implementation status.

## 1. Document Purpose

Provides the provisional canonical registry (`FEAT-001` onward) tying together original observations, private adaptations, improvements, and implementation status. It is not yet guaranteed exhaustive: reconcile it against the selected reference baseline before parity sign-off.

## 2. Classification & Status Keys

- **Type:** `ORIGINAL` (verified in the selected baseline), `PRIVATE ADAPTATION` (required by the private-access decision), `IMPROVEMENT` (new behavior), `PENDING` (baseline presence or behavior not yet verified). Public-index evidence alone does not qualify as `VERIFIED ORIGINAL`.
- **Priority:** Indicates implementation order only. A lower implementation priority does not remove an original baseline feature from final parity scope. All verified baseline features are mandatory before parity completion.
- **Priority (MoSCoW):** `Must`, `Should`, `Could`, `Won't`.
- **Complexity:** `S` (small), `M` (medium), `L` (large), `XL` (extra large) — relative engineering effort, not time promises.
- **Impl. Status:** `Not Started` across all items (Phase 0 documentation only).

## 3. Master Feature Table

| ID | Feature Name | Description | Type | Priority | User Value | Dependencies | Complexity | Status |
|---|---|---|---|---|---|---|---|---|
| **FEAT-001** | Private Invite Rooms | Create/join 2–6 player rooms via short room code or secret invite link + optional passcode; no public listing. | PROPOSED | Must | High | `AUTH` | M | Not Started |
| **FEAT-002** | Guest Session Entry | Enter display name and receive revocable seat-bound session token without mandatory signup. | PROPOSED | Must | High | `FEAT-001` | S | Not Started |
| **FEAT-003** | Lobby & Host Controls | Seat list, connection badges, mode selector, lock room, kick player, transfer host, start, rematch. | ORIGINAL / PROPOSED | Must | High | `FEAT-001`, `FEAT-002` | M | Not Started |
| **FEAT-004** | Base 60-Card Deck Engine | 4 suits × 13 numbered Lizards (1–13) + 4 Dragons + 4 Snakes; seeded server-side shuffle (`OBS-006`). | ORIGINAL | Must | High | None | M | Not Started |
| **FEAT-005** | Classic & Beginner Modes | 10-round progressive dealing; Classic applies last-guesser restriction (except R1); Beginner disables it (`OBS-005`, `OBS-010`, `OBS-015`). | ORIGINAL | Must | High | `FEAT-004` | M | Not Started |
| **FEAT-006** | Trick Play, Rules & Scoring | Following suit, trick winner hierarchy, `+20+10×tricks` / `−10×\|diff\|` scoring (`OBS-007`–`OBS-011`). | ORIGINAL | Must | High | `FEAT-004`, `FEAT-005` | L | Not Started |
| **FEAT-007** | Server-Authoritative Realtime Sync | Socket.IO state diffs/snapshots with strict hidden-hand projection per player. | PROPOSED | Must | High | `FEAT-006` | L | Not Started |
| **FEAT-008** | Automatic Reconnection | Seat preservation, silent WS reconnect, full snapshot resync, idempotent command keys (`OBS-023` improvement). | PROPOSED | Must | High | `FEAT-007` | L | Not Started |
| **FEAT-009** | Responsive Accessible UI | Desktop/laptop/tablet/mobile layouts, suit symbols for colorblind safety, keyboard focus & ARIA labels. | PROPOSED | Must | High | Design System | L | Not Started |
| **FEAT-010** | Rules Drawer, Hints & Podium | Valid-move highlighting, live round scoreboard, in-game rules reference, top-3 Game Over podium (`OBS-019`). | ORIGINAL / PROPOSED | Must | High | `FEAT-006`, `FEAT-009` | M | Not Started |
| **FEAT-011** | Match & Snapshot Persistence | Save active room/match state & completed match results to PostgreSQL for restart resilience. | PROPOSED | Must | High | `FEAT-006` | M | Not Started |
| **FEAT-012** | Original Visuals & Audio Basics | Independent SVG/CSS card graphics, subtle animations (`prefers-reduced-motion`), muteable SFX. | PROPOSED | Must | Medium | Design System | M | Not Started |
| **FEAT-013** | Special Cards Engine Framework | Pluggable, deterministic card-effect pipeline supporting targeting, prompts, hidden piles, and precedence rules. | PROPOSED | Should | High | `FEAT-006` | XL | Not Started |
| **FEAT-014** | Special Cards — Wave 1 | Hedgehog, Iguana, Chameleon, Egg, Golden Egg, Lizard Wizard, T-Rex (`OBS-014`). | ORIGINAL / PENDING | Should | High | `FEAT-013`, Live Research | L | Not Started |
| **FEAT-015** | Special Cards — Wave 2 | Crocodile, Raccoon, Copycat, Golden Retriever, Unicorn, Komodo Dragon, Anaconda, Squirrel, Armadillo, Salamander, Blizzard (`OBS-014`). | ORIGINAL / PENDING | Should | High | `FEAT-013`, `FEAT-014`, Live Research | XL | Not Started |
| **FEAT-016** | Battle Royale Mode | Lives system; wrong guess costs 1 life; last player standing wins (`OBS-015`). | ORIGINAL / PENDING | Should | Medium | `FEAT-006` | M | Not Started |
| **FEAT-017** | Candy Mountain Mode | Preset played with 10 Unicorns as only special cards (`OBS-015`). | ORIGINAL / PENDING | Should | Medium | `FEAT-015` | S | Not Started |
| **FEAT-018** | Go Big Or Go Home Mode | High-risk preset centered on Komodo Dragon (`OBS-015`). | ORIGINAL / PENDING | Should | Medium | `FEAT-015` | S | Not Started |
| **FEAT-019** | Custom Deck Configurator | Fixed 52 numbered cards (locked ON); individual ON/OFF toggles + custom counts for Dragons (4), Snakes (4), and all 18 special cards (OFF by default; 42 copies / 102 full deck — `DEC-012`). Enforces `totalDeckSize >= playerCount * 10`. | ORIGINAL / OWNER-LOCKED | Must | High | `FEAT-013` | M | Not Started |
| **FEAT-020** | Saved House-Rule Presets | Save, name, edit, and reload favorite room configurations. | PROPOSED | Should | Medium | `FEAT-019`, `FEAT-025` | S | Not Started |
| **FEAT-021** | Card Reactions & Emotes | Lightweight non-blocking emoji reactions on played cards (`OBS-020`). | ORIGINAL | Should | Medium | `FEAT-007` | S | Not Started |
| **FEAT-022** | Private Room Text Chat | Ephemeral host-toggleable text chat inside lobby and match (replaces removed public chat — `OBS-021`). | PROPOSED | Should | Medium | `FEAT-007` | M | Not Started |
| **FEAT-023** | Turn Timers & Host Pause | Optional per-turn countdown, AFK visual badge, host pause/resume match. | PROPOSED | Should | High | `FEAT-007` | M | Not Started |
| **FEAT-024** | Group Stats & Match History | Private leaderboard, win rate, exact-guess %, rounds won, match log archive. | PROPOSED | Should | Medium | `FEAT-011`, `FEAT-025` | M | Not Started |
| **FEAT-025** | Optional Friend Accounts | Passkey / magic-code / invite-bound profiles tying guest sessions to persistent stats. | PROPOSED | Should | Medium | `FEAT-002`, `AUTH` | M | Not Started |
| **FEAT-026** | Solo Practice vs AI | 5-round solo match against rule-legal bots (`OBS-016`). | ORIGINAL | Could | Medium | `FEAT-006` | L | Not Started |
| **FEAT-027** | Bot Takeover for Disconnects | Optional host action to let a simple bot finish turns for a permanently dropped player. | PROPOSED | Could | Medium | `FEAT-026` | M | Not Started |
| **FEAT-028** | Interactive Tutorial | Step-by-step guided Round 1 walkthrough (`OBS-017`). | ORIGINAL | Could | Medium | `FEAT-010` | M | Not Started |
| **FEAT-029** | Spectator Mode | Read-only view for late arrivals when 6 seats are occupied; zero hidden hand exposure. | PROPOSED | Could | Low | `FEAT-007` | M | Not Started |
| **FEAT-030** | Original Themes & Card Backs | Free selectable color palettes and original card backs (no Eggs store/monetization). | PROPOSED | Could | Low | `FEAT-012` | S | Not Started |
| **FEAT-031** | PWA Install Support | Installable web manifest + icon + offline rules reference cache. | PROPOSED | Could | Low | `FEAT-009` | S | Not Started |
| **FEAT-032** | Accessibility Preferences | Reduced motion, high-contrast cards, scalable font option, SFX volume mixer. | PROPOSED | Could | Medium | `FEAT-009` | S | Not Started |
| **FEAT-033** | Match Replay Viewer | Step through archived match events round-by-round (hands revealed post-match only). | PROPOSED | Could | Low | `FEAT-011` | M | Not Started |
| **FEAT-034** | Random Trump Selection | Random trump color chosen automatically each round (`DEC-003`, `OBS-009`). *(Legacy flipped-trump toggle removed per `DEC-015`.)* | ORIGINAL / APPROVED | Must | High | `FEAT-005` | S | Not Started |
| **FEAT-035** | Solo-Correct Bonus Toggle | Optional house-rule toggle if `OBS-012`/`OBS-040` confirms bonus points exist or group wants them. | PENDING | Could | Low | Live Research | S | Not Started |
| **FEAT-036** | ~~Built-in Video/Audio Chat~~ | Removed by owner (`DEC-008`, 2026-12-26). | EXCLUDED | — | — | `DEC-008` | — | Removed |
| **FEAT-037** | Accounts & Player Profiles | Inventory and reproduce baseline account creation, sign-in, profile, identity, and account settings if present. | PENDING | Must if baseline feature | Baseline-dependent | Live Research | L | Not Started |
| **FEAT-038** | Progression, Quests & Currency | Inventory and reproduce baseline progression/quests/currency behavior if present; public/monetary integrations require private adaptation review. | PENDING | Must if baseline feature | Baseline-dependent | Live Research | L | Not Started |
| **FEAT-039** | Leaderboards & Rankings | Reproduce baseline ranking/statistics surfaces, adapted to private-group visibility where public discovery would violate access constraints. | PENDING | Must if baseline feature | Baseline-dependent | `FEAT-037`, Live Research | M | Not Started |
| **FEAT-040** | Cosmetics & Unlockables | Reproduce baseline cosmetic inventory, unlocks, card backs, and themes where present; no copying protected artwork/assets. | PENDING | Must if baseline feature | Baseline-dependent | `FEAT-037`, Live Research | M | Not Started |

## 4. Summary Counts

- **Current registry entries:** 40 (`FEAT-001`–`FEAT-040`); this is a provisional inventory, not a completeness claim.
- **Priority interpretation:** Original-baseline features are mandatory for final parity once verified. `Must / Should / Could` is an implementation sequencing aid, not permission to exclude verified original behavior.
- **Classification:** Keep `ORIGINAL`, `PRIVATE ADAPTATION`, `IMPROVEMENT`, and `PENDING` distinct. Several entries require reclassification after direct inspection.

## 5. Dependencies & Traceability

Every verified original feature must map to the PRD, functional requirements, acceptance criteria, test cases, and implementation tasks. Private adaptations and improvements must be separately labeled. Final parity cannot be declared while any selected-baseline feature is missing or unverified.

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial 36-feature master catalog. |
| 0.2.0 | 2026-12-26 | Product | Added Blizzard to `FEAT-015`, aligned `FEAT-019` with approved `DEC-012` deck toggles, locked `FEAT-034` to random trump (`DEC-003`), and removed historical framing from `FEAT-036` (`DEC-015`). |
