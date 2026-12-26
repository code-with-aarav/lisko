---
title: "Monitoring and Logging"
document_id: "LSK-DOC-089"
version: "0.1.0"
status: "DRAFT"
owner: "Operations"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Monitoring and Logging

## 1. Document Purpose

Defines lightweight, privacy-safe observability sufficient for diagnosing crashes, stuck rooms, or reconnect bugs in a private friend-group app—without costly APM suites.

## 2. Structured Logging (Pino JSON)

- Every log line includes: `timestamp`, `level`, `msg`, `service`, and contextual IDs where relevant (`requestId`, `roomId`, `matchId`, `stateVersion`, `commandId`, `errorCode`).
- **Mandatory Redaction List (never log!):**
  - `passcode`, `inviteToken`, `sessionToken`, `cookie`, `authorization`, `DATABASE_URL`, `SESSION_SECRET`.
  - Player hands (`ownHand`, `hand`, `deck`) and chat message text bodies.
- Retention: 14–30 days via hosting platform stdout log stream (no heavy ELK cluster needed — `PP-08`).

## 3. Minimal Health & Metrics Endpoints

| Signal | Endpoint / Source | Alert Condition |
|---|---|---|
| **Process Liveness** | `GET /health` | External free uptime monitor (e.g., UptimeRobot / Better Stack) pings every 5 min → alert owner email/Discord webhook if down > 2 checks |
| **DB Readiness** | `GET /ready` | Fails `503` if Postgres query fails |
| **Operational Summary** | Periodic server log (every 5 min when active) | `{ activeRooms, connectedSockets, memoryRssMb, reconnectCount, errorCount }` |
| **Frontend Uncaught Errors** | Optional Sentry free tier (opt-in, PII scrubbing ON) OR minimal `POST /api/v1/client-error` rate-limited log | Alert on spike during game night |

## 4. Incident Quick-Triage Signals

- **Repeated `BID_RESTRICTED` / `MUST_FOLLOW_SUIT`:** Likely confusing UI highlight — inspect UX, not security.
- **Repeated `CARD_NOT_IN_HAND` / `FORBIDDEN`:** Check client desync bug first, tampering second.
- **Spiking `reconnectCount`:** Check hosting region / Wi-Fi / server restart logs.
- **Growing `memoryRssMb` after rooms expire:** Run leak check (`PERFORMANCE_TESTING.md`).

## 5. Dependencies

- [ERROR_HANDLING.md](../05-technical-architecture/ERROR_HANDLING.md)
- [SUCCESS_METRICS.md](../01-product-strategy/SUCCESS_METRICS.md)
- [PRIVACY_POLICY_REQUIREMENTS.md](../10-legal-compliance/PRIVACY_POLICY_REQUIREMENTS.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Operations | Initial lean logging, redaction, and uptime monitoring plan. |
