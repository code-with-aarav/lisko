---
title: "Game Engine Architecture"
document_id: "LSK-DOC-059"
version: "0.2.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Game Engine Architecture

> **Authoritative Source:** Single source of truth for **game-engine implementation design** (`packages/game-engine`). Independent of frontend, HTTP, WebSocket, and database frameworks.

## 1. Document Purpose

Architects the pure, deterministic, thoroughly testable Lisko game engine module so gameplay correctness (`PP-01`, `PP-03`, `PP-10`) is completely isolated from infrastructure.

## 2. Core Design Contract

The game engine exposes **pure functions only**:

```ts
// No Date.now(), no Math.random(), no I/O, no framework imports!
createInitialMatch(config: GameConfig, seats: SeatInput[], rng: Rng): EngineResult<MatchState>;
applyCommand(state: MatchState, cmd: GameCommand, rng: Rng): EngineResult<MatchState>;
getPlayableCardIds(state: MatchState, seatIndex: number): string[];
getAllowedBids(state: MatchState, seatIndex: number): number[];
projectForSeat(state: MatchState, viewerSeatIndex: number | null): PublicMatchProjection;

type EngineResult<T> =
  | { ok: true; state: T; events: DomainEvent[] }
  | { ok: false; error: GameErrorCode; details?: Record<string, unknown> };
```

- **Immutability:** `applyCommand` never mutates input `state`; produces a new state (plain JSON-serializable objects, using `structuredClone` or targeted copies).
- **Serializable RNG:** `Rng` interface (`nextInt(maxExclusive)`, `getState()`, `fromState(cursor)`) backed by CSPRNG in production and deterministic PRNG (e.g., Mulberry32/xorshift) in tests & replays.
- **Zero Side Effects:** Timers, network emits, and persistence live strictly in `apps/server`, never inside `packages/game-engine`.

## 3. Planned Internal Module Layout

```text
packages/game-engine/src/
├── index.ts                 # Public barrel API
├── types.ts                 # MatchState, CardInstance, GameCommand, DomainEvent, GameErrorCode
├── rng.ts                   # Seeded deterministic RNG interface & implementation
├── deck.ts                  # Base 60-card builder + special deck builder + Fisher-Yates shuffle
├── rules/
│   ├── modeRules.ts         # Classic, Beginner, Battle Royale, Candy Mountain, Go Big, Custom
│   ├── trump.ts             # Random trump selection per round (DEC-003)
│   ├── bidding.ts           # Allowed bids + Classic Round 2..10 last-bidder check
│   ├── legality.ts          # Following-suit + Dragon/Snake exemption + Squirrel constraint
│   ├── trickResolver.ts     # Base hierarchy + pluggable resolution stages (v1.1+)
│   └── scoring.ts           # Exact/missed formula, optional bonus toggle, ranking/ties
├── specials/                # v1.1–v1.2 ONLY — plugin registry (zero hacks in base files!)
│   ├── registry.ts          # Map<SpecialCardId, SpecialCardHandler>
│   ├── handlers/            # One cohesive tested file per verified special card
│   └── pipeline.ts          # Deterministic stage runner once OBS-038 verified
├── commands/                # Command validators & transition reducers
│   ├── submitBid.ts
│   ├── playCard.ts
│   ├── resolveChoice.ts
│   └── chooseTrump.ts
├── projector.ts             # Strictly filters state -> PlayerProjection (never leaks hidden info!)
└── engine.ts                # Top-level FSM dispatcher
```

## 4. Pluggable Special Card Handler Interface (v1.1+)

```ts
interface SpecialCardHandler {
  readonly id: SpecialCardId;
  readonly verificationStatus: 'VERIFIED' | 'PROVISIONAL';
  canPlay?(ctx: LegalityContext): boolean;
  onPlay?(ctx: PlayContext): EffectOutput;          // May request PendingChoice!
  onChoiceResolved?(ctx: ChoiceContext): EffectOutput;
  onTrickReveal?(ctx: RevealContext): EffectOutput; // e.g., Anaconda reveal -> Hedgehog destroy
  modifyWinner?(ctx: ResolveContext): WinnerOverride | null; // e.g., Salamander, Komodo
  calculateBonusPiles?(ctx: BonusContext): number;  // e.g., Komodo Dragon
}
```

Unverified special cards **cannot** be registered into production presets without explicit feature flag + rule sign-off.

## 5. Error-Free Invariant Checker (Dev/Test Mode)

In unit tests and non-prod builds, run `assertStateInvariants(state)` after every transition:
- No duplicate `instanceId` across hands + deck + trick + discard.
- All hands empty iff phase is `ROUND_COMPLETION` / `MATCH_COMPLETION`.
- `currentTurnSeat` points to a non-eliminated seat.
- `stateVersion` increased by exactly `1` on accepted command.
- `projectForSeat(state, A)` JSON string contains zero `instanceId` values belonging to Seat B's hand or `state.deck`.

## 6. Dependencies

- [GAME_RULEBOOK.md](../02-reverse-engineering/GAME_RULEBOOK.md)
- [GAME_STATE_SPECIFICATION.md](../04-functional-requirements/GAME_STATE_SPECIFICATION.md)
- [CARD_RULES_SPECIFICATION.md](../04-functional-requirements/CARD_RULES_SPECIFICATION.md)
- [SCORING_SPECIFICATION.md](../04-functional-requirements/SCORING_SPECIFICATION.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial framework-independent game engine architecture. |
| 0.2.0 | 2026-12-26 | Engineering | Updated `trump.ts` to random trump only per `DEC-003` / `DEC-015`. |
