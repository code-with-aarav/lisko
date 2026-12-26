---
title: "Release Strategy"
document_id: "LSK-DOC-020"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Release Strategy

## 1. Document Purpose

Defines versioning, rollout rings, feature flags, rollback expectations, and release-readiness gates for a small private web application.

## 2. Semantic Versioning Convention

Format: `MAJOR.MINOR.PATCH` tracked in root [CHANGELOG.md](../../CHANGELOG.md):
- `0.x.y`: Documentation (`0.1.0`) and pre-launch internal alpha builds.
- `1.0.0`: Private MVP (base 60-card game + Classic/Beginner + invite rooms + reconnect).
- `1.x.0`: Additive features (special card waves, modes, stats, presets).
- `1.x.y`: Bug fixes, balance parity fixes, dependency/security patches.
- `2.0.0`: Breaking schema/room-protocol changes or major v2 suite.

## 3. Rollout Stages

| Stage | Audience | Purpose | Entry Criteria | Exit Criteria |
|---|---|---|---|---|
| **Local Dev** | Developer / AI Agent | Unit & E2E verification | PR passes CI | Automated tests green |
| **Staging** | Owner (multi-tab + phone) | Migration, SSL, reconnect & mobile smoke tests | Staging deploy healthy | Zero S0/S1 bugs |
| **Private Alpha** | Owner + 1–2 close testers | Real-network gameplay parity check | `TC-001`–`TC-020` pass | ≥ 2 full 10-round matches completed cleanly |
| **Private Beta** | Core friend group (4–6 players) | Full evening stress test across desktop + phones | Alpha clean | `SM-04 ≥ 90%`, `SM-05 ≥ 98%`, mobile feedback logged |
| **GA (Private v1.0)** | All invited friends | Everyday game-night production use | Beta sign-off + backup verified | Active maintenance cadence |

## 4. Safe Release Practices for Active Games

- **Drain before restart:** Announce maintenance banner / block *new* match creation temporarily while active matches finish when deploying breaking engine changes.
- **Snapshot compatibility:** Include `schemaVersion` on persisted game state snapshots so deploys either finish active matches cleanly or migrate deterministically.
- **Feature flags:** Gate unverified special cards behind server-side config flags (`SPECIAL_CARDS_WAVE1_ENABLED`, etc.) so risky cards can be toggled off without reverting the entire deployment.
- **Rollback target:** Keep previous container image/deploy tag and pre-migration DB backup ready ([BACKUP_RECOVERY.md](../08-deployment-operations/BACKUP_RECOVERY.md)).

## 5. Release Notes Communication

Post concise friend-friendly release summaries (e.g., new cards, bug fixes, known issues) in the group chat channel and update root [CHANGELOG.md](../../CHANGELOG.md).

## 6. Dependencies

- [DEPLOYMENT_PLAN.md](../08-deployment-operations/DEPLOYMENT_PLAN.md)
- [DEFINITION_OF_DONE.md](../06-development/DEFINITION_OF_DONE.md)
- [QA_STRATEGY.md](../07-quality-assurance/QA_STRATEGY.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial staged release strategy. |
