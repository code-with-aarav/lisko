---
title: "Room Management"
document_id: "LSK-DOC-051"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Room Management

## 1. Document Purpose

Defines private room creation, codes, invite tokens, passcodes, seat management, host privileges, lock/kick/transfer rules, and idle room cleanup.

## 2. Room Identifiers & Private Access

| Identifier | Format | Purpose | Exposure |
|---|---|---|---|
| `roomId` | UUID v4 | Internal primary key in PostgreSQL & logs | Server / DB / Internal events |
| `roomCode` | 6 uppercase letters `A–Z` generated via Node `crypto.randomInt(0, 26)` (~308.9M combos); unique among active rooms, case-insensitive (`DEC-017`, `DEC-018`) | Sole private room join code (no passcode or invite token) | Displayed in lobby with Copy Code button & accepted in single auto-uppercasing join input |
| `inviteToken` | *(Removed — `DEC-018`)* | — | Not used for private personal-use rooms |
| `passcode` | *(Removed — `DEC-018`)* | — | Not used for private personal-use rooms |

## 3. Room Lifecycle States

```mermaid
stateDiagram-v2
    [*] --> OPEN_LOBBY: Created (1 player = Host)
    OPEN_LOBBY --> LOCKED_LOBBY: Host locks
    LOCKED_LOBBY --> OPEN_LOBBY: Host unlocks
    OPEN_LOBBY --> IN_GAME: Host starts (2-6 players)
    LOCKED_LOBBY --> IN_GAME: Host starts (2-6 players)
    IN_GAME --> POST_GAME: Match completes / aborted
    POST_GAME --> OPEN_LOBBY: Host returns to lobby / rematch
    OPEN_LOBBY --> EXPIRED: Idle TTL elapsed
    LOCKED_LOBBY --> EXPIRED: Idle TTL elapsed
    IN_GAME --> EXPIRED: All disconnected > TTL
    POST_GAME --> EXPIRED: Idle TTL elapsed
    EXPIRED --> [*]
```

## 4. Authorization Matrix (Host vs Guest)

| Action | Guest (Seated) | Host (Seated) | Non-Member |
|---|---|---|---|
| Join room (valid invite + passcode, not full/locked) | — | — | Allowed (`OPEN_LOBBY`) |
| Rejoin own seat with valid `sessionToken` | Allowed (even in `IN_GAME` / `LOCKED`) | Allowed | Denied |
| Update room mode / settings | Denied (`FORBIDDEN`) | Allowed (`LOBBY` only) | Denied |
| Lock / Unlock room | Denied | Allowed | Denied |
| Rotate invite link (invalidates old link) | Denied | Allowed | Denied |
| Kick another player | Denied | Allowed (`LOBBY` or paused/disconnected in `IN_GAME`) | Denied |
| Transfer Host role manually | Denied | Allowed | Denied |
| Start Match (`2 ≤ players ≤ 6`) | Denied | Allowed | Denied |
| Pause / Resume / Abort Match | Denied | Allowed | Denied |
| Trigger Rematch (`POST_GAME`) | Denied | Allowed | Denied |
| Leave Room voluntarily | Allowed | Allowed (auto-transfers Host) | — |

## 5. Kicked Player Handling

- Kicked player's `sessionToken` is revoked immediately, socket removed from room channel, and player sees polite *"You were removed from the room by the host"* notice.
- Optional lobby rejoin cooldown / host-unlock prevents spam re-entry via the same link unless Host rotates invite link.

## 6. Idle Room Cleanup & TTL (`PROPOSED`)

- `OPEN_LOBBY` / `LOCKED_LOBBY` with 0 active sockets: expire after **2 hours** (configurable env var).
- `IN_GAME` with all players disconnected: preserve **24 hours** (so a group pausing overnight or recovering from ISP outage doesn't lose Round 7!), then archive as `ABANDONED`.
- `POST_GAME` with 0 active sockets: expire room session after **1 hour** (completed match stats remain permanently in `matches` table!).

## 7. Dependencies

- [AUTHENTICATION_AUTHORIZATION.md](../05-technical-architecture/AUTHENTICATION_AUTHORIZATION.md)
- [DATABASE_SCHEMA.md](../05-technical-architecture/DATABASE_SCHEMA.md)
- [RECONNECTION_HANDLING.md](RECONNECTION_HANDLING.md)

## 8. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial private room management and authorization spec. |
| 0.2.0 | 2026-12-26 | Engineering | Updated `roomCode` format to 6 letters `A–Z` via `crypto.randomInt`, unique among active rooms, case-insensitive (`DEC-017`). |
| 0.3.0 | 2026-12-26 | Engineering | Removed `inviteToken` and `passcode` (`DEC-018`); rooms join solely via 6-letter code with name prompt on join only. |
