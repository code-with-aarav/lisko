# Resolution & Edge Cases

Authoritative deterministic resolution specification matching `packages/game-engine/src/resolver.ts`, `engine.ts`, and `projector.ts`.

## 1. Trick Resolution Priority Order (`resolveTrick`)

Every completed trick passes through these stages in strict order — overlapping specials cannot conflict:

1. **Anaconda Reveal + Hedgehog Pass + Deferred Special Effects (`advanceAfterPlay` / `applyHedgehogPass`):**
   - Cards played while an active `Anaconda` is on the pile stay hidden (`hidden: true`, `card: null` over socket); `eventLog` emits only a generic hidden-card entry, and Crocodile snares, Hedgehog destruction, and special-card effects are **deferred until trick reveal**.
   - At trick reveal (once all alive players have played):
     1. Hidden entries are revealed in play order (and any pending `Crocodile` snare marks the entry `destroyed = true` before Hedgehog runs).
     2. `Hedgehog` destruction runs **sequentially across the entire pile** after reveal so cards hidden inside an Anaconda's belly **are** destroyed if they fail safety (`numbered` with `value <= 5`).
     3. Surviving (`!destroyed`) revealed special cards run their deferred effects in play order (`deferredRevealQueue`), pausing in `AWAITING_PROMPT` for interactive cards and resuming the queue afterward.
     4. Once the queue finishes, `resolveTrick` runs and enters the `1.5s` `TRICK_RESOLUTION` hold.
   - Safe cards: numbered Lizards with values `1, 2, 3, 4, 5`. Everything else (numbered `6–13`, `Dragon`, `Snake`, and all `special` cards) played after an active `Hedgehog` is marked `destroyed = true`.
   - *Owner-locked (2026-12-26):* a 2nd `Hedgehog` played after an active `Hedgehog` is **destroyed** (`only numbered Lizards <= 5 are safe`).
2. **Stage 0 — Salamander Override:**
   - Scan `rawPile` for any `Salamander` with `destroyed === false`.
   - If found: return `{ winnerId: null, winningCardId: null, tricksAwarded: 0, voided: true }`. Overrides Komodo Dragon, Dragon, T-Rex, trump, and led suit.
   - If the Salamander **was destroyed** (by `Hedgehog` or `Crocodile`), Stage 0 skips it and resolution proceeds normally.
3. **Stage 1 — Filter Destroyed Cards:**
   - Exclude all entries with `destroyed === true`.
   - If **zero** active cards remain, return `{ winnerId: null, winningCardId: null, tricksAwarded: 0, voided: true }`.
4. **Stage 2 — Effective Tier Classification (`Lizard Wizard` Swap):**
   - `komodo_dragon` → **`komodo`** (**never** transformed by `Lizard Wizard`)
   - `dragon` → **`snake`** if `swapMode === 'dragons_to_snakes'`, else **`dragon`**
   - `snake` → **`dragon`** if `swapMode === 'snakes_to_dragons'`, else **`snake`**
   - `t_rex` → **`t_rex`**
   - `number` matching `trumpColor` → **`trump`**
   - `number` matching `ledSuit` → **`lead`**
   - Other `number` → **`off_suit`**
   - All other `special` cards → **`snake`** tier
5. **Stage 3 — Winner Hierarchy (Highest Wins, Earliest Breaks Ties Within Fixed Tiers):**
   1. First **`komodo`**
   2. First **`dragon`** *(includes `Snake` when `swapMode === 'snakes_to_dragons'`)*
   3. First **`t_rex`**
   4. Highest **`trump`** value *(strictly `>`, so earliest identical value wins)*
   5. Highest **`lead`** value *(first non-destroyed numbered card sets `ledSuit`)*
   6. First **`snake`**-tier card *(includes `Dragon` when `swapMode === 'dragons_to_snakes'` and non-winning specials)*
   7. Fallback safety: `active[0]` *(all remaining cards `off_suit`)*
6. **Stage 4 — Trick Count Calculation:**
   - Normal winner: `tricksAwarded = 1`.
   - **Komodo Dragon winner:**
     ```ts
     const komodoCount = rawPile.filter(
       (e) => e.card.kind !== 'number' || e.countsAsSpecialForKomodo || e.destroyed
     ).length;
     ```
     - Counts **Komodo itself** + every other non-numbered card + every special-origin card (`Egg`, `Golden Egg`, `Raccoon`, `Copycat`, `Golden Retriever`, `Unicorn`) + every **destroyed** card — **zero double-counting**.
     - `Anaconda` tail is never pushed into `rawPile`, so it is never counted.

In an `Upside Down` round (`DEC-020`), "highest" trump and first-color numbers become "lowest". Ties still go to the first card.

## 2. Specific Key Interactions

| Interaction | Resolved Behavior |
| --- | --- |
| **Salamander (active) + Komodo / Dragon / T-Rex** | Pile voided (`winnerId = null`, `tricksAwarded = 0`). |
| **Salamander (destroyed by Hedgehog/Crocodile)** | Stage 0 skips Salamander; trick resolves normally. |
| **Komodo Dragon + Lizard Wizard** | Lizard Wizard does **not** demote Komodo Dragon into a Snake. |
| **Komodo Dragon + destroyed numbered Lizard** | Destroyed numbered Lizard **is** counted in `komodoCount`. |
| **Komodo + Egg/Raccoon/Copycat → numbered Lizard** | Counted via `countsAsSpecialForKomodo = true`. |
| **Snake vs. Dragon** | Normally `Dragon > T-Rex > Trump > Lead > Snake`. Under `dragons_to_snakes`, Dragons share Snake tier; under `snakes_to_dragons`, Snakes share Dragon tier (earliest played wins). |
| **Anaconda + Lizard Wizard** | Cards hidden inside Anaconda stay concealed (`card: null`) on client sockets until `TRICK_RESOLUTION`. |
| **Anaconda + Hedgehog** | `applyHedgehogPass` runs after reveal, so Hedgehog destroys non-safe cards played inside Anaconda's belly. |
| **Raccoon stealing a card** | Target slot becomes a virtual `Raccoon` replacement (`isReplacementRaccoon = true`); thief's slot holds the stolen card with `countsAsSpecialForKomodo = true`. Physical `Raccoon` and stolen card are saved to `pendingDiscardThisRound` (flushed into `discardThisRound` at trick end). Cannot steal an active `Anaconda` mid-trick. |
| **Chained auto/interactive specials** | Hard cap `MAX_CHAIN_DEPTH = 5` prevents infinite Egg/Copycat/Unicorn loops and logs a `SPECIAL` chain-limit entry in `eventLog`. |
| **Destroyed-card attribution** | Pile entries carry `destroyedBy?: 'hedgehog' | 'crocodile'`, projected on revealed destroyed cards so Crocodile ambushes render `"Ambush"` rather than Hedgehog's `"Ouch!"` for all seats (without exposing the caster). |
| **`Highlander` via hatched/copied/stolen `1`** | Any trick won by a numbered `1` (`card.kind === 'number' && card.value === 1`) — including hatched (`Egg`/`Golden Egg`), copied (`Copycat`/`Golden Retriever`), or stolen (`Raccoon`) cards — triggers `Highlander`. |

## 3. Deck Exhaustion & Balanced Draw Guards

- **6-player × Round 10 deck exhaustion:**
  - Base deck is **fixed at `60` cards** (`52` numbered + `4` Dragons + `4` Snakes; `card_inventory_updated_ranges.xlsx`), and total deck ranges **`60–102`** cards.
  - Random trump (`DEC-003`) consumes `0` deck cards, so **every** 2–6 player match is guaranteed safe through Round 10 (`6 × 10 = 60`).
  - **`Until The Bitter End` (IMPLEMENTED):** Plays `floor(totalDeckSize / playerCount)` rounds (`6p / 60 = 10` rounds; `6p / 102 = 17` rounds).
- **Balanced Armadillo draw:**
  ```ts
  const drawCount = Math.min(2, Math.floor(state.deck.length / state.players.length));
  ```
  - Ensures **every** player receives the exact same number of cards (`0`, `1`, or `2`).
  - Example (6 players, 9 cards left): `floor(9 / 6) = 1` → everyone draws `1` card (`3` remain in deck).
  - Example (6 players, 5 cards left): `floor(5 / 6) = 0` → `0` drawn; event logged.
- **Egg / Golden Egg on empty deck:** Logs empty-deck event cleanly without throwing or deadlocking.
- **T-Rex with empty hand:** Returns early cleanly without error.

## 4. Empty-Target Interactive Card Fallbacks & Repeat Rules

Verified verbatim against `packages/game-engine/src/engine.ts`:

| Card / Case | Implemented Fallback / Behavior |
| --- | --- |
| **`Raccoon`** led onto empty pile, or only hidden `Anaconda` / own / replacement-Raccoon cards exist | No prompt opened; logs `"Raccoon had no card on the pile to steal."` Raccoon stays on pile as Snake-tier. |
| **`Golden Retriever`** played when `discardThisRound` is empty (e.g., Trick 1) | No prompt opened; logs `"Golden Retriever found no cards from earlier tricks."` Stays as Snake-tier. |
| **`Copycat`** played as last card in hand (`player.hand.length === 0`) | No prompt opened; logs `"Copycat had no cards left in hand to copy."` Stays as Snake-tier. |
| **`Crocodile`** played when opponents hold zero unsnared cards | No prompt opened; logs `"Crocodile found no opponent cards to ambush."` Stays as Snake-tier. |
| **`Iguana`** upper-bid bound | Lower bound clamped at `0` (`-1` option hidden when `bid === 0`). **No upper bid cap** (`>= 0` only) — `+1` may raise `bid` above `roundNumber` (supports `Armadillo` extensions and `Komodo Dragon` multi-trick swings). *(Confirmed locked 2026-12-26.)* |
| **Repeated `Lizard Wizard`** in same round | Player chooses freely between `dragons_to_snakes` and `snakes_to_dragons` again; the new choice **overwrites** `state.swapMode` (does **not** revert to `null`). *(Confirmed locked 2026-12-26.)* |

## 5. Trick & Pile Edge Cases

- **All-special trick (no numbered Lizards):** `ledSuit` is `null`; resolves strictly by `Komodo > Dragon > T-Rex > First Snake-tier`.
- **Leading with a special card:** `ledSuit` stays `null` until the first non-destroyed, non-hidden numbered Lizard appears; players can play any card freely until then (unless `Squirrel` restricts them).
- **Empty pile (`rawPile.length === 0`):** Returns `{ winnerId: null, winningCardId: null, tricksAwarded: 0, voided: false }`.
- **All cards destroyed (e.g., Crocodile ambushes every card or Hedgehog destroys everything):** `active.length === 0` → pile voided (`winnerId = null`, `tricksAwarded = 0`, `voided: true`).
- **Voided pile lead order:** Original trick leader retains lead (`pile[0].playerId`) *(owner-locked 2026-12-26)*.
