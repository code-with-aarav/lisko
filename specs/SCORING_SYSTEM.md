# Scoring System

Authoritative scoring specification matching `packages/game-engine/src/rules.ts` and owner-verified live evidence (`DEC-009` / `OBS-040`).

## 1. Exact-Bid & Missed-Bid Formulas (`computeRoundDelta`)

Evaluated at the end of every round once all players' hands are empty:

```ts
const diff = Math.abs(bid - tricksWon);
const delta = diff === 0 ? 20 + 10 * tricksWon : -10 * diff;
```

- **Exact bid (`tricksWon === bid`):** **`+20 + (10 × tricksWon)`**
  - **Zero bid (`0 / 0`):** Always **`+20`** points in every round (`20 + 10 × 0`). Zero-bid does **not** scale up by round number in present-day Lisko.
- **Missed bid (`tricksWon !== bid`):** **`−10 × |bid − tricksWon|`**
  - Over-winning and under-winning penalize symmetrically.
  - Cumulative negative scores are allowed.

## 2. Special-Card Capture / Effect Scoring

- **Standard tricks:** Every normal trick won increments `tricksWon` by **`+1`**.
- **Komodo Dragon:** When Komodo wins, it awards **`tricksAwarded = komodoCount`** (1 trick per card on `rawPile` that is non-numbered, special-origin, or destroyed — zero double-counting). These count toward `tricksWon` for exact-bid evaluation!
- **Dragons / Snakes / T-Rex:** No flat bonus points outside standard trick count (`+1` trick won).
- **Salamander void:** Awards `0` tricks to all players.
- **Iguana:** Shifts your current `bid` by `+1` or `-1` (clamped `>= 0`) before round end, which directly changes your exact/miss delta.

## 3. Room Challenges (`DEC-009` / `OBS-040`)

Verified from live PlayLisko screenshot (2026-12-26) and **IMPLEMENTED** in `@lisko/game-engine`. Controlled by **`Points for challenges`** toggle (when disabled, challenges are still recorded as completed with `0` points). Each challenge can be completed **once per player, per game**:

| Challenge | Bonus Points | Condition |
| --- | --- | --- |
| **Highlander** | `+20` | Win a trick with a `1` (can be trump). |
| **Saboteur** | `+30` | Be the only player to guess right in a single round (3+ players only). |
| **Kidnapper** | `+20` | Using a Raccoon, steal a card that hatched from an Egg or Golden Egg and win the trick. |
| **Balls of Steel** | `+50` | Guess `5` or more tricks and be correct in a single round. |
| **Relentless** | `+50` | Guess correctly `5` rounds in a row. |

## 4. Optional Risk Multiplier (**IMPLEMENTED**)

- **`Risk it!`:** Up to `riskItLimit` times per game (host setting, `1`–`10`, default `1`, `FR-047`; declared during `CALLING`; disabled in `Battle Royale`), multiplies that round's **base** exact delta by **`2×`** or **base** miss penalty by **`4×`**. Never multiplies Room Challenge bonuses.
- **`Secret risking`:** Hides other players' `riskingThisRound` flag, and that a risk was used this round (`riskUsed`, `risksUsed`), until `ROUND_SCORING` / `GAME_OVER`.

`Double Trouble` (`DEC-020`) then multiplies the round result by 2. See [GAME_RULES.md](GAME_RULES.md).

## 5. End-of-Game Superlatives (`computeSuperlatives`, `FR-051`)

Display only; they never change scores. Ties share an award, and an award nobody earned is left out: **Sharpest Eye** (most exact guesses), **Agent of Chaos** (most special cards played), **Risk Taker** (most risks), **Unluckiest** (most guesses missed by one).

## 6. Tie-Breaker Hierarchy (`computeStandings` — `DEC-004` Locked)

1. **Primary:** Highest cumulative `score` wins.
2. **Equal scores:** **Share the same `rank`** (`rank[i] = score[i] === score[i-1] ? rank[i-1] : i + 1`).
3. **Display ordering within a tie:** Higher `exactBids` count first, then alphabetical `name`.

## 7. Worked Scoring Examples (Unit-Test Reference Cases)

### Example A — Standard Exact, Zero-Bid, and Miss (Round 4)
- **Player 1:** Bids `3`, wins `3` → `diff = 0` → `20 + 10 × 3 =` **`+50`**
- **Player 2:** Bids `0`, wins `0` → `diff = 0` → `20 + 10 × 0 =` **`+20`**
- **Player 3:** Bids `4`, wins `1` → `diff = 3` → `-10 × 3 =` **`−30`**
- **Player 4:** Bids `1`, wins `3` → `diff = 2` → `-10 × 2 =` **`−20`**

### Example B — Komodo Dragon Multi-Trick Swing (Round 4)
Pile: `[Komodo Dragon, Red 9 (destroyed by Crocodile), Dragon, Blue 4]`
- Active winner: **Komodo Dragon**.
- `komodoCount`: Komodo (`kind !== 'number'`) + Red 9 (`destroyed`) + Dragon (`kind !== 'number'`) = **`3` tricks** (Blue 4 is numbered and not destroyed → ignored).
- If Komodo player had bid `3` and already had `0` tricks → `tricksWon` jumps to `3` → exact bid `20 + 10 × 3 =` **`+50`**.
- If Komodo player had bid `1` → `tricksWon` jumps to `3` → overshoot `diff = 2` → **`−20`**.

### Example C — Room Challenges Stack
- Round 6 (4 players): Maya bids `5`, wins `5`, and is the only correct player; this is her 5th exact bid in a row.
  - Base round score: `20 + 10 × 5 = +70`
  - `Balls of Steel`: `+50`
  - `Saboteur` (3+ players): `+30`
  - `Relentless` (5 in a row): `+50`
  - Total round gain: **`+200`** (each challenge consumed permanently for Maya for the rest of the match).
