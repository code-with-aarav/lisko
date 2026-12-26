---
title: "Game Mode Analysis"
document_id: "LSK-DOC-033"
version: "0.3.0"
status: "DRAFT"
owner: "Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Game Mode Analysis

## 1. Document Purpose

Analyzes every game mode identified on `playlisko.com` (`OBS-015`, `OBS-016`), noting confirmed details, unknowns requiring live inspection, and target release mapping.

## 2. Mode Comparison Matrix

| Mode Name | Known Rules Summary (`PARTIALLY VERIFIED`) | Special Cards Included | Win / End Condition | Unknowns Requiring Verification | Target Release |
|---|---|---|---|---|---|
| **Classic** | Core Lisko: 10 rounds, exact predictions, last-guesser restriction applies except Round 1 (`OBS-005`, `OBS-010`). | Default 60-card deck (52 numbered + 4 Dragons + 4 Snakes); 18 specials OFF by default (`DEC-012`). | Highest cumulative score after Round 10 (`OBS-019` / `GAME-016`). | Core rules locked; verify remaining live edge cases only. | **v1.0** |
| **Beginner** | Same as Classic, **without** the last-guesser restriction (`OBS-015`). | Same 60-card default deck (confirm live). | Highest score after Round 10. | Confirm exact special cards enabled live. | **v1.0** |
| **Battle Royale** | Players have lives; wrong guess costs 1 life (`OBS-015`). | Pending verify. | Last player standing wins. | Starting life count, simultaneous elimination, spectator view. | **v1.2** |
| **Candy Mountain** | Played with **10 Unicorns** as the only special cards (`OBS-015`). | 10 × `CARD-SP-10` Unicorn (+ 60-card base deck — verify live). | Highest score after 10 rounds (verify). | Confirm guess restriction & Unicorn card pool. | **v1.2** |
| **Go Big Or Go Home** | Preset centered on **Komodo Dragon** (`OBS-015`). | Komodo Dragon (exact count & other cards unverified). | Highest score (verify). | Full card list & scoring rules if any. | **v1.2** |
| **Paranoia / Random Mode** | Randomized selection of special cards with no helper card (`OBS-015`, re-checked 2026-12-26). | Randomized subset (exact count & pool unverified). | Highest score (verify). | Confirm whether still present in current live mode selector & exact pool rules. | **PENDING** |
| **Custom** | Host configures mode parameters & special card loadout (`OBS-015`). | Host-selected subset/counts. | Configured mode end condition. | Min/max limits per card & deck-size safety caps (`OBS-033`). | **v1.1** |
| **Solo Practice (AI)** | 5-round short game vs simple AI opponents (`OBS-016`). | Subset compatible with AI (verify). | Highest score after 5 rounds. | Difficulty levels & supported special cards. | **v2.0** |

## 2.1 Special Rule Toggles & Prediction Options (`PARTIALLY VERIFIED`, `OBS-015`)

Confirmed via `playlisko.com` index (2026-12-26) as **rule/feature options** distinct from top-level game modes (exact live UI grouping pending browser inspection):

| Option Name | Indexed Behavior (`PARTIALLY VERIFIED`) | Verification Needed |
|---|---|---|
| **Queen of the Hill** | Trump card is always a Chameleon; whichever color wins the trick becomes the new trump color for the next play. | Interaction when a non-colored card (Dragon, Snake, special) wins; current live availability. |
| **Secret Guessing** | Players' trick predictions stay hidden until every player has submitted their guess for the round. | Interaction with last-guesser Hook Rule (`OBS-010`). |
| **Risk It!** | Feature/UI option allowing players to "risk it" for bonus points regarding their round predictions. | Exact scoring multiplier/penalty & whether toggleable per room. |

## 3. Default Deck Configuration (`DEC-012` — APPROVED)

Per owner-approved [card_inventory_updated_ranges.xlsx](../../card_inventory_updated_ranges.xlsx), default **Classic** starts with the **60-card deck** (52 fixed numbered cards + 4 fixed Dragons + 4 fixed Snakes ON), while all 18 special cards start **OFF** with individual ON/OFF toggles and custom counts capped strictly at `0..defaultCount` (0–42 special copies / 102 max full deck). Lobby enforces `totalDeckSize >= playerCount * 10` (`>= playerCount` with `Until The Bitter End`).

## 4. Dependencies

- [GAME_RULEBOOK.md](GAME_RULEBOOK.md)
- [CARD_CATALOG.md](CARD_CATALOG.md)
- [PRODUCT_ROADMAP.md](../01-product-strategy/PRODUCT_ROADMAP.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial analysis of 7 indexed reference modes and Classic default ambiguity. |
| 0.2.0 | 2026-12-26 | Research | Added `Paranoia / Random Mode` and Section 2.1 separating special-rule options (`Queen of the Hill`, `Secret Guessing`, `Risk It!`) from top-level modes; all remain `PARTIALLY VERIFIED` pending live UI check. |
| 0.3.0 | 2026-12-26 | Research | Removed changelog dates and legacy default ambiguity per `DEC-015` / `DEC-012`; locked Classic default to 60-card deck with 18 specials OFF + individual toggles. |
