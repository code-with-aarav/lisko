---
title: "Glossary"
document_id: "LSK-DOC-012"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Glossary

## 1. Document Purpose

Standardizes game, product, architecture, and evidence terminology used across all 100 documentation files so humans and AI coding agents interpret terms identically.

## 2. Game Terminology

| Term | Definition | Classification |
|---|---|---|
| **Lisko** | Name of the reference card game (`playlisko.com`, Finnish for "lizard") and working name of this project. | ORIGINAL / PENDING |
| **Trick / Pile** | One play cycle in which every active player contributes a card (or replacement effect) to the central pile; won by one player (or nobody if Salamander resolves). | ORIGINAL (`OBS-004`, `OBS-014`) |
| **Round** | A sequence of dealing, trump setting, guessing, playing *N* tricks, and scoring. Standard game = 10 rounds (`OBS-005`). | ORIGINAL (`PARTIALLY VERIFIED`) |
| **Match / Game** | Complete session from Round 1 through the final round (or last player standing in Battle Royale). | ORIGINAL |
| **Lizard (Numbered Card)** | Standard suit card in 4 colors (Red, Blue, Green, Yellow) numbered 1–13 (52 total in base deck). | ORIGINAL (`OBS-006`) |
| **Suit / Led Color / First Color** | Color of the first numbered Lizard card played in a trick; subsequent players must follow suit if holding that color. | ORIGINAL (`OBS-007`) |
| **Following Suit** | Rule requiring a player to play a card matching the trick's led color if able; Dragons, Snakes (and pending verification: other special cards) may ignore this restriction. | ORIGINAL (`OBS-007`) |
| **Trump (Trump Color)** | Designated dominant color for the round that beats non-trump numbered cards. Selection method has an open conflict (`OBS-009`). | ORIGINAL (`PARTIALLY VERIFIED`) |
| **Dragon** | Base high-tier special card (4 in base deck); first Dragon played in a trick beats trump and numbered cards unless altered by a special card (e.g., Lizard Wizard, Komodo Dragon, Salamander). | ORIGINAL (`OBS-006`, `OBS-008`) |
| **Snake** | Base low-tier special card (4 in base deck); loses to numbered cards, trump, and Dragons unless all cards played are Snakes (first Snake wins). | ORIGINAL (`OBS-006`, `OBS-008`) |
| **Special Card / Chaos Card** | Optional animal cards toggled on per game mode/custom config (e.g., Hedgehog, Raccoon, Anaconda, Salamander). | ORIGINAL (`OBS-014`) |
| **Guess / Prediction / Bid** | Non-negative integer submitted before trick play stating how many piles a player aims to win in the current round. | ORIGINAL (`OBS-010`) |
| **Guess Restriction (Screw the Dealer)** | Rule in Classic mode preventing the last guessing player from picking a value that makes `sum(all guesses) == tricks in round` (disabled in Round 1 and in Beginner mode). | ORIGINAL (`OBS-010`) |
| **Starting Player / Leader** | Player who plays the first card of a trick (trick winner leads the next trick). | ORIGINAL (`OBS-013`) |
| **Eggs** | In `playlisko.com`, both (a) a random-card special card and (b) a soft currency for cosmetic store items. | ORIGINAL (`OBS-014`, `OBS-022`) |

## 3. Product & Private-Edition Terms

| Term | Definition | Classification |
|---|---|---|
| **Room** | Private virtual table holding 2–6 seated players, configuration, invite token, and active match state. | PROPOSED |
| **Host** | Player with room-management privileges (configure rules, start match, lock room, kick/pause, rematch). | PROPOSED |
| **Invite Token** | High-entropy secret string embedded in a private room URL or short room code used to admit invited players. | PROPOSED |
| **House-Rule Preset** | Saved named configuration of game mode, round count, turn timer, and special-card counts. | PROPOSED |
| **Seat Reservation** | Period during which a disconnected player's seat and hand remain held for seamless reconnection. | PROPOSED |
| **Bot Takeover** | Optional fallback where an automated AI plays valid moves for a timed-out/disconnected player. | PROPOSED |
| **Player Projection (Sanitized View)** | Server-filtered game state sent to one specific client, hiding opponents' hands, deck order, and hidden Anaconda cards. | PROPOSED |

## 4. Technical & Documentation Terms

| Term | Definition |
|---|---|
| **Server-Authoritative** | Architecture where only the backend game engine validates intents, shuffles cards, resolves effects, and persists canonical state. |
| **Deterministic Engine** | Pure state-transition module where `(state, command, seededRng) -> (nextState, events)` produces repeatable outputs for testing and replay. |
| **Idempotency Key / Action Seq** | Client-supplied unique identifier ensuring duplicate clicks or retried WebSocket packets are executed at most once. |
| **Evidence Status** | One of: `VERIFIED`, `PARTIALLY VERIFIED`, `UNVERIFIED`, `NOT ACCESSIBLE`, `NOT APPLICABLE`. |
| **Feature Category** | One of: `ORIGINAL` (reference behavior), `PROPOSED` (new improvement), `PENDING` (awaiting research or decision). |
| **ADR** | Architecture Decision Record documenting context, options, decision, and trade-offs. |
| **MoSCoW** | Prioritization labels: Must Have, Should Have, Could Have, Won't Have (for this release). |

## 5. ID Prefix Reference

| Prefix | Meaning | Authoritative File |
|---|---|---|
| `LSK-DOC-###` | Unique document identifier | Every document's frontmatter |
| `OBS-###` | Original-product observation | [ORIGINAL_PRODUCT_ANALYSIS.md](../02-reverse-engineering/ORIGINAL_PRODUCT_ANALYSIS.md) |
| `CARD-###` / `CARD-SP-##` | Card catalog identifier | [CARD_CATALOG.md](../02-reverse-engineering/CARD_CATALOG.md) |
| `FEAT-###` | Product feature | [FEATURE_CATALOG.md](../01-product-strategy/FEATURE_CATALOG.md) |
| `FR-###` / `NFR-###` | Functional / Non-functional requirement | [FUNCTIONAL_REQUIREMENTS.md](../04-functional-requirements/FUNCTIONAL_REQUIREMENTS.md) / [NON_FUNCTIONAL_REQUIREMENTS.md](../04-functional-requirements/NON_FUNCTIONAL_REQUIREMENTS.md) |
| `GAME-###` | Game-rule / engine requirement | [GAME_RULEBOOK.md](../02-reverse-engineering/GAME_RULEBOOK.md) |
| `US-###` / `AC-###` | User story / Acceptance criterion | [USER_STORIES.md](../04-functional-requirements/USER_STORIES.md) / [ACCEPTANCE_CRITERIA.md](../04-functional-requirements/ACCEPTANCE_CRITERIA.md) |
| `ADR-###` | Architecture decision record | [ARCHITECTURE_DECISION_RECORDS.md](../05-technical-architecture/ARCHITECTURE_DECISION_RECORDS.md) |
| `TASK-###` | Implementation task | [TASK_BREAKDOWN.md](../06-development/TASK_BREAKDOWN.md) |
| `TC-###` | Test case | [TEST_CASES.md](../07-quality-assurance/TEST_CASES.md) |
| `RISK-###` | Project risk | [RISKS_DEPENDENCIES.md](../09-project-management/RISKS_DEPENDENCIES.md) |
| `DEC-###` / `OQ-###` | Decision / Open question | [DECISION_LOG.md](../09-project-management/DECISION_LOG.md) |

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial standardized glossary and ID registry. |
