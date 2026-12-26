---
title: "Maintenance Plan"
document_id: "LSK-DOC-091"
version: "0.1.0"
status: "DRAFT"
owner: "Operations"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Maintenance Plan

## 1. Document Purpose

Defines lightweight recurring maintenance tasks keeping the private Lisko deployment secure, clean, and inexpensive with minimal owner effort (~1–2 hours/month post-launch).

## 2. Maintenance Cadence

| Cadence | Task | Owner | Time Est. |
|---|---|---|---|
| **Automatic (Every 15 min)** | Expire idle rooms & revoke old guest session tokens; prune stale rate-limit buckets. | Server cron/interval | 0 min |
| **Automatic (Daily)** | Automated Postgres backup + verify exit status notification. | Platform / Cron | 0 min |
| **Monthly** | Review uptime ping log, check disk/RAM trend, run `pnpm audit --prod`, inspect any error spikes. | Admin / Owner | ~20 min |
| **Quarterly** | Update minor/patch dependencies, review TLS renewal status, run DB backup restore drill (`BACKUP_RECOVERY.md`). | Admin / Owner | ~60 min |
| **Semi-Annual / Annual** | Rotate `APP_GATE_PASSCODE` if desired, review active friend accounts (v1.3+), renew domain if applicable, audit `DATA_RETENTION.md`. | Admin / Owner | ~30 min |

## 3. Planned Maintenance Window Communication

- Announce updates outside usual game-night hours via the friend group chat.
- Emit `server:notice` banner inside any open room before restarting if players happen to be online.

## 4. Sunsetting / Archival Procedure

If the friend group stops playing permanently:
1. Export final completed match history JSON/CSV for fun memories.
2. Back up repo & final DB dump to offline storage.
3. Cancel paid hosting cleanly so zero surprise charges accrue.

## 5. Dependencies

- [DEPENDENCY_MANAGEMENT.md](../06-development/DEPENDENCY_MANAGEMENT.md)
- [BACKUP_RECOVERY.md](BACKUP_RECOVERY.md)
- [MONITORING_LOGGING.md](MONITORING_LOGGING.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Operations | Initial lean recurring maintenance schedule. |
