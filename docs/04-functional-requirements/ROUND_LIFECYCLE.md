---
title: "Round Lifecycle"
document_id: "LSK-DOC-050"
version: "0.2.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Round Lifecycle

## 1. Document Purpose

Walks step-by-step through the lifecycle of a single round (from setup & dealing to scoring & advancement) so engine code, UI phases, animations, and tests align cleanly.

## 2. Round Sequence Diagram

```mermaid
sequenceDiagram
    participant E as Game Engine
    participant DB as PostgreSQL
    participant C as Connected Clients (2-6)

    E->>E: 1. Build & shuffle fresh deck (60 + enabled specials)
    E->>E: 2. Deal `roundNumber` cards to each active seat
    E->>E: 3. Pick random trump color (`DEC-003`)
    E->>DB: Persist snapshot (`BIDDING_PHASE`)
    E->>C: Emit personalized projections (hands private!)
    loop Sequential Bidding (Seat starter..last)
        C->>E: `game:submit_bid` (commandId, bid)
        E->>E: Validate range & Classic last-bid restriction
        E->>C: Broadcast `BidSubmitted` (bid visible)
    end
    loop Tricks 1..N (while any active hand has cards)
        loop Each Active Seat
            C->>E: `game:play_card` (commandId, cardInstanceId)
            E->>E: Validate turn, ownership, following suit
            E->>C: Broadcast `CardPlayed` + updated playable hints
        end
        E->>E: Resolve trick, award win (or nullify), set next leader
        E->>DB: Persist trick snapshot
        E->>C: Broadcast `TrickResolved` (client pauses ~900 ms visually)
    end
    E->>E: Score round (`SCORING_SPECIFICATION.md`), record history
    E->>DB: Persist round summary (and match result if final round)
    E->>C: Broadcast `RoundScored` -> `ROUND_COMPLETION`
```

## 3. Step-by-Step Phase Details

| Step | Engine Actions | Client UI Behavior | Recovery Checkpoint |
|---|---|---|---|
| **1. Deck Reset** | Fresh deck constructed every round (no leftover discard bleed across rounds). Seeded RNG advances deterministically. | Brief shuffle/clear animation. | — |
| **2. Deal** | Deal `cardsToDeal = roundNumber` cards round-robin to each active seat. Assert `activePlayers × cardsToDeal ≤ deck.length` (or execute approved deck-cap rule — `OBS-033`). | Deal fan stagger (`ANIMATION_ANALYSIS.md`). | Saved at Step 4. |
| **3. Trump Set** | Uniform random pick of 1 of 4 suit colors each round (`DEC-003`, `OBS-009`). No deck card consumed. | Update Trump Pill with brief highlight. | Persisted on round start. |
| **4. Bidding** | All players bid sequentially; Classic blocks last bidder sum == `roundTricks` on `roundNumber ≥ 2`. | Inline BidPicker on active player; badges update live. | Persisted per bid (fast JSON update). |
| **5. Trick Play** | Play 1 card per active seat; resolve immediately on last card; brief client-only display hold (`~900 ms`) before next-trick play visually clears pile (note: server accepts next leader play cleanly or enforces subtle 600 ms pacing guard to prevent accidental instant clicks — evaluate in alpha). | Winner glow + pile sweep + updated `won/bid`. | Persisted after every trick & card. |
| **6. Round Completion** | Compute deltas, update cumulative totals (and BR lives if Battle Royale), push to `roundHistory`. | Show `ROUND_COMPLETE` summary table (5 s optional auto-advance or Host *Next Round*). | Persisted before ACK. |
| **7. Transition** | If `roundNumber < maxRounds` (and Battle Royale has > 1 survivor), increment `roundNumber`, rotate `roundStarterSeat`, loop to Step 1. Else enter `MATCH_COMPLETION`. | Cross-fade into next round or Top-3 Podium. | Persisted. |

## 4. Deck-Capacity Guard (`DEC-012` / `OBS-033`)

Lobby enforces **`totalDeckSize >= playerCount * 10`** before starting a match (`DEC-012`). With random trump (no deck card consumed), a 6-player Round 10 uses all 60 cards cleanly. If **Armadillo** or extra draws occur when fewer than `2 × playerCount` cards remain in the draw pile, draw safely with parity (`Math.min(2, Math.floor(deck.length / playerCount))`) and never crash on an empty deck.

## 5. Dependencies

- [GAME_STATE_SPECIFICATION.md](GAME_STATE_SPECIFICATION.md)
- [TURN_MANAGEMENT.md](TURN_MANAGEMENT.md)
- [SCORING_SPECIFICATION.md](SCORING_SPECIFICATION.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial round lifecycle sequence and deck-capacity guard. |
| 0.2.0 | 2026-12-26 | Engineering | Locked random trump (`DEC-003`), removed flipped-card mode and changelog references (`DEC-015`), and updated deck-capacity guard to `totalDeckSize >= playerCount * 10` (`DEC-012`). |
