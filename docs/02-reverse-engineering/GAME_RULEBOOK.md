---
title: "Game Rulebook (Original Reference)"
document_id: "LSK-DOC-026"
version: "0.4.0"
status: "DRAFT"
owner: "Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Game Rulebook (Original Reference)

> **Authoritative Source:** Single source of truth for **original Lisko gameplay rules** (`GAME-001`–`GAME-022`). **Do NOT mix `PROPOSED` house rules or private-edition additions into this file.**

## 1. Document Purpose

Documents the original rules of `playlisko.com` strictly by evidence tier:
- **Verified Rules:** *(0 currently — live Chrome audit blocked.)*
- **Partially Verified Rules:** Supported by current `playlisko.com` Handbook / indexed evidence or owner rulings (`DEC-015`); remaining live edge cases noted explicitly.
- **Unverified / Conflicting Rules:** Explicitly flagged unresolved questions.

## 2. Game Rules Registry (`GAME-001` – `GAME-022`)

### 2.1 Setup & Deck (`PARTIALLY VERIFIED`)

- **GAME-001 — Player Count:** A match supports **2 to 6 players** (`OBS-002`, `PARTIALLY VERIFIED`).
- **GAME-002 — Base Deck:** Standard base deck contains **60 cards**: 4 colors (Red, Blue, Green, Yellow) × 13 numbered Lizards (1–13), plus **4 Dragons** and **4 Snakes** (`OBS-006`, `PARTIALLY VERIFIED`).
- **GAME-003 — Match Length & Dealing:** Standard game runs **10 rounds**. In Round *n*, each player is dealt *n* cards (Round 1 = 1 card, ..., Round 10 = 10 cards). Note: Exact behavior when 6 players + special cards + Armadillo exceed deck size is unresolved (`OBS-033`, `UNVERIFIED`).
- **GAME-004 — Practice Mode Length:** Solo practice vs AI uses a shorter **5-round** format (`OBS-016`, `PARTIALLY VERIFIED`).

### 2.2 Trump Determination (`DEC-003` / `DEC-015` — APPROVED)

- **GAME-005 — Random Trump Color:** Each round selects one of the 4 suit colors (`red`, `blue`, `green`, `yellow`) **randomly** (`OBS-009`, `DEC-003`). Legacy flipped-trump behavior and outdated static `/rules` text are out of scope per `DEC-015`.

### 2.3 Prediction / Guessing Phase (`PARTIALLY VERIFIED`)

- **GAME-006 — Exact Prediction Objective:** Each round before playing tricks, every player submits a guess of how many piles (tricks) they will win (`0` to `tricks in round`, exact bounds with Iguana/Armadillo pending) (`OBS-004`, `OBS-010`).
- **GAME-007 — Last-Guesser Restriction (Classic):** In **Classic** mode, the total sum of all players' guesses **cannot equal** the number of tricks in that round; the last player to guess is blocked from choosing the forbidden value (`OBS-010`).
  - *Exception 1:* **Exempt in Round 1** (`OBS-010`, owner-locked `DEC-015`).
  - *Exception 2:* **Removed in all rounds** in **Beginner** mode (`OBS-015`).

### 2.4 Trick Play & Following Suit (`PARTIALLY VERIFIED`)

- **GAME-008 — Turn Sequence:** Each trick has one card played per active player sequentially. Handbook: *"The winner of the trick always plays the first card of the next trick."* Round ends *"until no player has cards in their hands."* (`OBS-013`). Round 1 starter & clockwise/counter-clockwise rotation are `UNVERIFIED` (`OBS-039`).
- **GAME-009 — Suit Card Definition:** The first numbered Lizard card (1–13) with a color (red, blue, green, yellow) played in a trick sets the **suit color** (led color) (`OBS-007`, Handbook).
- **GAME-010 — Following Suit:** Subsequent players **must** play a card of the led suit color if they hold one. If unable, they may play any card (including trump or specials) (`OBS-007`, Handbook).
- **GAME-011 — Dragon, Snake & Special Exemption:** Handbook verbatim: *"Special cards such as snakes and dragons can be played at any time, even if you have the suit color."* (`OBS-007`, Handbook). *(Confirm per-card exceptions, if any, live.)*

### 2.5 Trick Winner Hierarchy (`PARTIALLY VERIFIED`)

- **GAME-012 — Base Resolution Order:** Ignoring optional special-card overrides, the winner of a pile is determined strictly by:
  1. **First Dragon** played wins (subsequent Dragons lose to the first).
  2. **Highest Trump** color numbered Lizard wins.
  3. **Highest First Color** (led suit) numbered Lizard wins.
  4. **Snake:** *"Snakes don't win. Except all played cards are snakes, then first snake wins. There are special cards such as the Chameleon which also don't win. They have the same value as a snake."* (`OBS-008`, Handbook).

### 2.6 Scoring (`PARTIALLY VERIFIED` / `UNVERIFIED`)

- **GAME-013 — Exact Guess Score:** If `actualTricks === predictedTricks`, player earns **`+20 + (10 × actualTricks)`** points (`OBS-011`). Example: predict 3, win 3 → `+50`. Predict 0, win 0 → `+20`.
- **GAME-014 — Missed Guess Penalty:** If `actualTricks !== predictedTricks`, player loses **`10 × |predictedTricks − actualTricks|`** points (`OBS-011`). Negative total scores are allowed. Example: predict 4, win 1 → `−30`.
- **GAME-015 — Solo-Correct Bonus:** `UNVERIFIED` (`OBS-012`, `OBS-040`). Marketing text mentions earning more if you are the only correct player, but rules snippet does not include a bonus formula.
- **GAME-016 — Match Winner & Top 3:** After Round 10, highest cumulative score wins; Game Over screen shows top 3 scores (`OBS-019`). Exact tiebreaker is `UNVERIFIED` (`OBS-034`).

### 2.7 Optional Special Cards & Mode Rules (`PARTIALLY VERIFIED` / `UNVERIFIED`)

- **GAME-017 — Special Card Pool:** Up to **18** optional cards listed authoritatively with verbatim Handbook descriptions in [CARD_CATALOG.md](CARD_CATALOG.md) (`OBS-014`, including `CARD-SP-18` Blizzard; Unicorn confirms *"Those 3 don't even need to be enabled"*).
- **GAME-018 — Anaconda Reveal & Tail Rule:** Cards played after Anaconda remain hidden until end of pile; Anaconda tail leaves pile on reveal and does not count toward Komodo Dragon (`OBS-014`, owner-confirmed).
- **GAME-019 — Anaconda + Hedgehog Interaction:** Hedgehog played after Anaconda destroys qualifying revealed cards (`OBS-014`).
- **GAME-019A — Komodo Dragon & Lizard Wizard:** Komodo Dragon: *"Wins against everything, even Dragons. If this wins, gain 1 pile for each card on the pile that isn't a numbered Lizard."* Lizard Wizard does **not** transform Komodo Dragons into Snakes. Per owner-locked current rule, Komodo counts itself, all other non-numbered / special-origin cards (`Raccoon`, `Copycat`, `Egg`, `Golden Egg`, `Golden Retriever`, `Unicorn`), and all destroyed cards (no double-counting; Anaconda tail excluded).
- **GAME-019B — Salamander Override:** Highest-priority override (`Stage 0`). If not destroyed, Salamander voids the entire pile (`winnerId = null`, `tricksAwarded = 0`); if destroyed, Stage 0 skips it.
- **GAME-020 — Battle Royale Lives:** Players start with lives (exact starting count `UNVERIFIED`); each wrong guess deducts 1 life; last player standing wins (`OBS-015`).
- **GAME-021 — Candy Mountain Preset:** Played with 10 Unicorns as the only special cards (`OBS-015`).
- **GAME-022 — Special Card Precedence Matrix:** **UNVERIFIED** (`OBS-038`). Multi-card simultaneous effects (e.g., Salamander + Komodo + T-Rex + Raccoon + Lizard Wizard + Hedgehog + Crocodile) must be tested live before implementation.

## 3. Remaining Live Edge Checks

1. `GAME-003` Armadillo low-deck behavior (`OBS-033`).
2. `GAME-008` Starting player selection & turn direction (`OBS-039`).
3. `GAME-015` Only-correct-player / Saboteur bonus (`OBS-040`).
4. `GAME-016` Tiebreaker rule for equal scores (`OBS-034`).
5. `GAME-020` Starting lives count & simultaneous-elimination handling in Battle Royale.
6. `GAME-022` Remaining pairwise interactions outside locked Salamander/Komodo/Lizard-Wizard/Anaconda rules (`OBS-038`).

## 4. Dependencies

- [ORIGINAL_PRODUCT_ANALYSIS.md](ORIGINAL_PRODUCT_ANALYSIS.md)
- [CARD_CATALOG.md](CARD_CATALOG.md)
- [GAME_MECHANICS.md](GAME_MECHANICS.md)
- [SCORING_SPECIFICATION.md](../04-functional-requirements/SCORING_SPECIFICATION.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial original rulebook separating partially verified rules from unresolved conflicts. |
| 0.2.0 | 2026-12-26 | Research | Updated special card count to 18 (added Blizzard ref), logged verbatim Jan 2022 random-trump removal quote, and added `GAME-019A` (Komodo Dragon wording & Lizard Wizard exclusion). All entries remain `PARTIALLY VERIFIED` / `UNVERIFIED` pending live verification. |
| 0.3.0 | 2026-12-26 | Research | Integrated owner-pasted *"The Rules of Lisko (Handbook)"* verbatim quotes for trick lead, round end, following suit/special exemptions, Snake-tier specials, and Unicorn pool. |
| 0.4.0 | 2026-12-26 | Research | Cleaned to present-day live PlayLisko only (`DEC-015`, `DEC-003`): random trump locked, legacy flipped-trump text and changelog dates removed, and locked `GAME-019A` (Komodo) + `GAME-019B` (Salamander Stage 0) recorded. |
