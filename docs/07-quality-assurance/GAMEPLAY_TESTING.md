---
title: "Gameplay Testing"
document_id: "LSK-DOC-082"
version: "0.1.0"
status: "DRAFT"
owner: "QA"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Gameplay Testing

## 1. Document Purpose

Defines specialized verification procedures for **game-rule parity**, deterministic RNG testing, fuzz simulations, and human playtesting against verified `GAME_RULEBOOK.md` rules.

## 2. Deterministic Engine Test Strategy

Because `packages/game-engine` accepts an injected `Rng`, tests reproduce exact tricky hands:
- Construct explicit `MatchState` fixtures (e.g., player holds `[Blue 3, Red 13, Dragon]`, trick led `[Blue 7]`).
- Assert both **accepted** moves (exact resulting state + emitted events) and **rejected** moves (exact `GameErrorCode` + zero mutation of input state via deep-freeze check!).
- Verify `projectForSeat(state, i)` never exposes any other player's `instanceId` or `deck`.

## 3. Property-Based / Fuzz Checklist

Run 1,000+ randomized legal games across `playerCount ∈ {2, 3, 4, 5, 6}` and `mode ∈ {'classic', 'beginner'}` verifying after **every** transition:
1. Card conservation: `sum(hands) + currentTrick + completedTricks + deck === deckTotal`.
2. Zero duplicate `instanceId` anywhere.
3. `stateVersion` increments strictly by `1`.
4. Score sum matches manual recomputation from `roundHistory`.
5. `sum(tricksWon)` equals `roundNumber` (base deck, no Salamander/Komodo).

## 4. Reference Parity Checklist (Complete After Live Audit)

Once `TASK-000A` and `TASK-000B` verify `playlisko.com`:
- [ ] Compare trump selection behavior side-by-side (`OBS-009`).
- [ ] Compare Round 1 & Round 2 bidding restrictions (`OBS-010`).
- [ ] Compare scoring for exact `0/0`, `3/3`, missed, and solo-correct rounds (`OBS-011`, `OBS-040`).
- [ ] Compare Snake-only trick, Dragon+Dragon trick, Dragon-led trick (`OBS-007`, `OBS-008`).
- [ ] (v1.1–v1.2) Compare every special-card pair from `OBS-038`.

## 5. Human Feel Playtest Questions

After Private Beta matches, ask friends:
1. Did turn order, valid cards, and `won / bid` counters feel immediately obvious?
2. Did trick pile sweep pauses feel too fast, just right, or too slow?
3. Was playing a 10-card hand comfortable on a phone screen?
4. Did any rule differ unexpectedly from what you remember on `playlisko.com`?

## 6. Dependencies

- [GAME_RULEBOOK.md](../02-reverse-engineering/GAME_RULEBOOK.md)
- [CARD_RULES_SPECIFICATION.md](../04-functional-requirements/CARD_RULES_SPECIFICATION.md)
- [TEST_CASES.md](TEST_CASES.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | QA | Initial gameplay, fuzzing, and parity test guide. |
