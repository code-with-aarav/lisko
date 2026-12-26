---
title: "Backend Architecture"
document_id: "LSK-DOC-058"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Backend Architecture

## 1. Document Purpose

Defines the layered architecture, concurrency model, room lifecycle coordinator, persistence flow, and graceful shutdown strategy for `apps/server` (Node.js LTS + TypeScript + Express + Socket.IO — `PROPOSED`).

## 2. Layered Structure (Planned)

```text
apps/server/src/
├── main.ts                  # Load validated env, boot DB, hydrate active rooms, listen, graceful shutdown
├── config/env.ts            # Zod-validated environment variables
├── http/
│   ├── app.ts               # Express app, Helmet, CORS, JSON limit, request ID, static SPA mount
│   ├── routes/              # health.routes.ts, rooms.routes.ts, auth.routes.ts (v1.3), stats.routes.ts (v1.3)
│   └── middleware/          # errorHandler, rateLimiter, requireGate, requireSession
├── ws/
│   ├── socketServer.ts      # Socket.IO instance, heartbeat config, origin check, auth handshake
│   └── handlers/            # lobby.handler.ts, game.handler.ts, sync.handler.ts, chat.handler.ts (v1.3)
├── rooms/
│   ├── roomManager.ts       # Active room registry Map<roomId, RoomRuntime>
│   ├── roomLock.ts          # Per-room FIFO async mutex (prevents race conditions!)
│   ├── roomCoordinator.ts   # Orchestrates command -> game-engine -> persist -> project -> broadcast
│   ├── projector.ts         # Builds sanitized PlayerStateProjection per seat (ZERO leaks!)
│   └── timers.ts            # Host grace timer, idle cleanup sweeps, optional turn timers (v1.3)
├── db/
│   ├── client.ts            # pg Pool + Drizzle instance
│   ├── schema.ts            # Table definitions matching DATABASE_SCHEMA.md
│   └── repositories/        # room.repo.ts, match.repo.ts, session.repo.ts, stats.repo.ts
└── observability/
    └── logger.ts            # Pino structured JSON logger with redaction list
```

## 3. Per-Room Actor / Serialization Model

Every active room has an independent `RoomRuntime` holding:
- Current `RoomState` + `MatchState` (authoritative in-memory working copy).
- FIFO promise chain mutex (`withRoomLock(roomId, async () => { ... })`) ensuring **one command runs at a time per room**, while rooms execute independently without blocking each other.
- Active `Map<seatId, socketId>` connection map.
- Timers map (`hostTransferTimer`, `roundAdvanceTimer`, `turnTimer`).
- Bounded LRU `commandId → CommandAck` map (last 100 commands).

## 4. Transactional Persist-Before-ACK Discipline

- **Critical transitions** (`MatchStarted`, `TrickResolved`, `RoundScored`, `MatchCompleted`, `MatchAborted`, `PlayerKicked`, `HostTransferred`): write snapshot to PostgreSQL **inside** the room lock before emitting success ACK / broadcast.
- **High-frequency intermediate actions** (`CardPlayed`, `BidSubmitted`): write compact `state_json` snapshot row (tiny JSON < 15 KB for 6 players — takes ~1–3 ms in local/regional Postgres!). Keeps `RPO = 0` for committed plays without needing a complex write-ahead log (`PP-08`).

## 5. Graceful Shutdown & Crash Recovery

1. On `SIGTERM` / `SIGINT`: stop accepting new HTTP/WS connections → drain active room locks (wait up to 5 s) → flush pending snapshots → close Socket.IO + pg pool → exit `0`.
2. On startup: query `rooms WHERE status IN ('OPEN_LOBBY','LOCKED_LOBBY','IN_GAME','POST_GAME') AND expires_at > NOW()`, load latest snapshot per active match, mark all seats `DISCONNECTED` with fresh reconnect window, start periodic cleanup job (every 15 min) expiring stale rooms and sessions.

## 6. Dependencies

- [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md)
- [GAME_ENGINE_ARCHITECTURE.md](GAME_ENGINE_ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)
- [ERROR_HANDLING.md](ERROR_HANDLING.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial backend layered architecture and per-room actor model. |
