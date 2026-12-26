---
title: "Realtime Synchronization"
document_id: "LSK-DOC-063"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Realtime Synchronization

## 1. Document Purpose

Explains how server and client stay mathematically consistent across normal play, out-of-order deliveries, missed packets, reconnects, and rapid consecutive trick transitions.

## 2. Synchronization Model: Versioned Full Sanitized Projections

For a 2–6 player card game, a complete sanitized `MatchProjection` JSON is tiny (~2–8 KB). Therefore, **instead of fragile JSON-patch diffs**, we emit full per-seat sanitized projections paired with `events[]` for animations (`PP-08` simplicity + zero drift bugs!):

- **Zero patch-drift bugs:** A client can never end up with a phantom card or desynced score from a missed patch!
- **Monotonic `stateVersion`:** Starts at `1` on match start and increments by `1` on every committed room/match mutation.
- **Client reconciliation rule:**
  - `msg.stateVersion <= local.stateVersion` → ignore duplicate/stale frame.
  - `msg.stateVersion === local.stateVersion + 1` → apply projection + enqueue `msg.events` animations.
  - `msg.stateVersion > local.stateVersion + 1` → emit `sync:request`, snap immediately when `room:snapshot` returns.

## 3. Server Time Synchronization

Every `room:snapshot` includes `serverNow` (UTC epoch ms). The client computes:
```ts
const clockOffsetMs = serverNow - Date.now();
const remainingMs = Math.max(0, turnDeadlineMs - (Date.now() + clockOffsetMs));
```
Thus client devices with skewed system clocks display accurate countdown timers (v1.3) and round-summary timers.

## 4. Pacing Trick Resolution Without Desync

When the last card of a trick is played:
1. Server immediately transitions canonical state: updates `trickWins`, clears `currentTrick` into `completedTricks`, sets `nextLeader`.
2. **Optional pacing window (`lastTrickResolvedAt`):** Wait ~`1000 ms` server-side before accepting the next trick's first card (or accept seamlessly while client keeps showing `lastCompletedTrick` overlay for `900 ms` unless the player explicitly taps a card). Recommended v1.0 approach: **client animates `lastCompletedTrick` for 900 ms while immediately rendering next player's turn prompt after pause; server stores `lastCompletedTrick` inside snapshot so even reconnecting players see who just won!**

## 5. Heartbeat & Dead-Socket Hygiene

- Socket.IO settings (tunable): `pingInterval: 10000` (10 s), `pingTimeout: 10000` (10 s), `maxHttpBufferSize: 64 * 1024` (64 KB — prevents giant payload abuse).
- On TCP half-open drop, worst-case detection ≈ 20 s; client `offline` / `visibilitychange` triggers even faster recovery.

## 6. Dependencies

- [WEBSOCKET_EVENTS.md](WEBSOCKET_EVENTS.md)
- [RECONNECTION_HANDLING.md](../04-functional-requirements/RECONNECTION_HANDLING.md)
- [GAME_ENGINE_ARCHITECTURE.md](GAME_ENGINE_ARCHITECTURE.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial versioned projection sync model and clock-offset design. |
