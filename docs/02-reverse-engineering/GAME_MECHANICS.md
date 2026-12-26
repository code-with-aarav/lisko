---
title: "Game Mechanics"
document_id: "LSK-DOC-027"
version: "0.2.0"
status: "DRAFT"
owner: "Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Game Mechanics

> **Authoritative Source:** Single source of truth for **systemic gameplay mechanics** (loops, hidden information, tension, risk/reward, and special-card archetypes). Exact rule wording lives in [GAME_RULEBOOK.md](GAME_RULEBOOK.md).

## 1. Document Purpose

Deconstructs Lisko as a game system so designers and engineers understand *why* its mechanics work together and how future improvements must preserve its feel.

## 2. Core Game Loops

```mermaid
flowchart LR
    subgraph Macro["Macro Loop (10 Rounds, ~25-45 min estimate)"]
        M1["Escalating Hand Size\n(1 → 10 cards)"] --> M2["Cumulative Risk-Reward\n(Negative scores possible)"]
        M2 --> M3["Top-3 Podium"]
    end
    subgraph Round["Round Loop"]
        R1["Hand Assessment"] --> R2["Public Bidding\n(Restricted Last Bidder)"]
        R2 --> R3["Sequential Trick Play"]
        R3 --> R4["Accuracy Scoring"]
    end
    subgraph Trick["Trick Micro-Loop"]
        T1["Lead / Constraint"] --> T2["Play or Disrupt"]
        T2 --> T3["Reveal & Resolve"]
        T3 --> T4["Lead Transfers to Winner"]
    end
    Macro --> Round --> Trick
```

## 3. Core Mechanics Breakdown

| Mechanic | How It Works (`PARTIALLY VERIFIED`) | Player Emotion / Tension | Design Consideration |
|---|---|---|---|
| **Exact-Bid Precision** | Both under-winning *and* over-winning lose points (`OBS-004`, `OBS-011`). | Every card is double-edged: winning an unwanted trick hurts as much as losing one. | Clearly display `won / bid` counter next to every player seat! |
| **Escalating Hand Depth** | Round 1 is fast low-stakes chaos (1 card); Round 10 is high-stakes planning (10 cards) (`OBS-005`). | Natural pacing arc from quick opener to dramatic finale. | UI hand layout must scale cleanly from 1 card to 10+ cards (Armadillo draws). |
| **Screw-the-Dealer Tension** | Classic forbids last guesser from balancing total bids to available tricks (`OBS-010`), except Round 1. | Guarantees conflict every round; someone *will* fail. | Show forbidden number visibly disabled with explanation tooltip so players never think it's a bug. |
| **Suit-Following vs Escape Valves** | Numbered Lizards enforce suit discipline; Dragons & Snakes break out anytime (`OBS-007`). | Strategic bluffing and dump-play opportunities. | Visual valid-card indicator prevents illegal click frustration. |
| **Special-Card Chaos Archetypes** | **18** optional cards split into: *Disruptors* (Hedgehog, Salamander), *Thieves/Ambush* (Raccoon, Crocodile), *State Modifiers* (Iguana, Chameleon, Lizard Wizard, Squirrel), *Hidden Info* (Anaconda, Crocodile), *RNG/Discovery* (Egg, Golden Egg, Unicorn), *Recursion/Copy* (Copycat, Golden Retriever), *Power/Tempo/Shuffle* (T-Rex, Komodo Dragon, Armadillo, Blizzard). | High replayability, hilarious table-talk moments, sabotage. | Always allow individual ON/OFF toggles + custom counts (`DEC-012`) so casual and chaos nights both shine. |

## 4. Information Visibility Model

| Data Element | Owner | Other Players | Spectators (v2) |
|---|---|---|---|
| Own Hand | Visible | Hidden | Hidden |
| Opponent Hand Count | Visible | Visible | Visible |
| Active Trump Color | Visible | Visible | Visible |
| Current Round Bids & Tricks Won | Visible (confirm whether bids are simultaneous/hidden until all locked — `UNVERIFIED`) | Visible | Visible |
| Played Cards in Open Trick | Visible | Visible | Visible |
| Cards Hidden by Anaconda | Hidden until trick end (`OBS-014`) | Hidden until trick end | Hidden |
| Crocodile Ambushed Card | Unverified (secret mark by attacker — verify who sees mark!) | Hidden | Hidden |
| Remaining Deck Order | Hidden (Server only) | Hidden | Hidden |

> [!WARNING]
> Whether bids are revealed one-by-one during turn-order bidding (required for last-guesser restriction!) is strongly implied by `OBS-010`, whereas exact simultaneity in Round 1 / Beginner mode is `UNVERIFIED` and must be confirmed live.

## 5. Pacing & Variance Drivers

- **Low variance:** Classic/Beginner with 0 special cards — rewards card counting & bid calibration.
- **Medium variance:** Wave 1 specials — tactical trump flips, guess shifts, Dragon↔Snake inversions.
- **High variance:** Wave 2 specials (Unicorn, Egg, Raccoon, Komodo, Anaconda, Armadillo, Salamander) — swingy comeback potential.

## 6. Dependencies

- [GAME_RULEBOOK.md](GAME_RULEBOOK.md)
- [CARD_CATALOG.md](CARD_CATALOG.md)
- [GAME_ENGINE_ARCHITECTURE.md](../05-technical-architecture/GAME_ENGINE_ARCHITECTURE.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial systemic gameplay mechanics analysis. |
| 0.2.0 | 2026-12-26 | Research | Updated special-card count from 17 to 18 (added Blizzard) and aligned card toggle reference with `DEC-012`. |
