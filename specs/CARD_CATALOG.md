# Card Catalog

Single source of truth: `packages/shared/src/cards.ts`, `card_inventory_updated_ranges.xlsx` (**60-card fixed base deck / 102-card max deck**), and owner-locked decision `DEC-012`.

## 1. Deck Structure & Lobby Toggle Rules

| Group | Cards | Count / Range | Default Lobby State | Host Control |
| --- | --- | --- | --- | --- |
| **Fixed Numbered Cards** | 4 suits (`red`, `blue`, `green`, `yellow`) × values `1–13` | **52 Fixed** | **ON (Locked)** | Cannot be disabled or edited |
| **Fixed Power Cards** | `Dragon` (`4`), `Snake` (`4`) | **8 Fixed** (`4–4` each) | **ON (Locked)** | Cannot be disabled or edited |
| **Optional Special Cards** | 18 distinct types (`1..maxCount` when enabled) | **0–42** | **OFF** | Individual ON/OFF toggle (defaults to `1` when selected, `0` when deselected) + stepper capped strictly at `[1..maxCount]` |
| **Totals** | Min Base / Max Full Deck | **60–102** | — | Always satisfies `6 × 10 = 60` for any 2–6 player match |

### Base Deck Cards

| Card | Kind | Fixed Count | Play Legality | Exact Behavior |
| --- | --- | --- | --- | --- |
| **Numbered Lizards (`1–13`)** | `number` | `52` (`13` × `4` suits) | Must follow led suit if holding led suit (unless `Squirrel` forces non-numbered). | First non-destroyed, non-hidden numbered card sets `ledSuit`. Highest trump beats highest led suit; off-suit cards cannot win. |
| **Dragon** | `dragon` | `4` (Fixed `4–4`, always ON) | Playable anytime (satisfies active `Squirrel`). | Beats T-Rex, trump, led suit, and snakes. **First Dragon wins.** Affected by `Lizard Wizard` swap (`dragons_to_snakes`). |
| **Snake** | `snake` | `4` (Fixed `4–4`, always ON) | Playable anytime (satisfies active `Squirrel`). | Lowest tier. Wins only if **all active cards are Snake-tier**, in which case the **first** wins. Affected by `Lizard Wizard` swap (`snakes_to_dragons`). |

## 2. All 18 Special Cards

Every special card is **playable anytime** even when holding the led suit (and satisfies an active `Squirrel` constraint). Count range for each special is strictly **`0` to `Max Count`** (column below; `card_inventory_updated_ranges.xlsx`). Cards marked *Interactive* trigger an `AWAITING_PROMPT` state (30s timeout with safe fallback).

| # | Special Card | Category | Default Count | Interactive? | Exact Behavior |
| --- | --- | --- | --- | --- | --- |
| 1 | **Salamander** | Animal | `1` | No | Stage 0 override. If **not destroyed**, voids the entire pile (`winnerId = null`, `tricksAwarded = 0`, ignores Komodo/Dragon/T-Rex). |
| 2 | **Armadillo** | Animal | `1` | No | Every player draws `min(2, floor(deck.length / players.length))` cards (balanced; draws `0` if fewer than `players.length` cards remain). |
| 3 | **Komodo Dragon** | Animal | `1` | No | Apex winner (beats Dragons & T-Rex; **never** transformed by Lizard Wizard). When it wins, awards **1 trick per card on the pile that is non-numbered, special-origin, or destroyed** (counts itself once, no double-count). |
| 4 | **Anaconda** | Animal | `1` | No | All cards played onto the pile **after** it stay hidden (`hidden: true`, `card: null` over socket) until trick resolution. Its tail never enters `pile` and is never counted by Komodo. |
| 5 | **Hedgehog** | Animal | `2` | No | Cards played onto the pile **after** it are destroyed **unless** they are numbered Lizards with value `<= 5`. Also runs after Anaconda reveal. |
| 6 | **Crocodile** | Animal | `2` | Yes (`crocodile`) | Secretly pick 1 of up to 3 cards from opponents' hands (`snaredCardIds`). When played, that card is ambushed (`destroyed = true`). |
| 7 | **Iguana** | Animal | `2` | Yes (`iguana`) | Adjust your current round bid by `+1` or `-1` (clamped `>= 0`; **no upper cap** so bids may exceed `roundNumber` for `Armadillo`/`Komodo` plays). |
| 8 | **Chameleon** | Animal | `2` | Yes (`chameleon`) | Change `trumpColor` for the remainder of the current round (`red | blue | green | yellow`). |
| 9 | **Egg** | Other | `8` | Auto-chain | Plays a random card from `deck` for you (`countsAsSpecialForKomodo = true`, capped at `MAX_CHAIN_DEPTH = 5`). No-op if deck is empty. |
| 10 | **Golden Egg** | Other | `4` | Auto-chain | Plays a random **special** card from `deck` for you (`countsAsSpecialForKomodo = true`). |
| 11 | **Lizard Wizard** | Character | `4` | Yes (`lizard_wizard`) | Flips `swapMode` for the current round: `dragons_to_snakes` OR `snakes_to_dragons`. Affects pile and all hands. **Does not transform Komodo Dragon.** |
| 12 | **Squirrel** | Animal | `1` | No | While active (non-destroyed, non-hidden) on the pile, following players must play a Dragon, Snake, or any special card (`kind !== 'number'`) if they hold one. |
| 13 | **Raccoon** | Animal | `4` | Yes (`raccoon`) | Steals and plays another player's card from the pile (`countsAsSpecialForKomodo = true`) and replaces theirs with a `Raccoon` marker (`isReplacementRaccoon = true`). |
| 14 | **T-Rex** | Animal | `2` | No | Beats trump, led suit, and snakes, but loses to **Komodo** and **Dragon**. Shuffles your remaining hand into `deck` and redraws the same count. |
| 15 | **Copycat** | Character | `1` | Yes (`copycat`) | Choose 1 of up to 3 cards in your hand and play a virtual copy (`isVirtual = true`, `countsAsSpecialForKomodo = true`). |
| 16 | **Golden Retriever** | Animal | `2` | Yes (`golden_retriever`) | Rescue 1 of up to 3 cards from `discardThisRound` (previous tricks this round) and play a virtual copy (`isVirtual = true`, `countsAsSpecialForKomodo = true`). |
| 17 | **Unicorn** | Animal | `3` | Yes (`unicorn`) | Choose 1 of 3 random special cards (even ones not enabled in the room) and play a virtual copy (`isVirtual = true`, `countsAsSpecialForKomodo = true`). |
| 18 | **Blizzard** | Other | `1` | No | Collects all remaining player hands, shuffles them together, and deals back each player's exact prior hand size. |

## 3. Card State Flags for Komodo Dragon

- `countsAsSpecialForKomodo: true` is set on resolved entries produced by **Egg, Golden Egg, Raccoon, Copycat, Golden Retriever, and Unicorn**, even if the underlying card turns out to be a numbered Lizard (`DEC-012` / owner directive).
- `isVirtual: true` marks copied cards (`Copycat`, `Golden Retriever`, `Unicorn`) and pile replacements so the Helper card-tracking table never double-counts them against physical deck copies.
- Physical cards consumed/replaced by `Egg`, `Golden Egg`, `Raccoon` (both the Raccoon and stolen victim card), `Copycat`, `Golden Retriever`, and `Unicorn` are tracked in `pendingDiscardThisRound` (visible in `playedThisRound` for the Helper table and flushed into `discardThisRound` at trick end for `Golden Retriever` without affecting `Komodo Dragon` pile counting).
