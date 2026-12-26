---
title: "Error Handling"
document_id: "LSK-DOC-066"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Error Handling

## 1. Document Purpose

Defines canonical error codes, safe user-facing messages, server recovery behavior, and client retry/toast handling across REST, WebSocket, and game-engine layers.

## 2. Canonical Error Code Registry

| Code | HTTP Equiv | Retryable? | Meaning / Safe User Message | Client Action |
|---|---|---|---|---|
| `VALIDATION_ERROR` | 400 | No | Payload failed schema check. *"Please check your input."* | Highlight invalid field |
| `UNAUTHENTICATED` | 401 | No | Missing/invalid session or gate cookie. | Redirect to Join / Gate |
| `INVALID_PASSCODE` | 401 | Yes | Wrong gate/room passcode. *"Incorrect passcode."* | Clear input, show error |
| `FORBIDDEN` | 403 | No | Non-host attempted host action. *"Only the host can do that."* | Show toast |
| `INVALID_INVITE` | 403 | No | Bad or rotated invite token. *"Invite link is invalid or expired."* | Prompt for new link |
| `ROOM_LOCKED` | 403 | No | Host locked room. *"This room is locked."* | Show locked notice |
| `AUTH_REVOKED` | 403 | No | Player was kicked. *"You were removed from this room."* | Stop WS retry; go Home |
| `ROOM_NOT_FOUND` | 404 | No | Unknown code. *"Room not found."* | Return Home |
| `ROOM_EXPIRED` | 410 | No | Idle room expired. *"This room has closed."* | Stop WS retry; go Home |
| `ROOM_FULL` | 409 | No | 6 active players already seated. *"Room is full (6/6)."* | Show full notice |
| `MATCH_IN_PROGRESS` | 409 | No | New guest joining started match. *"Match already started."* | Show notice |
| `NOT_ENOUGH_PLAYERS` | 409 | Yes | Tried starting with < 2 players. *"Need at least 2 players."* | Stay in lobby |
| `INVALID_PHASE` | 409 | No | Action sent in wrong game phase. | Trigger `sync:request` |
| `NOT_YOUR_TURN` | 409 | No | Out-of-turn action. *"Wait for your turn."* | Unlock UI, resync |
| `BID_RESTRICTED` | 422 | Yes | Classic last-bidder forbidden sum. *"Total bids can't equal {N}."* | Keep BidPicker open |
| `MUST_FOLLOW_SUIT` | 422 | Yes | Illegal suit card played. *"Must follow {suit}."* | Snap card back + hint |
| `CARD_NOT_IN_HAND` | 422 | No | Stale/forged card ID. | Force `sync:request` |
| `INVALID_SPECIAL_CHOICE` | 422 | Yes | Invalid modal selection (v1.1+). | Keep modal open |
| `RATE_LIMITED` | 429 | Yes (after wait) | Too many requests. *"Slow down — try again in a moment."* | Backoff timer |
| `DB_UNAVAILABLE` | 503 | Yes | Transient DB issue. *"Server hiccup — retrying."* | Retry / pause safely |
| `INTERNAL_ERROR` | 500 | Yes | Unexpected exception (stack **never** sent to client!). | Log with `requestId` + toast |

## 3. Server Exception Discipline

- **Expected domain rejections** (`EngineResult { ok: false }`): return cleanly over ACK at `debug`/`info` level — never throw stack traces.
- **Unexpected runtime errors:** catch inside Express error middleware / Socket.IO handler wrapper, log full error + `requestId` + `roomId` + `stateVersion` (redacting secrets/hands), roll back unapplied in-memory mutation, and return generic `INTERNAL_ERROR`.
- **Uncaught process faults** (`unhandledRejection` / `uncaughtException`): log fatal error, attempt flush, exit non-zero so supervisor restarts cleanly from PostgreSQL snapshot.

## 4. Client Error Resilience

- Vue global `errorHandler` + error boundary prevents blank white screens on unexpected UI exceptions.
- Clear distinction between *recoverable inline hints* (`MUST_FOLLOW_SUIT`), *transient network banners* (`Reconnecting...`), and *terminal exits* (`AUTH_REVOKED`, `ROOM_EXPIRED`).

## 5. Dependencies

- [MONITORING_LOGGING.md](../08-deployment-operations/MONITORING_LOGGING.md)
- [API_SPECIFICATION.md](API_SPECIFICATION.md)
- [WEBSOCKET_EVENTS.md](WEBSOCKET_EVENTS.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial canonical error code registry and recovery rules. |
