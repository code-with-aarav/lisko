---
title: "Backup and Recovery"
document_id: "LSK-DOC-090"
version: "0.1.0"
status: "DRAFT"
owner: "Operations"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Backup and Recovery

## 1. Document Purpose

Defines practical backup schedules, recovery objectives, and step-by-step restore verification so completed friend-group match history and configuration are never permanently lost.

## 2. Recovery Objectives (Private App Targets — `NFR-007`, `NFR-017`)

| Scenario | Target RPO | Target RTO | Mechanism |
|---|---|---|---|
| **Node.js process crash / restart** | `0` committed actions | < 1 min | Automatic restart + PostgreSQL `match_snapshots` hydration |
| **Bad app deploy** | `0` | < 10 min | Roll back container image tag |
| **Corrupt DB / accidental drop** | ≤ 24 h (completed stats) | ≤ 2 h | Restore daily encrypted PostgreSQL dump (`pg_dump`) |
| **Full provider loss** | ≤ 24 h | ≤ 1 day | Redeploy Docker image from Git + restore off-site DB backup |

## 3. Backup Policy

- **Automated daily `pg_dump` (custom format `-Fc`):** Retained **14 days** (plus 1 monthly snapshot for 3 months optional).
- **Pre-migration manual dump:** Always taken before running schema migrations in production.
- **Off-site copy:** Store encrypted backups outside the primary app server (e.g., S3-compatible private bucket such as Backblaze B2 / Cloudflare R2 / managed DB automated backups).
- **Secrets backup:** Owner keeps production `.env` secrets safely in a password manager (never in Git or alongside unencrypted DB backups).

## 4. Restore Drill Procedure (Run Before v1.0 & Quarterly)

1. Spin up clean disposable `postgres:16-alpine` locally or in staging.
2. Restore latest backup: `pg_restore --clean --no-owner -d "$TEST_DB_URL" backup.dump`.
3. Verify row counts in `rooms`, `matches`, `match_players`, `match_rounds`.
4. Boot app briefly against restored DB and confirm `/ready` returns `200` and historical match reads cleanly.
5. Delete disposable restored DB and record drill date below!

| Drill Date | Backup File Used | Result | Verified By |
|---|---|---|---|
| *Not executed yet (Phase 0)* | — | — | — |

## 5. Dependencies

- [DATABASE_SCHEMA.md](../05-technical-architecture/DATABASE_SCHEMA.md)
- [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md)
- [DATA_RETENTION.md](../10-legal-compliance/DATA_RETENTION.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Operations | Initial backup policy, RTO/RPO targets, and restore drill. |
