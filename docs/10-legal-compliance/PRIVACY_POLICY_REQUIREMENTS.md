---
title: "Privacy Policy Requirements"
document_id: "LSK-DOC-097"
version: "0.2.0"
status: "DRAFT"
owner: "Legal"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Privacy Policy Requirements

> [!NOTE]
> **Disclaimer:** Practical privacy-by-design requirements — **not legal advice**. Evaluate applicable laws (e.g., GDPR if EU/EEA friends participate, CCPA, etc.) before inviting external users.

## 1. Document Purpose

Specifies data-minimization rules and what a concise in-app privacy notice must disclose to invited friends using the private Lisko application.

## 2. Data Inventory (Minimal Collection — `PP-04`, `NFR-013`)

| Data Element | Why Collected | Stored Where | Optional? |
|---|---|---|---|
| Display Name (chosen alias/nickname) | Show seat label & match history | `room_sessions`, `match_players` | Required to play (alias fine; real name NOT needed!) |
| Session Token Hash (SHA-256) | Keep player seated & enable auto-reconnect | `room_sessions.token_hash` + `HttpOnly` cookie | Required (expires with room) |
| IP Address (transient) | Rate limiting & abuse prevention only | In-memory limiter buckets (NOT persisted long-term!) | Operational security |
| Match Results & Scores | Podium & optional group stats (v1.3) | `matches`, `match_players`, `match_rounds` | Core game |
| Optional Friend Account Credentials (v1.3) | Persistent cross-night stats/presets | `users` (handle + Argon2id hash; **no email required!**) | Optional |
| Technical Server Logs | Debugging crashes/bugs (secrets/hands redacted!) | Platform stdout (14–30 days) | Operational |
| Chat Messages (v1.3) | Real-time room chat | **Ephemeral in-memory only** (or confirm before persisting!) | Optional & host-toggleable |

## 3. Explicitly NOT Collected

- No emails (unless explicitly opted in later), phone numbers, addresses, or payment data.
- No ad/tracking cookies, fingerprinting, or third-party analytics (e.g., Google Analytics).
- No microphone/camera media is ever requested, transmitted, recorded, or stored (video/audio chat excluded per `DEC-008`, 2026-12-26).

## 4. Essential Notice Elements for Friends

Display a brief, plain-language Privacy Notice link in the footer/settings drawer stating:
1. Who hosts the private app and how to contact them.
2. Exactly what minimal data is stored (nickname, scores, essential session cookie).
3. Absence of ads/tracking cookies (essential strictly-necessary session cookie only).
4. How long data is retained (link to [DATA_RETENTION.md](DATA_RETENTION.md)).
5. How to request deletion of a friend account or match nickname (contact owner directly).

## 5. Dependencies

- [DATA_RETENTION.md](DATA_RETENTION.md)
- [AUTHENTICATION_AUTHORIZATION.md](../05-technical-architecture/AUTHENTICATION_AUTHORIZATION.md)
- [MONITORING_LOGGING.md](../08-deployment-operations/MONITORING_LOGGING.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Legal | Initial minimal-data privacy requirements and friend notice checklist. |
