---
title: "Authentication and Authorization"
document_id: "LSK-DOC-064"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Authentication and Authorization

## 1. Document Purpose

Defines the private access-control model balancing **zero-friction friend invites** with strong protection against uninvited public access and privilege escalation.

## 2. Layered Private Access Architecture (`PROPOSED`)

```mermaid
flowchart LR
    Visitor["Visitor Browser"] --> Gate["Layer 1: Optional Global Access Gate\n(Env-configured private family passcode,\nOQ-008)"]
    Gate --> Invite["Layer 2: Per-Room Invite Token\n(128-bit CSPRNG secret + optional\nroom passcode)"]
    Invite --> Session["Layer 3: Seat-Bound Session Cookie\n(`lisko_session`: HttpOnly, Secure,\nSameSite=Lax, SHA-256 hashed in DB)"]
    Session --> RBAC["Layer 4: Per-Action Authorization\n(Host vs Guest vs Active Turn Owner)"]
```

## 3. Identity Modes

| Mode | Release | How It Works | Data Stored |
|---|---|---|---|
| **Guest Session** | **v1.0 MVP** | Display name + opaque 256-bit CSPRNG `sessionToken` stored in `HttpOnly` cookie; hashed in `room_sessions.token_hash`. Expires cleanly after room TTL. | Display name + seat + hashed token |
| **Optional Friend Account** | v1.3 | Admin-invited handle + passphrase (Argon2id) or invite-bound magic setup link so friends can link stats/presets across nights. **Guests remain welcome!** | Handle, display name, Argon2id hash, role (`user`/`admin`) |

## 4. Token & Secret Handling Rules

- **Never use predictable IDs for auth:** `roomCode` alone is **NOT** sufficient to join if `inviteToken` is required (or requires passcode).
- **Cookie flags (Production):** `HttpOnly; Secure; SameSite=Lax; Path=/`.
- **Same-origin serving** eliminates fragile cross-site cookie flags (`SameSite=None`).
- **Invite link hygiene:** Prefer `/join/:code#token=<secret>` (hash fragment is **never** sent in HTTP referrer headers or reverse-proxy access logs!), read by SPA JS and sent over POST body to `/api/v1/rooms/:code/join`, then immediately stripped via `history.replaceState`.
- **Timing-safe checks:** Use `crypto.timingSafeEqual` for global gate passcode comparison (or Argon2id verify for hashed passcodes).
- **CSRF defense:** `SameSite=Lax` + strict `Origin` header check on state-changing REST POST/PUT/DELETE and Socket.IO handshake.

## 5. Authorization Checks (Server-Side Only)

| Action | Required Proof |
|---|---|
| Create room | Valid global gate cookie (if `APP_GATE_ENABLED=true`) |
| Join room | Valid gate + valid `inviteToken` hash match + optional room passcode match + `!isLocked` + `count < 6` |
| Host mutations | Active non-revoked session whose `id === room.host_session_id` |
| Submit bid / play card / resolve choice | Active non-revoked session whose `seat_index === match.currentTurnSeat` (or `pendingChoice.actorSeat`) |
| Admin cleanup / diagnostics | Separate admin token / CLI only (no exposed unauthenticated admin web page!) |

## 6. Dependencies

- [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md)
- [ROOM_MANAGEMENT.md](../04-functional-requirements/ROOM_MANAGEMENT.md)
- [ENVIRONMENT_VARIABLES.md](../08-deployment-operations/ENVIRONMENT_VARIABLES.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial layered private auth and fragment-token invite design. |
