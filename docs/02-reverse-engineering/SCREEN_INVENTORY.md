---
title: "Screen Inventory"
document_id: "LSK-DOC-022"
version: "0.2.0"
status: "DRAFT"
owner: "Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Screen Inventory

> **Authoritative Source:** Single source of truth for **observed/expected screens of the original reference product** (`SCR-001`–`SCR-014`). Proposed private-edition screen specs live in [SCREEN_SPECIFICATIONS.md](../03-user-experience/SCREEN_SPECIFICATIONS.md).

## 1. Document Purpose

Catalogs every screen/modal/overlay known or expected on `https://playlisko.com/`, documenting inspection status and exact elements needing live visual audit.

## 2. Inspection Status Notice

Because live Chrome access was blocked (`OBS-026`), **no screen has been visually screenshotted**. Entries below combine structural clues from indexed `playlisko.com` pages (`PARTIALLY VERIFIED`) with expected screens awaiting inspection (`NOT ACCESSIBLE`).

## 3. Master Screen Inventory

| Screen ID | Screen / Modal Name | Purpose | Key Observed / Referenced Elements | Evidence Refs | Status | Screenshot Ref |
|---|---|---|---|---|---|---|
| **SCR-001** | Homepage / Landing Screen | Entry point for playing, tutorial, rules, and links. | Reference to interactive tutorial, practice AI, rooms, credits. Exact layout/buttons uninspected. | `OBS-001`, `OBS-003`, `OBS-017`, `OBS-026` | NOT ACCESSIBLE | Pending |
| **SCR-002** | Rules / How to Play Page | Explains deck, rounds, bidding, trick hierarchy, scoring, special cards. | Indexed rules cover 60 cards, 10 rounds, following suit, scoring (`+20 + 10×n` / `−10×\|diff\|`), 18 special cards (note: static `/rules` text on flipped trump is outdated — `DEC-003`). | `OBS-004`–`OBS-014` | PARTIALLY VERIFIED | Pending |
| **SCR-003** | Interactive Tutorial | Guided step-by-step intro for newcomers. | Steps uninspected. | `OBS-017` | NOT ACCESSIBLE | Pending |
| **SCR-004** | Changelog / Updates Page | Out of scope per `DEC-015`. | Excluded — do not audit or recreate historical changelog pages. | `DEC-015` | NOT APPLICABLE | N/A |
| **SCR-005** | Create Room / Config Screen | Configure privacy, mode, and individual card toggles/counts before start. | Exact live sliders & preset configs uninspected; target deck defaults locked in `DEC-012`. | `OBS-015`, `OBS-018`, `OBS-028` | NOT ACCESSIBLE | Pending |
| **SCR-006** | Game Lobby | Waiting room where 2–6 players join via link. | No manual Ready button; room code/invite UI/host controls uninspected. | `OBS-018`, `OBS-029` | NOT ACCESSIBLE | Pending |
| **SCR-007** | Active Gameplay Table | Main match canvas: opponents, central trick pile, random trump indicator, player hand. | Random trump per round (`DEC-003`); reactions active; layout/animations uninspected. | `OBS-009`, `OBS-020`, `OBS-030` | NOT ACCESSIBLE | Pending |
| **SCR-008** | Guessing / Prediction Overlay | Prompt to submit round bid (shows restriction if last guesser in Classic, Round 2+). | Exact widget (stepper/buttons/slider) & restricted-value UX uninspected. | `OBS-010`, `OBS-030` | NOT ACCESSIBLE | Pending |
| **SCR-009** | Special Card Action Modal(s) | Interactive choices for Iguana (±1), Chameleon (suit), Crocodile (1 of 3), Copycat (1 of 3), Golden Retriever (1 of 3), Unicorn (1 of 3), Raccoon (pile target), Lizard Wizard (Dragon↔Snake). | Effect summaries indexed; modal layouts uninspected. | `OBS-014`, `OBS-030` | NOT ACCESSIBLE | Pending |
| **SCR-010** | Round End / Score Summary | Shows predicted vs won tricks and round score delta. | Exact breakdown layout & animation uninspected. | `OBS-011`, `OBS-030` | NOT ACCESSIBLE | Pending |
| **SCR-011** | Game Over / Results Screen | Final podium & replay trigger. | Displays top 3 scores; rematch controls uninspected. | `OBS-019`, `OBS-030` | NOT ACCESSIBLE | Pending |
| **SCR-012** | Account / Quests / Skin Store | Registered user profile, challenges, Eggs currency, unlockable card skins, leaderboard. | Exists in original; mostly out of scope for private edition. | `OBS-022` | NOT ACCESSIBLE | Pending |
| **SCR-013** | Disconnect / Error Overlay | Notifies player of lost connection. | Observed copy: *"Disconnected. Please refresh to reconnect. It was probably a Raccoon."* | `OBS-023`, `OBS-032` | PARTIALLY VERIFIED | Pending |
| **SCR-014** | Settings / Audio / About Modal | Sound, credits, legal/newsletter links. | Newsletter privacy note & credits indexed; audio/language toggles uninspected. | `OBS-003`, `OBS-024`, `OBS-036`, `OBS-037` | NOT ACCESSIBLE | Pending |

## 4. Screen Audit Checklist (To Complete Live)

For each screen `SCR-001`–`SCR-014`, capture when browser access is restored:
- [ ] Desktop screenshot (`1440×900`) and Mobile screenshot (`390×844`)
- [ ] Exact URL path / route
- [ ] Exact verbatim button labels, error texts, tooltips
- [ ] Primary/secondary actions & disabled states
- [ ] Keyboard/focus behavior & modal dismiss triggers
- [ ] Any hidden controls requiring host role or ≥ 2 players

## 5. Dependencies

- [ORIGINAL_PRODUCT_ANALYSIS.md](ORIGINAL_PRODUCT_ANALYSIS.md)
- [USER_FLOW_ANALYSIS.md](USER_FLOW_ANALYSIS.md)
- [SCREEN_SPECIFICATIONS.md](../03-user-experience/SCREEN_SPECIFICATIONS.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial 14-screen reference inventory (marked pending live audit). |
| 0.2.0 | 2026-12-26 | Research | Removed changelog dates and legacy UI notes per `DEC-015`; marked `SCR-004` out of scope (`NOT APPLICABLE`) and updated `SCR-005`/`SCR-007` for `DEC-012`/`DEC-003`. |
