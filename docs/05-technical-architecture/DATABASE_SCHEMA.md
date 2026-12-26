---
title: "Database Schema"
document_id: "LSK-DOC-060"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Database Schema

## 1. Document Purpose

Defines the relational PostgreSQL 16+ schema (`PROPOSED` — see `ADR-004` comparing Postgres vs SQLite) supporting private rooms, resumable guest sessions, crash-safe snapshots, match history, and future presets/accounts.

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ ROOMS : creates_optional
    USERS ||--o{ ROOM_PRESETS : saves_v1_3
    USERS ||--o{ MATCH_PLAYERS : links_v1_3
    ROOMS ||--o{ ROOM_SESSIONS : seats
    ROOMS ||--o{ MATCHES : hosts
    MATCHES ||--o| MATCH_SNAPSHOTS : persists_live
    MATCHES ||--o{ MATCH_PLAYERS : records
    MATCHES ||--o{ MATCH_ROUNDS : summarizes
    MATCHES ||--o{ MATCH_EVENTS : logs_optional_v2

    ROOMS {
        uuid id PK
        varchar room_code UK
        text invite_token_hash
        text passcode_hash
        varchar status
        jsonb config_json
        uuid host_session_id
        boolean is_locked
        timestamptz expires_at
        timestamptz created_at
        timestamptz updated_at
    }
    ROOM_SESSIONS {
        uuid id PK
        uuid room_id FK
        uuid user_id FK
        varchar display_name
        int seat_index
        text token_hash UK
        varchar role
        varchar connection_status
        boolean revoked
        timestamptz last_seen_at
        timestamptz created_at
    }
    MATCHES {
        uuid id PK
        uuid room_id FK
        varchar mode
        jsonb config_json
        varchar status
        int round_count
        uuid winner_session_id
        timestamptz started_at
        timestamptz ended_at
    }
    MATCH_SNAPSHOTS {
        uuid match_id PK_FK
        int schema_version
        int state_version
        jsonb state_json
        timestamptz updated_at
    }
    MATCH_PLAYERS {
        uuid id PK
        uuid match_id FK
        uuid user_id FK
        varchar display_name_snapshot
        int seat_index
        int final_score
        int final_rank
        int exact_guesses
        int rounds_played
    }
    MATCH_ROUNDS {
        uuid id PK
        uuid match_id FK
        int round_number
        varchar trump_color
        jsonb player_results_json
        timestamptz completed_at
    }
    USERS {
        uuid id PK
        varchar handle UK
        varchar display_name
        text auth_hash
        varchar role
        timestamptz created_at
    }
    ROOM_PRESETS {
        uuid id PK
        uuid owner_user_id FK
        varchar name
        jsonb config_json
        timestamptz created_at
    }
    MATCH_EVENTS {
        bigserial id PK
        uuid match_id FK
        int state_version
        varchar event_type
        jsonb payload_json
        timestamptz created_at
    }
```

## 3. MVP vs Post-MVP Tables

| Phase | Tables Created | Purpose |
|---|---|---|
| **v1.0 MVP** | `rooms`, `room_sessions`, `matches`, `match_snapshots`, `match_players`, `match_rounds` | Complete private room lifecycle, crash recovery, podium results, foundational match logs. |
| **v1.3** | `users`, `room_presets` (+ nullable `user_id` FK activation) | Optional friend accounts, saved house-rule presets, cross-session stats leaderboard. |
| **v2.0** | `match_events` | Optional deterministic replay viewer (avoid storing raw replay rows before needed). |

## 4. Key Indexing & Constraint Rules

- Unique index on `rooms(room_code)` (active/non-expired or global — generate new code on collision).
- Unique index on `room_sessions(token_hash)` — **never store raw `sessionToken` or `inviteToken` plaintext** (store SHA-256 hash for fast lookup of 128-bit+ CSPRNG tokens!).
- Passcodes (`rooms.passcode_hash`, `users.auth_hash`): Argon2id (or bcrypt) salted password hash.
- Partial index on `rooms(status, expires_at)` for fast startup hydration and idle cleanup sweeps.
- Composite index on `match_players(match_id, seat_index)` (unique) and `match_rounds(match_id, round_number)` (unique).
- Foreign key `ON DELETE CASCADE` on `room_sessions` and `match_snapshots`; keep completed `matches`/`match_players`/`match_rounds` anonymized if room expires (`room_id` nullable or retained record).

## 5. Migration Strategy

- Forward-only versioned SQL migrations managed by Drizzle Kit (or equivalent).
- Take pre-migration DB snapshot before applying schema changes in production ([BACKUP_RECOVERY.md](../08-deployment-operations/BACKUP_RECOVERY.md)).
- `match_snapshots.schema_version` enables clean detection of incompatible in-flight snapshots across releases.

## 6. Dependencies

- [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md)
- [DATA_RETENTION.md](../10-legal-compliance/DATA_RETENTION.md)
- [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial PostgreSQL schema and MVP/post-MVP table phasing. |
