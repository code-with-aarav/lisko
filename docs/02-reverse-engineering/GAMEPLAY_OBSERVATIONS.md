---
title: "Gameplay Observations"
document_id: "LSK-DOC-024"
version: "0.2.0"
status: "DRAFT"
owner: "Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Gameplay Observations

## 1. Document Purpose

Captures **present-day live** gameplay notes and owner-locked rules for `playlisko.com` (per `DEC-015`, no changelog history or legacy versions are tracked) and provides a structured playtest observation log for remaining live checks.

## 2. Locked Current Gameplay Notes

| Area | Current Behavior / Rule | Status |
|---|---|---|
| **Trump Selection** | Random trump color each round (`DEC-003`, `OBS-009`). | APPROVED / OWNER-LOCKED |
| **Guess Restriction** | Last-guesser restriction applies in Classic; exempt in Round 1 and absent in Beginner (`OBS-010`, `OBS-015`). | PARTIALLY VERIFIED |
| **Deck & Toggles** | 52 fixed numbered + Dragon (4) ON + Snake (4) ON = 60 default; 18 specials OFF (42 copies / 102 full) with individual toggles & custom counts (`DEC-012`). | APPROVED / OWNER-LOCKED |
| **Salamander** | Stage 0 override: if not destroyed, voids entire pile (`winnerId = null`, `tricksAwarded = 0`). | APPROVED / OWNER-LOCKED |
| **Komodo Dragon** | Counts itself, all other non-numbered / special-origin cards, and all destroyed cards; excludes Anaconda tail; Lizard Wizard does not transform Komodo Dragon. | APPROVED / OWNER-LOCKED |
| **Anaconda** | Cards played after it are hidden until end of pile; tail leaves pile on reveal; revealed cards are subject to Hedgehog destruction. | PARTIALLY VERIFIED / OWNER-CONFIRMED |
| **Squirrel** | Forces following players to play special cards if able. | PARTIALLY VERIFIED |
| **Lobby & End Screen** | No manual Ready button; Game Over shows top 3 scores; card reactions active (`OBS-018`–`OBS-020`). | PARTIALLY VERIFIED |
| **Disconnection Humor** | Disconnect screen blames a Raccoon (`OBS-023`). | PARTIALLY VERIFIED |

## 3. Focused Live Playtest Observation Sheet (Remaining Items Only)

| Session Date | Players | Mode | Special Cards Enabled | Scenario Tested | Actual Observed Behavior | Screenshot / Video | Observer |
|---|---|---|---|---|---|---|---|
| *TBD* | 6p | Custom | Armadillo + Specials | Round 10 low-deck draw behavior | *Pending* | *Pending* | *TBD* |
| *TBD* | 3p | Custom | Salamander + Raccoon + Hedgehog | Next-trick leader after void; Hedgehog vs Hedgehog; `leadColor` on destroyed card | *Pending* | *Pending* | *TBD* |
| *TBD* | 2p | Classic | None | Equal tie on final score & Saboteur bonus | *Pending* | *Pending* | *TBD* |
| *TBD* | 3p | Classic | None | Mid-turn browser refresh & phone sleep | *Pending* | *Pending* | *TBD* |
| *TBD* | 2p | All Modes | Preset Defaults | Exact preset configs (Battle Royale, Candy Mountain, Go Big Or Go Home, Paranoia) | *Pending* | *Pending* | *TBD* |

## 5. Dependencies

- [ORIGINAL_PRODUCT_ANALYSIS.md](ORIGINAL_PRODUCT_ANALYSIS.md)
- [CARD_CATALOG.md](CARD_CATALOG.md)
- [GAME_RULEBOOK.md](GAME_RULEBOOK.md)
- [EDGE_CASES.md](../04-functional-requirements/EDGE_CASES.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial changelog-based gameplay notes and live playtest sheet. |
| 0.2.0 | 2026-12-26 | Research | Removed changelog/historical timeline per `DEC-015` (present-day live baseline only); narrowed playtest sheet to remaining live checks. |
