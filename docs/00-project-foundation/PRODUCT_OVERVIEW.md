---
title: "Product Overview"
document_id: "LSK-DOC-007"
version: "0.2.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Product Overview

> **Authoritative Source:** High-level summary of the product and the distinction between original baseline behavior and private-edition adaptations.

## 1. Product summary

Lisko is a private, browser-based recreation of PlayLisko for the owner and invited people. The owner has selected full fidelity: the completed application should reproduce every capability verified in the approved original reference baseline. The reference version/date is still pending approval, and current public-index observations are not a substitute for direct inspection.

The product is a web application. Private access changes who can enter and discover rooms; it does not reduce the game rules, modes, card catalogue, screens, social features, or experience fidelity that are present in the selected baseline.

## 2. Capability model

| Capability | Recreation requirement | Current evidence status |
|---|---|---|
| Core card game | Reproduce all baseline deck, prediction, trick, scoring, round, and match rules. | Partially verified; live parity testing required. |
| Special cards | Reproduce every card and pairwise interaction present in the baseline. | Indexed candidate catalogue; effects/precedence require verification. |
| Game modes | Reproduce every baseline mode and its setup/configuration. | Candidate modes indexed; direct verification pending. |
| Rooms and lobby | Reproduce baseline setup and host controls, with invite-only access. | Screens and defaults require inspection. |
| Multiplayer | Reproduce baseline player capacity and synchronization behavior; improve reliability without changing rules. | Partially verified. |
| Social/communication | Include reactions, chat, voice/video, or other social features if present in selected baseline. | Version-dependent; pending. |
| Accounts/progression | Include baseline profiles, statistics, quests, currency, leaderboards, and cosmetics where present live; privatize global surfaces as needed. | Indexed; live check pending. |
| Tutorial/practice/spectating | Include each capability if present in selected baseline. | Requires direct inspection. |
| Visual/audio experience | Match layout, typography, card presentation, animation, sound, and responsive behavior using independently created assets. | Not yet directly inspected. |
| Access | Owner and invited people only; no public matchmaking or public room discovery. | Owner decision approved. |

## 3. Product loop

The exact loop and its transitions will be documented from the selected baseline in `USER_FLOW_ANALYSIS.md`, `GAME_RULEBOOK.md`, and `SCREEN_INVENTORY.md`. The existing generalized flow is provisional until validated.

## 4. Private-edition adaptations

- Invitation-only application access.
- No public matchmaking, public room directory, or public user discovery.
- Private-group equivalents for public social/ranking features where appropriate.
- Reliability, privacy, and security hardening that does not change original game outcomes.

## 5. Non-goals

Do not copy proprietary source code, private APIs, trademarks, protected artwork, or sound recordings. Public discovery/matchmaking and native mobile binaries are outside the currently approved access/platform model. Monetization is not required for this private project.

## 6. Sources of truth

- Full-parity definition and baseline selection: `RECREATION_POLICY.md`.
- Product requirements: `PRD.md`.
- Final product boundaries: `PRODUCT_SCOPE.md`.
- Feature inventory: `FEATURE_CATALOG.md` (provisional until research is complete).
- Original evidence: `ORIGINAL_PRODUCT_ANALYSIS.md`.
- Original game rules: `GAME_RULEBOOK.md` (not implementation-ready until all blocking observations are verified).
