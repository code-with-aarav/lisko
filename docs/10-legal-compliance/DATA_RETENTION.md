---
title: "Data Retention"
document_id: "LSK-DOC-098"
version: "0.1.0"
status: "DRAFT"
owner: "Legal"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Data Retention

## 1. Document Purpose

Defines how long each data category is retained, how automatic expiry works, and how friend deletion requests are fulfilled.

## 2. Retention Schedule (`PROPOSED`)

| Data Category | Storage Location | Retention Period | Disposal / Anonymization Method |
|---|---|---|---|
| **Active / Idle Lobby Rooms** | `rooms`, `room_sessions` | 2 h idle (`ROOM_LOBBY_TTL_MINUTES`) | Mark expired, revoke & purge session hashes |
| **Abandoned In-Game Rooms** | `rooms`, `match_snapshots` | 24 h all disconnected (`ROOM_IN_GAME_TTL_HOURS`) | Mark `ABANDONED`, purge live `state_json` & session hashes |
| **Completed Match History & Scores** | `matches`, `match_players`, `match_rounds` | Indefinite while friend group uses app (or 24 months rolling review) | Owner manual archive/export or anonymize `display_name_snapshot` to `"Former Player"` |
| **Transient In-Game Snapshots (Completed)** | `match_snapshots` | Delete within 7 days after `MATCH_COMPLETE` (summary lives in `match_rounds`!) | Automated cleanup sweep |
| **Chat Messages (v1.3)** | RAM only | Until room expires (0 days persisted) | Garbage-collected automatically |
| **Rate-Limit Buckets** | RAM only | Window duration (5 s – 15 min) | Periodic sweep |
| **Server Logs** | Hosting stdout | 14–30 days | Platform rolling expiry |
| **Encrypted DB Backups** | Off-site private bucket | 14 days daily (+ optional 3 mo monthly) | Automated lifecycle policy |
| **Optional Friend Accounts (v1.3)** | `users` | Until user requests deletion or app sunsets | Delete auth row & unlink/anonymize `match_players` |

## 3. Deletion Request Procedure

Because this is a small private group, any invited player can message the owner to remove their nickname/account:
1. Delete `users` row (if v1.3 account exists) and revoke any active `room_sessions`.
2. Replace `match_players.display_name_snapshot` with `"Deleted Player"` (preserving other friends' historical round totals intact!).
3. Inform the requester that existing rolling backups age out naturally within 14 days.

## 4. Dependencies

- [PRIVACY_POLICY_REQUIREMENTS.md](PRIVACY_POLICY_REQUIREMENTS.md)
- [DATABASE_SCHEMA.md](../05-technical-architecture/DATABASE_SCHEMA.md)
- [BACKUP_RECOVERY.md](../08-deployment-operations/BACKUP_RECOVERY.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Legal | Initial retention schedule and player deletion procedure. |
