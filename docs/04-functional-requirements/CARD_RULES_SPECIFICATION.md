---
title: "Card Rules Specification"
document_id: "LSK-DOC-049"
version: "0.4.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Card Rules Specification

## 1. Document Purpose

Translates [CARD_CATALOG.md](../02-reverse-engineering/CARD_CATALOG.md) into deterministic, implementation-ready validation and resolution logic specifications—clearly gating every unverified special-card edge rule behind Phase 0 live verification.

## 2. Base Deck Validation & Resolution (MVP v1.0)

### 2.1 Card Identity Model

```ts
type SuitColor = 'red' | 'blue' | 'green' | 'yellow';
type CardKind =
  | { type: 'lizard'; suit: SuitColor; rank: number } // rank 1..13
  | { type: 'dragon' }
  | { type: 'snake' }
  | { type: 'special'; specialId: SpecialCardId };
```

Every card instance in a match receives a unique immutable `instanceId` (UUID/short ID) so duplicate special cards or copied cards (`Copycat`, `Golden Retriever`) never collide.

### 2.1.1 Owner-Locked Deck Configuration Schema (`card_inventory.xlsx`, 2026-12-26)

- **Numbered cards (52):** 4 colors × 13 cards each — **always locked `ON`**, non-editable.
- **Dragon (4) & Snake (4):** Default **`ON`** to form the **60-card default deck**; each has its own toggle + quantity stepper.
- **Special cards (18 types, 42 default copies):** Default **`OFF`**; each has an ON/OFF toggle + quantity stepper pre-filled with its default count from `card_inventory.xlsx` (see [CARD_CATALOG.md](../02-reverse-engineering/CARD_CATALOG.md) for all 18 counts; total deck = **60 default / 102 full**).
- **Lobby Start Guard:** Match start requires **`totalDeckSize >= playerCount * 10`** (e.g., 6 players require ≥ 60 cards; disabling Dragons/Snakes down to 52 caps room start at 5 players).

```ts
export interface CardToggleConfig {
  enabled: boolean;
  count: number; // Defaults to card_inventory.xlsx value when toggled ON
}

export interface DeckSettings {
  // 4 suits x 1..13 = 52 numbered cards are always fixed and excluded from toggles
  dragon: CardToggleConfig; // default: { enabled: true, count: 4 }
  snake: CardToggleConfig;  // default: { enabled: true, count: 4 }
  specials: Record<SpecialCardId, CardToggleConfig>; // all 18 default: { enabled: false, count: INVENTORY_DEFAULT }
}
```

### 2.2 Legality Check (`getPlayableCardIds(hand, trick, activeEffects)`)

- **Base rule (v1.0 + Handbook):**
  - Determine `ledSuit`: color of the **first numbered Lizard** in `trick` (Dragons and Snakes do **not** establish a led suit).
  - If `ledSuit === null`: **every** card in `hand` is playable.
  - If `ledSuit !== null`: check if `hand` contains at least one `lizard` with `suit === ledSuit`.
    - If **no**: **every** card in `hand` is playable.
    - If **yes**: playable set = `{ lizards matching ledSuit } ∪ { dragons } ∪ { snakes } ∪ { special cards }` per Handbook (*"Special cards such as snakes and dragons can be played at any time, even if you have the suit color."* — `GAME-010`, `GAME-011`).
2. **Wave 1–2 addition (`Squirrel`, `CARD-SP-15`):**
   - If active Squirrel effect applies to current trick AND hand contains qualifying special cards → *PENDING live verify (`OBS-014`, `OBS-038`):* does Squirrel override suit-following and do Dragons/Snakes count as "special"?

### 2.3 Trick Winner Resolution (`resolveTrick(entries, trumpColor, activeEffects)`)

For MVP v1.0 (base deck only — `GAME-012`):
1. Filter candidates sequentially:
   - Any `dragon`? → **First** `dragon` in play order wins.
   - Else if `trumpColor !== null`, any `lizard` with `suit === trumpColor`? → **Highest `rank`** among trump lizards wins.
   - Else any `lizard` with `suit === ledSuit`? → **Highest `rank`** among led-suit lizards wins.
   - Else (all entries are `snake`) → **First** `snake` in play order wins.

## 3. Proposed & Owner-Locked Resolution Pipeline for Special Cards

To prevent tangled `if/else` spaghetti across **18** special cards, run a deterministic multi-stage pipeline. Stage 0 Salamander override, Komodo Dragon counting, and Lizard Wizard exclusion below reflect **owner-locked target specs (2026-12-26)**; remaining pairwise edge cases still require live verification (`OBS-038`):

```mermaid
flowchart LR
    S0["Stage 0: Active Salamander\n(Skip if destroyed; else void pile)"] --> S1["Stage 1: On-Play & Replacement\n(Iguana, Chameleon, Lizard Wizard,\nT-Rex, Armadillo, Blizzard, Squirrel,\nEgg/Golden Egg/Copycat/Retriever/Unicorn/Raccoon)"]
    S1 --> S2["Stage 2: End-of-Trick Reveal\n(Reveal Anaconda Hidden Cards;\nremove Anaconda tail from pile)"]
    S2 --> S3["Stage 3: Destruction Filter\n(Hedgehog & Crocodile mark destroyed)"]
    S3 --> S4["Stage 4: Winner Selection\n(Komodo > Dragon > T-Rex > Trump > Led > Snake)"]
    S4 --> S5["Stage 5: Komodo Pile Count\n(Non-numbered OR destroyed; no double-count)"]
```

### 3.1 Owner-Locked Trick-Resolution Rules (2026-12-26)

1. **Salamander — Stage 0 Override:**
   - Evaluated **before** Komodo Dragon, Dragon, T-Rex, Trump, and Lead suit.
   - If any **non-destroyed** Salamander is on `pile`, void immediately: `winnerId = null`, `tricksAwarded = 0`, no bonus effects fire.
   - If Salamander **was destroyed** (e.g., played after an active Hedgehog or ambushed by Crocodile), Stage 0 skips it and the trick resolves normally.
2. **Komodo Dragon — Counting Logic (No Double-Counting):**
   - Counts **itself + every other non-numbered / special-origin card + every destroyed card** on `pile`.
   - **Owner-confirmed origin rule (2026-12-26):** Cards entering the pile via **Raccoon**, **Copycat**, **Egg**, **Golden Egg**, **Golden Retriever**, or **Unicorn** carry `countsAsSpecialForKomodo: true` — so even if they resolve to a numbered Lizard (1–13), they still count as a special (non-numbered) card for Komodo Dragon:
   ```ts
   const tricksAwarded = pile.filter(
     (entry) =>
       entry.card.kind !== 'number' ||
       entry.countsAsSpecialForKomodo ||
       entry.destroyed
   ).length;
   ```
   - Example 1: `[Komodo, Red 9, Blue 4, Green 2]` (none destroyed, none special-origin) → **`1` trick**.
   - Example 2: `[Komodo, Dragon, Red 9 (destroyed by Crocodile), Blue 4]` → **`3` tricks**.
   - Example 3: `[Komodo, Copycat->Red 9 (countsAsSpecialForKomodo), Blue 4]` → **`2` tricks**.
   - **Anaconda tail invariant (owner-confirmed):** Anaconda's tail marker must **not** remain in `pile` after reveal, otherwise `entry.card.kind !== 'number'` would incorrectly count it.
   - **Note:** Confirm live on `playlisko.com` whether this matches production behavior before promoting `OBS-038` to `VERIFIED`.
3. **Lizard Wizard + Komodo Dragon:**
   - Lizard Wizard does **not** transform Komodo Dragon into a Snake.

> [!CAUTION]
> **Remaining pairwise interactions outside the 3 owner-locked rules above are NOT yet verified against `playlisko.com`!** Every open case below must be tested live before release.

## 4. Open Special-Card Edge Matrix (`OBS-038` — Must Verify Live)

| Card Pair / Case | Question to Confirm on `playlisko.com` | Blocking Release |
|---|---|---|
| **Hedgehog + Dragon / T-Rex / Komodo / Salamander** | Does Hedgehog destroy Dragons/Komodo/Salamander played after it, or only Lizards > 5? | v1.1 |
| **Salamander + Raccoon** | If Raccoon steals Salamander, does pile stay nullified or swap ownership? | v1.2 |
| **Salamander + Komodo Dragon** | Confirmed Salamander ignores Komodo (`OBS-014`); **owner-locked Stage 0:** `winnerId = null`, `tricksAwarded = 0`, no bonus piles. | v1.2 |
| **Anaconda + Hedgehog** | Hedgehog destroys revealed cards from Anaconda (`OBS-014`). Confirm order if Hedgehog itself is *inside* Anaconda! | v1.2 |
| **Anaconda + Raccoon** | Can Raccoon target a card hidden under Anaconda? | v1.2 |
| **Lizard Wizard + Dragon/Snake** | When Lizard Wizard turns Dragons → Snakes and another Lizard Wizard flips again, do they invert back? Does Dragon trump selection reverse? (**Owner-locked:** Lizard Wizard does **not** transform Komodo Dragon.) | v1.1 |
| **Crocodile + Iguana/Egg/Chameleon** | If an ambushed card is played, is its **special ability** also canceled ("becomes worthless")? | v1.2 |
| **Komodo Dragon self-count & destroyed cards** | **Owner-locked target rule:** counts itself + other non-numbered cards + special-origin entries (`Raccoon`, `Copycat`, `Egg`, `Golden Egg`, `Golden Retriever`, `Unicorn`) + destroyed cards, excluding Anaconda tail (owner-confirmed). Still verify against live `playlisko.com` (`OBS-038`). | v1.2 |
| **Blizzard mid-trick parity** | How hands redistribute when players hold unequal card counts mid-trick (`CARD-SP-18`). | v1.2 |
| **Armadillo + Extra Tricks** | When every player draws 2 cards mid-round, do players simply play 2 extra tricks against their original bid, or adjust bids? | v1.2 |
| **Egg / Golden Egg / T-Rex + Empty Deck** | Exact fallback when deck has fewer cards than needed. | v1.1 |
| **Copycat / Golden Retriever < 3 Cards** | Shows only available 1–2 cards? What if Trick 1 (0 prior cards for Golden Retriever)? | v1.2 |

## 5. Dependencies

- [CARD_CATALOG.md](../02-reverse-engineering/CARD_CATALOG.md)
- [GAME_RULEBOOK.md](../02-reverse-engineering/GAME_RULEBOOK.md)
- [GAME_ENGINE_ARCHITECTURE.md](../05-technical-architecture/GAME_ENGINE_ARCHITECTURE.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial base card validation/resolution spec and 11-row special-card verification matrix. |
| 0.2.0 | 2026-12-26 | Product | Added owner-locked `DeckSettings` schema (52 fixed + Dragon/Snake default ON + 18 specials default OFF = 60/102) and `totalDeckSize >= playerCount * 10` guard; updated pipeline to 18 cards with Stage 0 Salamander override, non-double-counting Komodo formula (plus Anaconda tail invariant), Lizard Wizard → Komodo exclusion, and Blizzard edge row. |
| 0.3.0 | 2026-12-26 | Product | Added `countsAsSpecialForKomodo` flag so `Raccoon`/`Copycat`/`Egg`/`Golden Egg`/`Golden Retriever`/`Unicorn` entries always count as special for Komodo even when resolving to numbered cards; recorded Anaconda tail removal confirmation; updated suit-follow note with verbatim Handbook rule that special cards can be played anytime. |
| 0.4.0 | 2026-12-26 | Product | Removed remaining changelog date reference per `DEC-015`. |
