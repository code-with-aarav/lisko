---
title: "Edge Cases"
document_id: "LSK-DOC-054"
version: "0.2.0"
status: "DRAFT"
owner: "QA"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Edge Cases

## 1. Document Purpose

Catalogs high-risk gameplay, multiplayer, security, and UI edge cases (`EC-001`–`EC-028`) with expected handling so bugs are designed out before code exists.

## 2. Gameplay Edge Cases

| ID | Scenario | Expected Handling | Verification Status |
|---|---|---|---|
| **EC-001** | All cards played in a trick are **Snakes** | **First Snake** played wins the trick (`GAME-012`). | `PARTIALLY VERIFIED` (`OBS-008`) |
| **EC-002** | Two **Dragons** played in the same trick | **First Dragon** played wins (`GAME-012`). | `PARTIALLY VERIFIED` (`OBS-008`) |
| **EC-003** | Dragon or Snake is led first in a trick | Sets **no led suit** (`ledSuit = null`). Next numbered Lizard played sets the led suit! | `PARTIALLY VERIFIED` (`OBS-007`) — double-check live |
| **EC-004** | Player holds led suit AND a Dragon/Snake | Player may legally play **either** matching suit **or** Dragon/Snake (`GAME-011`). | `PARTIALLY VERIFIED` |
| **EC-005** | Classic **Round 1** last bidder wants sum == 1 | **Allowed!** Classic guess restriction is disabled in Round 1 (`OBS-010`). | `PARTIALLY VERIFIED` |
| **EC-006** | Classic Round 4 with 4 players: first 3 bids already sum to `5` (> 4) | Forbidden value = `4 - 5 = -1` (impossible), so **all** bids `0..4` are allowed. | Deterministic math |
| **EC-007** | Player bids `0` and wins `0` tricks | Scores `+20 + 0 = +20` (`GAME-013`). | `PARTIALLY VERIFIED` |
| **EC-008** | Cumulative score drops below zero (e.g., `-40`) | Allowed; negative numbers render cleanly with minus sign (`GAME-014`). | `PARTIALLY VERIFIED` |
| **EC-009** | Equal final cumulative scores (2-way or 3-way tie) | Shared podium rank until original tiebreaker verified (`OBS-034`, `DEC-004`). | `PENDING` |
| **EC-010** | 6 players × Round 10 = 60 cards in default deck | **0 cards remain** in deck; **random trump** (`DEC-003`) requires no flip card, so Round 10 runs cleanly. Lobby blocks start if `totalDeckSize < playerCount * 10` (`DEC-012`). | `APPROVED` (`DEC-003`, `DEC-012`) |
| **EC-011** | All players eliminated on same round in Battle Royale | Unverified (`OBS-015`). Confirm tie/extra-round rule before v1.2. | `PENDING` |
| **EC-012** | **Salamander** nullifies Trick *k* | Owner-locked Stage 0: if not destroyed, `winnerId = null`, `tricksAwarded = 0`, no bonus effects fire; confirm next-trick leader live (`OBS-014`). | `APPROVED` (next lead `PENDING`) |
| **EC-013** | **Iguana** tries to decrease bid `0` to `-1` or increase `N` to `N+1` | Verify clamp vs allow negative/impossible bid live before v1.1. | `PENDING` |
| **EC-014** | **Raccoon** played first onto an empty pile | Verify whether Raccoon fizzles, acts as Snake/neutral, or is disabled as lead. | `PENDING` |
| **EC-015** | **Golden Retriever** played on Trick 1 (no previous piles) | Verify fizzle/fallback live before v1.2. | `PENDING` |
| **EC-016** | **Copycat** played when hand has only 1–2 cards (or only Copycat) | Verify live before v1.2. | `PENDING` |
| **EC-017** | **Armadillo** played with < `2 × players` cards remaining in deck | Draw available cards safely without crashing; verify exact draw order (`OBS-033`). | `PENDING` |
| **EC-018** | **T-Rex** reshuffles hand when deck is empty | Returns own hand to deck then draws same count (verify order/empty case live). | `PENDING` |

## 3. Multiplayer & Room Edge Cases

| ID | Scenario | Expected Handling |
|---|---|---|
| **EC-019** | Double-click / angry rapid tapping on Play Card | Client locks hand in-flight + server idempotency cache (`commandId`) executes once (`FR-020`). |
| **EC-020** | Player 2 submits `PLAY_CARD` while Player 1 is active | Rejected with `NOT_YOUR_TURN`, no state change. |
| **EC-021** | Player tampers with WebSocket payload to play a card ID in opponent's hand | Rejected with `CARD_NOT_IN_HAND`, logged as suspicious, no leak of owner. |
| **EC-022** | 2 players simultaneously try to take the **6th (last)** seat | Room lock grants 1st writer seat 6; 2nd receives `ROOM_FULL`. |
| **EC-023** | Host clicks *Start* simultaneously as a guest disconnects (leaving 1 connected) | Guard re-checks connected count inside lock; rejects with `NOT_ENOUGH_PLAYERS` (or requires confirm if 1 reconnecting). |
| **EC-024** | Player opens invite link in 2 tabs simultaneously | Second tab supersedes first cleanly (`SESSION_REPLACED`); no double seat. |
| **EC-025** | Display name contains emojis, Unicode RTL text, or `<script>alert(1)</script>` | Normalized length check (grapheme-safe target), `dir="auto"`, Vue text interpolation escapes HTML automatically. |
| **EC-026** | Host leaves permanently mid-match with 3 remaining friends | Auto-transfers Host after grace period (`FR-027`); match continues unharmed. |
| **EC-027** | Last remaining player leaves active match | Room stays paused/preserved up to `IN_GAME` idle TTL (24 h) then archives as `ABANDONED`. |
| **EC-028** | Client clock is skewed by +2 hours relative to server | Zero impact on game logic or turn deadlines; UI shows remaining seconds computed from server offset (`serverNow`). |

## 4. Dependencies

- [CARD_RULES_SPECIFICATION.md](CARD_RULES_SPECIFICATION.md)
- [MULTIPLAYER_SPECIFICATION.md](MULTIPLAYER_SPECIFICATION.md)
- [TEST_CASES.md](../07-quality-assurance/TEST_CASES.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | QA | Initial 28 gameplay and multiplayer edge cases. |
| 0.2.0 | 2026-12-26 | QA | Updated `EC-010` for random trump + lobby deck guard (`DEC-003`, `DEC-012`) and `EC-012` for locked Stage 0 Salamander override. |
