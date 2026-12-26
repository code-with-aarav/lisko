---
title: "Multiplayer Specification"
document_id: "LSK-DOC-052"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Multiplayer Specification

## 1. Document Purpose

Defines the end-to-end multiplayer behavior guarantees: server authority, concurrency control, duplicate action prevention, state privacy, clock independence, and fair play invariants.

## 2. Core Multiplayer Invariants

1. **Single Authoritative Room Actor:** Every active room executes commands strictly sequentially via an in-memory per-room async queue (`withRoomLock(roomId, fn)`). Two players clicking simultaneously can never interleave mutations or corrupt arrays.
2. **Server-Owned Randomness:** Shuffling, random trump picks, Egg hatches, and Round 1 starter picks run exclusively on the server using CSPRNG (or seeded PRNG inside automated tests).
3. **Zero Information Leaks:** Every player receives their own tailored `PlayerStateProjection` containing:
   - Full `ownHand` + `playableCardIds`.
   - Opponents' `handCount` only — **never** card objects.
   - Public `currentTrick` with hidden Anaconda entries stripped to `{ masked: true }` until trick end.
   - Crocodile ambush secrets visible only as defined once `OBS-014` live verification completes.
4. **Monotonic Versioning:** Every committed transition increments `stateVersion += 1`. Clients discard stale messages (`incoming.stateVersion <= local.stateVersion`) and request a snapshot on gaps (`incoming.stateVersion > local.stateVersion + 1`).
5. **Idempotent Commands:** Clients attach a UUID `commandId` to every mutating event. Server retains an LRU map of recent `commandId → ack` per room; replays return the exact prior ACK without executing twice.
6. **No Client-Trusted Clocks:** Optional turn timers (v1.3) are enforced strictly by server deadlines (`turnDeadlineAt` ISO UTC timestamp), sent to clients purely for display countdown.

## 3. Multi-Tab & Duplicate Session Policy

- If the **same player** opens the room URL in a second browser tab with the same `sessionToken`:
  - The newer socket cleanly supersedes the old socket (`SESSION_REPLACED` emitted to old tab with *"Opened in another tab"* banner, without marking the player disconnected!).
  - Prevents split-brain competing clicks across two tabs on the same seat.

## 4. Ordering & Delivery Expectations

- Socket.IO over WebSocket provides ordered delivery per single TCP connection.
- Because network drops break ordering across reconnects, **full snapshot resync on reconnect** is mandatory (never rely on blindly replaying missed client deltas).
- Every mutating event uses Socket.IO ACK callbacks with a client timeout (e.g., 5 s) so hung UI locks never trap players.

## 5. Graceful Multi-Player Scenarios

- **Player joins while another leaves in lobby:** Serialized by room lock; seat count never exceeds 6 or drops into invalid state.
- **Host starts while Player 3 disconnects during click:** If connected count drops below 2 before lock acquires, start rejects with `NOT_ENOUGH_PLAYERS`.
- **Two simultaneous `PLAY_CARD` clicks from same player (double-click / packet retry):** First mutates & caches `commandId`; retry hits cache or rejects `NOT_YOUR_TURN`.

## 6. Dependencies

- [WEBSOCKET_EVENTS.md](../05-technical-architecture/WEBSOCKET_EVENTS.md)
- [REALTIME_SYNCHRONIZATION.md](../05-technical-architecture/REALTIME_SYNCHRONIZATION.md)
- [RECONNECTION_HANDLING.md](RECONNECTION_HANDLING.md)
- [MULTIPLAYER_TESTING.md](../07-quality-assurance/MULTIPLAYER_TESTING.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial multiplayer authority, concurrency, and multi-tab specification. |
