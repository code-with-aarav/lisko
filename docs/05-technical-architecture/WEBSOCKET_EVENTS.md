---
title: "WebSocket Events Specification"
document_id: "LSK-DOC-062"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# WebSocket Events Specification

## 1. Document Purpose

Defines the typed Socket.IO event contract (handshake, client→server commands, server→client broadcasts, ACK envelope, and versioning) used for all real-time lobby and gameplay interactions.

## 2. Handshake & Envelope Conventions

- **Namespace:** `/game` (or default namespace with strict origin check).
- **Auth:** `HttpOnly` cookie `lisko_session` sent automatically on same-origin WSS upgrade (validates room binding & `!revoked` before accepting connection).
- **ACK Shape (all mutating client→server commands):**

```ts
type CommandAck<T = { stateVersion: number }> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ErrorCode; message: string; stateVersion?: number } };
```

- **Idempotency:** Every mutating command includes `commandId: string` (UUID v4).

## 3. Client → Server Events

| Event Name | Phase / Auth | Payload | ACK / Broadcast Effect |
|---|---|---|---|
| `sync:request` | Any seated | `{ lastKnownVersion?: number }` | Emits full `room:snapshot` to requester. |
| `lobby:update_config` | Host, `LOBBY` | `{ commandId, config }` | Validates config, broadcasts `room:snapshot` (or delta). |
| `lobby:set_locked` | Host | `{ commandId, isLocked }` | Locks/unlocks new joins. |
| `lobby:rotate_invite` | Host | `{ commandId }` | Invalidates old invite token; returns new `inviteUrl` to Host only! |
| `lobby:kick_player` | Host | `{ commandId, targetSessionId }` | Revokes target session, disconnects with `KICKED`. |
| `lobby:transfer_host` | Host | `{ commandId, targetSessionId }` | Transfers Host crown. |
| `lobby:start_match` | Host, `2..6` seated | `{ commandId }` | Initializes match, persists, sends per-seat `room:snapshot`. |
| `game:choose_trump` | Active chooser (`TRUMP_SELECTION`, `DEC-003`) | `{ commandId, suit: SuitColor \| null }` | Sets trump, advances to `BIDDING_PHASE`. |
| `game:submit_bid` | Active seat (`BIDDING_PHASE`) | `{ commandId, bid: number }` | Validates range + Classic restriction; updates seats/phase. |
| `game:play_card` | Active seat (`TURN_PLAY`) | `{ commandId, cardInstanceId: string }` | Validates legality; resolves trick/round if last play. |
| `game:resolve_choice` | Pending chooser (`PENDING_SPECIAL_CHOICE`, v1.1+) | `{ commandId, choice }` | Polymorphic validated choice payload per special card. |
| `game:advance_round` | Host (`ROUND_COMPLETION`) | `{ commandId }` | Early advance past round summary timer. |
| `game:pause` / `game:resume` | Host (v1.3) | `{ commandId }` | Toggles `isPaused`. |
| `game:abort_match` | Host | `{ commandId }` | Ends match as `ABORTED`, returns seats to `LOBBY`. |
| `game:rematch` | Host (`MATCH_COMPLETION`) | `{ commandId, mode: 'same' \| 'lobby' }` | Resets cleanly for new match or returns to lobby. |
| `social:react` *(v1.1)* | Seated (rate-limited) | `{ cardInstanceId, emojiId }` | Broadcasts ephemeral `social:reaction`. |
| `chat:send` *(v1.3)* | Seated (chat enabled, rate-limited) | `{ commandId, text }` (1–240 chars) | Sanitizes & broadcasts `chat:message`. |

## 4. Server → Client Events

| Event Name | Recipient | Payload Summary |
|---|---|---|
| `room:snapshot` | Individual seat | Complete **sanitized** `RoomProjection` + `MatchProjection` + `stateVersion` + `serverNow`. |
| `game:state_update` | Individual seat | `{ stateVersion, match: MatchProjection, events: SanitizedDomainEvent[] }` (tailored per seat — ZERO leaks!). |
| `room:player_connection` | Room broadcast | `{ sessionId, status: 'connected' \| 'reconnecting' \| 'disconnected', lastSeenAt }`. |
| `room:host_changed` | Room broadcast | `{ newHostSessionId, reason: 'manual' \| 'left' \| 'timeout' }`. |
| `session:replaced` | Superseded old tab | `{ reason: 'OPENED_IN_ANOTHER_TAB' }` (stops reconnect loop!). |
| `session:revoked` | Kicked / expired tab | `{ reason: 'KICKED' \| 'ROOM_EXPIRED' }` (stops reconnect loop!). |
| `social:reaction` *(v1.1)* | Room broadcast | `{ fromSessionId, cardInstanceId, emojiId, at }`. |
| `chat:message` *(v1.3)* | Room broadcast | `{ id, fromSessionId, displayName, text, sentAt }`. |
| `server:notice` | Room / global | `{ level: 'info' \| 'warn', message }` (e.g., maintenance restart notice). |

## 5. Payload Privacy Checklist

Before emitting `room:snapshot` or `game:state_update`, `projector.ts` guarantees:
- Opponents' `hand` array omitted (only `handCount: number` included).
- `deck`, `rngState`, `lastCommandIds`, `inviteTokenHash`, `passcodeHash`, and `tokenHash` **never** leave the server.
- `playableCardIds` and `allowedBids` computed solely for the **receiving** seat.

## 6. Dependencies

- [MULTIPLAYER_SPECIFICATION.md](../04-functional-requirements/MULTIPLAYER_SPECIFICATION.md)
- [REALTIME_SYNCHRONIZATION.md](REALTIME_SYNCHRONIZATION.md)
- [ERROR_HANDLING.md](ERROR_HANDLING.md)
- [RATE_LIMITING.md](RATE_LIMITING.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial Socket.IO event contract and privacy guarantees. |
