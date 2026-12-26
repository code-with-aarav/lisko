---
title: "Settings Analysis"
document_id: "LSK-DOC-032"
version: "0.4.0"
status: "DRAFT"
owner: "Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Settings Analysis

## 1. Document Purpose

Separates known/unknown **room settings** and **player settings** of `playlisko.com` from the proposed private-edition configuration surface.

## 2. Original Product Settings Inventory

| Category | Setting | Known Detail | Evidence | Status |
|---|---|---|---|---|
| **Room** | Game Mode | Classic, Beginner, Battle Royale, Candy Mountain, Go Big Or Go Home, Paranoia / Random, Custom (`OBS-015`). Separate rule options: Queen of the Hill, Secret Guessing, Risk It!. | Web search index (`playlisko.com`) | PARTIALLY VERIFIED |
| **Room** | Room Privacy | Public vs Private rooms via shareable links (`OBS-018`). | Web search index (`playlisko.com`) | PARTIALLY VERIFIED |
| **Room** | Special Card Counts | Toggle/count per card; owner-supplied [card_inventory_updated_ranges.xlsx](../../card_inventory_updated_ranges.xlsx) sets **60 fixed base / 102 max** (Dragons `4`, Snakes `4` fixed; specials `0..maxCount`, Hedgehog `0–2`, Crocodile `0–2`). Live UI min/max sliders uninspected. | Owner spreadsheet (`card_inventory_updated_ranges.xlsx`) | APPROVED (`DEC-012`) |
| **Room** | Ready Requirement | No manual Ready button (`OBS-018`). | Web search index (`playlisko.com`) | PARTIALLY VERIFIED |
| **Room** | Turn Timer / AFK / Max Players | Unknown exact controls (`OBS-035`). | Blocked | NOT ACCESSIBLE |
| **Player** | Sound / Music Mute & Volume | Uninspected (`OBS-036`). | Blocked | NOT ACCESSIBLE |
| **Player** | Card Skins | Unlockable cosmetic skins (`OBS-022`). | Web search index (`playlisko.com`) | PARTIALLY VERIFIED |
| **Player** | Language / Theme / Reduced Motion | Uninspected (`OBS-036`). | Blocked | NOT ACCESSIBLE |
| **Player** | Video Chat Toggle | Excluded by owner (`DEC-008`, 2026-12-26). | Excluded | REMOVED |

## 3. Proposed Private-Edition Settings Design

### 3.1 Host Room Settings (Synced Server-Side)

| Setting Key | Type | Default | Release | Category |
|---|---|---|---|---|
| `mode` | Enum (`classic`, `beginner`, `battle_royale`, `candy_mountain`, `go_big`, `custom`) | `classic` | v1.0 (`classic`/`beginner`); v1.2 (rest) | ORIGINAL |
| `rounds` | Int (`5` or `10`; pending `3–10` custom) | `10` | v1.0 (`10` standard, `5` short optional) | ORIGINAL / PROPOSED |
| `trumpRule` | Fixed (`random`) | `random` (no flipped-card toggle — `DEC-003`) | v1.0 | APPROVED (`DEC-003`) |
| `soloCorrectBonus` | Boolean + Int | `false` / `0` | v1.3 / pending `OBS-040` | PENDING |
| `deck` | `DeckSettings` (`dragon`, `snake` default `ON` at `4`; `specials` 18 types default `OFF` with `card_inventory.xlsx` defaults) | **60-card default deck** (52 fixed numbered + 4 Dragons + 4 Snakes); 102 full default copies | v1.0 (base toggles) / v1.1–v1.2 (specials) | OWNER-LOCKED (`CARD_RULES_SPECIFICATION.md`) |
| `lobbyStartGuard` | Server rule: `totalDeckSize >= playerCount * 10` | Always enforced (blocks start if deck < `playerCount * 10`) | v1.0 | OWNER-LOCKED |
| `turnTimerSeconds` | `null` (off) \| `30` \| `45` \| `60` \| `90` | `null` (casual friends) | v1.3 | PROPOSED |
| `roomLocked` | Boolean | `false` | v1.0 | PROPOSED |
| `passcodeHash` | Optional secret | `null` | v1.0 | PROPOSED |
| `chatEnabled` | Boolean | `true` | v1.3 | PROPOSED |
| `reactionsEnabled` | Boolean | `true` | v1.1 | ORIGINAL |
| `battleRoyaleLives` | Int (TBD after `OBS-015` verify) | Pending | v1.2 | ORIGINAL / PENDING |

### 3.2 Client Player Preferences (Saved in `localStorage`)

| Setting Key | Type | Default | Release |
|---|---|---|---|
| `soundEnabled` | Boolean | `true` | v1.0 |
| `soundVolume` | Float `0..1` | `0.6` | v1.0 |
| `reducedMotion` | Enum (`system`, `on`, `off`) | `system` | v1.0 |
| `confirmPlayOnMobile` | Boolean | `true` (touch) / `false` (mouse) | v1.0 |
| `highContrastSuits` | Boolean | `false` (suit symbols always on) | v1.0 |
| `handSortOrder` | Enum (`suit_rank`, `rank_suit`, `as_dealt`) | `suit_rank` | v1.0 |
| `tableTheme` | Enum (`classic_felt`, `midnight`, `light_parchment`) | `classic_felt` | v2.0 |

## 4. Dependencies

- [ROOM_MANAGEMENT.md](../04-functional-requirements/ROOM_MANAGEMENT.md)
- [GAME_MODE_ANALYSIS.md](GAME_MODE_ANALYSIS.md)
- [SCREEN_SPECIFICATIONS.md](../03-user-experience/SCREEN_SPECIFICATIONS.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial original vs proposed settings analysis. |
| 0.2.0 | 2026-12-26 | Research | Updated mode/rule-option inventory, recorded owner-locked `DeckSettings` (52 fixed + Dragon/Snake default ON + 18 specials default OFF = 60/102) and `totalDeckSize >= playerCount * 10` start guard, and flagged Hedgehog/Crocodile `2` vs Jan 2022 `1` discrepancy. |
| 0.3.0 | 2026-12-26 | Research | Removed historical Jan 2022 Hedgehog/Crocodile `1`-copy note per owner ruling (present setting `2` governs); linked verified `card_inventory.xlsx` directly. |
| 0.4.0 | 2026-12-26 | Research | Stripped remaining changelog references and locked `trumpRule = random` per `DEC-015` / `DEC-003`. |
