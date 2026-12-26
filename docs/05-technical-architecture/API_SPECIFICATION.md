---
title: "API Specification (REST)"
document_id: "LSK-DOC-061"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# API Specification (REST)

## 1. Document Purpose

Defines all HTTP REST endpoints for non-realtime bootstrap, room entry, health monitoring, and future stats/presets. Real-time gameplay runs exclusively over WebSocket ([WEBSOCKET_EVENTS.md](WEBSOCKET_EVENTS.md)).

## 2. General Conventions

- Base path: `/api/v1` (except `/health` and `/ready`).
- Content-Type: `application/json`.
- Session Auth: Same-origin **`HttpOnly; Secure; SameSite=Lax`** cookie (`lisko_session`) — fallback header `Authorization: Bearer <token>` only if cross-origin staging requires it.
- Validation: Strict Zod schemas on body/params/query; unknown fields rejected.
- Standard Error Envelope:

```json
{
  "error": {
    "code": "ROOM_LOCKED",
    "message": "This room is currently locked by the host.",
    "requestId": "req_01J..."
  }
}
```

## 3. Endpoints — MVP (v1.0)

| Method & Path | Auth | Purpose | Request Body (Key Fields) | Success Response | Error Codes |
|---|---|---|---|---|---|
| `GET /health` | None | Liveness probe (process alive) | — | `200 { status: "ok", version }` | — |
| `GET /ready` | None | Readiness probe (DB reachable) | — | `200 { status: "ready", db: "ok" }` | `503 DB_UNAVAILABLE` |
| `POST /api/v1/gate/unlock` | None (Rate limited) | Verify optional global private-app passcode (`OQ-008`) | `{ passcode }` | `200 { unlocked: true }` + gate cookie | `401 INVALID_PASSCODE`, `429 RATE_LIMITED` |
| `POST /api/v1/rooms` | Gate (if enabled) | Create private room & seat creator as Host | `{ displayName, config, passcode? }` | `201 { roomCode, inviteUrl, sessionId, room }` + session cookie | `400 VALIDATION_ERROR`, `429 RATE_LIMITED` |
| `GET /api/v1/rooms/:code/preview` | Gate + `inviteToken` header/query | Minimal non-sensitive room card for Join screen | — | `200 { roomCode, hostName, mode, playerCount, maxPlayers: 6, isLocked, requiresPasscode, status }` | `404 ROOM_NOT_FOUND`, `403 INVALID_INVITE` |
| `POST /api/v1/rooms/:code/join` | Gate + `inviteToken` | Join room as Guest & receive seat session | `{ displayName, passcode? }` | `200 { sessionId, seatIndex, room }` + session cookie | `403 INVALID_INVITE`, `403 ROOM_LOCKED`, `401 INVALID_PASSCODE`, `409 ROOM_FULL`, `409 MATCH_IN_PROGRESS` |
| `GET /api/v1/session/me` | Session cookie | Check if browser has an active resumable room/seat | — | `200 { active: true, roomCode, displayName, role, roomStatus }` or `{ active: false }` | `401 UNAUTHENTICATED` |
| `POST /api/v1/session/leave` | Session cookie | Voluntarily leave current room & clear cookie | — | `200 { ok: true }` | `401 UNAUTHENTICATED` |
| `GET /api/v1/rules` | None (or Gate) | Read canonical rules/cards metadata JSON powering Rules Drawer | — | `200 { version, baseDeck, modes, cards }` | — |

**Intentionally absent:** No `GET /api/v1/rooms` listing endpoint (`FR-002` — private by default!).

## 4. Endpoints — Post-MVP (v1.3 Planned)

| Method & Path | Auth | Purpose |
|---|---|---|
| `GET /api/v1/history` | Gate / Account | Paginated completed match summaries (private group) |
| `GET /api/v1/history/:matchId` | Gate / Account | Round-by-round breakdown of a completed match |
| `GET /api/v1/leaderboard` | Gate / Account | Aggregated win rate, exact-bid %, games played |
| `GET/POST/PUT/DELETE /api/v1/presets` | Account | Host's saved named house-rule presets |
| `POST /api/v1/auth/register` / `login` / `logout` | Invite code / Session | Optional lightweight friend accounts |

## 5. Dependencies

- [WEBSOCKET_EVENTS.md](WEBSOCKET_EVENTS.md)
- [AUTHENTICATION_AUTHORIZATION.md](AUTHENTICATION_AUTHORIZATION.md)
- [RATE_LIMITING.md](RATE_LIMITING.md)
- [ERROR_HANDLING.md](ERROR_HANDLING.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial REST API specification with zero public room listing. |
