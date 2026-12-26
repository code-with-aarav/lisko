---
title: "Turn Management"
document_id: "LSK-DOC-048"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Turn Management

## 1. Document Purpose

Specifies seat ordering, starter rotation, turn advancement across bidding and trick play, special-card mid-turn pauses, and turn-timer / AFK behavior.

## 2. Seat Ordering & Turn Direction

- Seats are assigned integer indices `0 .. N-1` (`2 ≤ N ≤ 6`), ordered by join order (compact array once match starts — gaps closed).
- **Turn progression:** `nextSeat = (currentSeat + 1) % activeSeatCount` (clockwise visual layout around table).
- **Note on Original Parity (`OBS-039`, `UNVERIFIED`):** Exact original Round 1 starter choice (random vs host) and turn direction (CW vs CCW) are unverified. Proposed MVP defaults:
  - Round 1 starter: Randomly picked via seeded RNG (fair across rematches!).
  - Round `r` starter: `(roundStarterSeat_{r-1} + 1) % N` (rotates fairly each round so the last-bidder burden rotates!).

## 3. Bidding Turn Order

1. `roundStarterSeat` bids first.
2. Each player bids sequentially in seat order until all `N` players have submitted a bid.
3. **Last-bidder identification:** Seat `(roundStarterSeat + N - 1) % N`.
   - In `classic` mode when `roundNumber >= 2` (`OBS-010`): `forbiddenBid = roundTricks - sum(previousBids)`. If `0 <= forbiddenBid <= roundTricks`, reject it!
   - If `sum(previousBids) > roundTricks`, then `forbiddenBid < 0` so *no* legal bid is blocked (since players cannot bid negative numbers).

## 4. Trick Play Turn Order

1. **Trick 1 leader:** `roundStarterSeat`.
2. **Trick `k > 1` leader:** Winner of Trick `k - 1` (`OBS-013`).
   - *Pending special edge (`OBS-014`):* If Trick `k - 1` was nullified by **Salamander**, propose keeping the **same leader** as Trick `k - 1` (confirm live before v1.2!).
3. Players act sequentially until every active player has contributed 1 turn action to `currentTrick`.
4. **Pending Special Choice:** If a played card triggers `PENDING_SPECIAL_CHOICE` (e.g., Chameleon, Iguana, Lizard Wizard, Raccoon, Copycat, Golden Retriever, Unicorn, Crocodile), `currentTurnSeat` **freezes** until the required player resolves the prompt (normally the card player; verify if any future card prompts an opponent).

## 5. Turn Timer & AFK Behavior (`PROPOSED` — v1.3)

- **MVP v1.0 Default:** **No forced turn timer** — private friend groups play at conversational pace on voice chat! Host can pause or kick if someone disappears indefinitely.
- **Optional v1.3 Timer (`turnTimerSeconds`):** `30 / 45 / 60 / 90 s` per action.
  - Warning pulse at 10 s remaining.
  - On expiry (deterministic server fallback — never silently kicks!):
    - *Bidding:* Auto-submit lowest legal bid (e.g., `0`, or `1` if `0` is forbidden).
    - *Play:* Auto-play first legal card in hand (preferring non-special lowest card when possible).
    - *Special Prompt:* Auto-pick first valid option.
  - Marks seat with subtle `AFK` badge until next manual interaction.

## 6. Eliminated Players (Battle Royale — v1.2)

Eliminated seats remain visible as spectators inside the room with `eliminated = true` and are skipped automatically in `(seat + 1) % N` advancement.

## 7. Dependencies

- [GAME_STATE_SPECIFICATION.md](GAME_STATE_SPECIFICATION.md)
- [ROUND_LIFECYCLE.md](ROUND_LIFECYCLE.md)
- [RECONNECTION_HANDLING.md](RECONNECTION_HANDLING.md)

## 8. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial turn, bidding order, starter rotation, and optional timer spec. |
