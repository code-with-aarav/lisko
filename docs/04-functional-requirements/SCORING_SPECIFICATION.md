---
title: "Scoring Specification"
document_id: "LSK-DOC-047"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Scoring Specification

> **Authoritative Source:** Single source of truth for **scoring formulas, worked examples, rounding, negative scores, and tiebreaker policy**.

## 1. Document Purpose

Provides unambiguous mathematical rules for computing round deltas, cumulative scores, extra-pile effects, and final rankings—marking unresolved original details explicitly.

## 2. Core Round Scoring Formula (`ORIGINAL` — `OBS-011`, `PARTIALLY VERIFIED`)

Let:
- $b$ = player's final round bid (guess) after any Iguana (`CARD-SP-03`) adjustments.
- $w$ = player's total tricks (piles) won in the round, including any Komodo Dragon (`CARD-SP-13`) bonus piles.

$$
\Delta_{\text{round}}(b, w) = \begin{cases}
20 + 10w & \text{if } w = b \\
-10 \cdot |b - w| & \text{if } w \ne b
\end{cases}
$$

Cumulative match score after round $r$:

$$
S_r = S_{r-1} + \Delta_{\text{round}}(b_r, w_r), \quad S_0 = 0
$$

- **Negative scores:** Fully allowed (`OBS-011`). No floor at zero.
- **Integer arithmetic only:** Zero floating-point math.

## 3. Worked Examples

| Predicted ($b$) | Won ($w$) | Outcome | Calculation | Round Delta |
|---|---|---|---|---|
| 0 | 0 | Exact | `20 + 10 × 0` | **+20** |
| 1 | 1 | Exact | `20 + 10 × 1` | **+30** |
| 3 | 3 | Exact | `20 + 10 × 3` | **+50** |
| 10 | 10 | Exact (max base) | `20 + 10 × 10` | **+120** |
| 4 | 1 | Missed by 3 | `−10 × \|4 − 1\|` | **−30** |
| 0 | 2 | Missed by 2 | `−10 × \|0 − 2\|` | **−20** |
| 2 | 3 | Missed by 1 | `−10 × \|2 − 3\|` | **−10** |

## 4. Pending / Unverified Scoring Modifiers

| Modifier | Status | Notes / Decision Gate |
|---|---|---|
| **Solo-Correct Bonus** | `UNVERIFIED` (`OBS-012`, `OBS-040`) | Disabled by default (`soloCorrectBonus = false`) in v1.0 until live inspection confirms whether Classic grants extra points (and exact amount) when exactly 1 player matches their bid. |
| **Komodo Dragon Extra Piles** | `PARTIALLY VERIFIED` (`OBS-014`) | Adds `+1` pile to `w` per qualifying non-numbered-Lizard card in the won pile (Anaconda tail excluded). Verify whether Komodo counts *itself*. |
| **Salamander Nullified Pile** | `PARTIALLY VERIFIED` (`OBS-014`) | Nobody gains a pile (`w` unchanged for all players). Therefore sum of all players' `w` may be `< roundNumber`! |
| **Battle Royale Mode** | `PARTIALLY VERIFIED` (`OBS-015`) | Uses **lives** instead of (or alongside) points: `lives = lives - 1` whenever `w != b`. Exact starting lives pending live audit. |

## 5. Match Ranking & Tiebreaker (`UNVERIFIED` — `OBS-034`, `DEC-004`)

- Primary ranking: Descending cumulative score $S_{\text{final}}$.
- **Tiebreaker (Proposed until live original verified):** Share tied rank in Podium (e.g., two players tied for 1st — standard friendly competition), optionally displaying exact-rounds-hit count as informational stat rather than silently breaking a tie! Final rule awaits `DEC-004`.

## 6. Testable Invariants

1. `scoreRound(b, b) === 20 + 10 * b` for all integer `b >= 0`.
2. `scoreRound(b, w) === -10 * Math.abs(b - w)` for all `b !== w`.
3. `scoreRound` is symmetric in misses (`scoreRound(1, 3) === scoreRound(3, 1) === -20`).
4. In Pure Base Deck (no Salamander/Komodo/Armadillo), `sum(w_i) === roundNumber` at `ROUND_COMPLETION`.

## 7. Dependencies

- [GAME_RULEBOOK.md](../02-reverse-engineering/GAME_RULEBOOK.md)
- [GAME_STATE_SPECIFICATION.md](GAME_STATE_SPECIFICATION.md)
- [TEST_CASES.md](../07-quality-assurance/TEST_CASES.md)

## 8. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial scoring specification with formulas, examples, and unverified modifiers. |
