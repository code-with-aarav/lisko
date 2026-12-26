---
title: "Game State Specification"
document_id: "LSK-DOC-046"
version: "0.2.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-26"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Game State Specification

> **Authoritative Source:** Single source of truth for **canonical room and game-state machine transitions** (`PROPOSED` implementation model preserving verified original flow).

## 1. Document Purpose

Defines the formal finite state machine (FSM), canonical state shape, allowed transitions, and guard invariants for both the **Room** lifecycle and the inner **Match/Round** engine.

## 2. State Transition Diagram (`PROPOSED` Architecture)

```mermaid
stateDiagram-v2
    [*] --> WAITING_FOR_PLAYERS: Room Created
    WAITING_FOR_PLAYERS --> LOBBY_READY: players >= 2
    LOBBY_READY --> WAITING_FOR_PLAYERS: players < 2
    LOBBY_READY --> GAME_INITIALIZATION: HOST starts match
    GAME_INITIALIZATION --> ROUND_INIT: Deck shuffled & Match created
    ROUND_INIT --> TRUMP_SELECTION: Cards dealt
    TRUMP_SELECTION --> BIDDING_PHASE: Trump set (or auto random)
    BIDDING_PHASE --> TRICK_START: All players bid
    TRICK_START --> TURN_PLAY: Leader assigned
    TURN_PLAY --> PENDING_SPECIAL_CHOICE: Special needs input (v1.1+)
    PENDING_SPECIAL_CHOICE --> TURN_PLAY: Choice submitted
    TURN_PLAY --> TURN_PLAY: Next player in trick
    TURN_PLAY --> TRICK_RESOLUTION: All active players acted
    TRICK_RESOLUTION --> TRICK_START: Hands non-empty
    TRICK_RESOLUTION --> ROUND_COMPLETION: Hands empty (all tricks done)
    ROUND_COMPLETION --> NEXT_ROUND: round < maxRounds & >1 survivor
    NEXT_ROUND --> ROUND_INIT: Advance round & starter
    ROUND_COMPLETION --> MATCH_COMPLETION: Final round / BR winner
    MATCH_COMPLETION --> LOBBY_READY: HOST rematch
    MATCH_COMPLETION --> [*]
    WAITING_FOR_PLAYERS --> CLOSED: Expired / Host closed
    LOBBY_READY --> CLOSED: Expired / Host closed
    TURN_PLAY --> PAUSED: Host pause (overlay flag)
    PAUSED --> TURN_PLAY: Host resume
```

## 3. Formal Transition Table

| From State | Event / Command | Guard Condition | To State | Emitted Domain Events |
|---|---|---|---|---|
| `WAITING_FOR_PLAYERS` | `PLAYER_JOIN` | `players < 6` & `!locked` | `LOBBY_READY` if `players >= 2` else stay | `PlayerJoined` |
| `LOBBY_READY` | `PLAYER_LEAVE` / `KICK` | `players < 2` | `WAITING_FOR_PLAYERS` | `PlayerLeft` |
| `LOBBY_READY` | `START_MATCH` | Actor == Host, `2 ≤ players ≤ 6` | `GAME_INITIALIZATION` → `BIDDING_PHASE` (auto if random trump) | `MatchStarted`, `RoundDealt`, `TrumpSet` |
| `TRUMP_SELECTION` | *(auto random)* | Picks random trump color each round (`DEC-003`); no player prompt | `BIDDING_PHASE` | `TrumpSet` |
| `BIDDING_PHASE` | `SUBMIT_BID` | Turn matches actor; integer `0..roundTricks`; Classic rule pass | `BIDDING_PHASE` or `TRICK_START` if all bid | `BidSubmitted`, (`BiddingCompleted`) |
| `TRICK_START` | *(internal)* | Automatically executes | `TURN_PLAY` | `TrickStarted` |
| `TURN_PLAY` | `PLAY_CARD` | Turn matches actor; card in hand; legal suit (`GAME-009`–`011`) | `PENDING_SPECIAL_CHOICE` / `TURN_PLAY` / `TRICK_RESOLUTION` | `CardPlayed` |
| `PENDING_SPECIAL_CHOICE` | `RESOLVE_CHOICE` | Actor == pending chooser; option valid | `TURN_PLAY` or `TRICK_RESOLUTION` | `SpecialChoiceResolved` |
| `TRICK_RESOLUTION` | *(internal)* | After winner computed & pile cleared | `TRICK_START` or `ROUND_COMPLETION` | `TrickResolved`, (`PileNullified` if Salamander) |
| `ROUND_COMPLETION` | `ADVANCE_ROUND` (timer/host) | `round < maxRounds` | `ROUND_INIT` | `RoundScored`, `RoundStarted` |
| `ROUND_COMPLETION` | *(same check)* | `round === maxRounds` or BR 1 survivor | `MATCH_COMPLETION` | `RoundScored`, `MatchCompleted` |
| `MATCH_COMPLETION` | `REMATCH` | Actor == Host, `2 ≤ players ≤ 6` | `GAME_INITIALIZATION` or `LOBBY_READY` | `MatchReset` |
| *Any Active State* | `PAUSE_MATCH` / `RESUME_MATCH` | Actor == Host (`v1.3`) | Sets `isPaused` flag (preserving exact `phase`) | `MatchPaused` / `MatchResumed` |
| *Any State* | `ABORT_MATCH` | Actor == Host | `LOBBY_READY` (archives match as `ABORTED`) | `MatchAborted` |

## 4. Canonical Server State Shape (Conceptual TypeScript)

```ts
interface MatchState {
  schemaVersion: 1;
  matchId: string;
  roomId: string;
  stateVersion: number;            // Monotonic per-room counter
  phase: GamePhase;
  isPaused: boolean;
  config: GameConfig;
  rngState: string;                // Seeded PRNG internal cursor (SERVER ONLY)
  roundNumber: number;             // 1..maxRounds
  roundStarterSeat: number;
  currentTurnSeat: number;
  trumpColor: SuitColor | null;    // null = no trump
  ledSuit: SuitColor | null;
  deck: CardInstance[];            // SERVER ONLY — never projected!
  discardPile: CardInstance[];     // For Golden Retriever (v1.2)
  seats: SeatState[];              // Ordered seat 0..5
  currentTrick: TrickEntry[];      // Includes hiddenByAnaconda flags (SERVER ONLY)
  completedTricks: CompletedTrick[];
  roundHistory: RoundSummary[];
  activeEffects: ActiveRoundEffects; // e.g., dragonSnakeSwapped, squirrelForced
  pendingChoice: PendingChoice | null;
  lastCommandIds: Record<string, CommandAck>; // Bounded LRU for idempotency
}
```

## 5. Invalid Transitions

Any command arriving in a mismatched `phase` (e.g., `PLAY_CARD` during `BIDDING_PHASE`, or `SUBMIT_BID` during `ROUND_COMPLETION`) is rejected with `INVALID_PHASE` and **zero** state mutation.

## 6. Dependencies

- [TURN_MANAGEMENT.md](TURN_MANAGEMENT.md)
- [ROUND_LIFECYCLE.md](ROUND_LIFECYCLE.md)
- [GAME_ENGINE_ARCHITECTURE.md](../05-technical-architecture/GAME_ENGINE_ARCHITECTURE.md)
- [REALTIME_SYNCHRONIZATION.md](../05-technical-architecture/REALTIME_SYNCHRONIZATION.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial formal FSM and canonical server state shape. |
| 0.2.0 | 2026-12-26 | Engineering | Updated `TRUMP_SELECTION` to automatic random trump per `DEC-003` / `DEC-015`. |
