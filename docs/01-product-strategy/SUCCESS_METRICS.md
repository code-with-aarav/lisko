---
title: "Success Metrics"
document_id: "LSK-DOC-018"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Success Metrics

> **Authoritative Source:** Single source of truth for **product and reliability success measurements**.

## 1. Document Purpose

Defines measurable, privacy-respecting metrics to evaluate whether the private Lisko edition actually meets its goals without inventing unjustified arbitrary KPIs.

## 2. Metrics Framework

Because this is a **small private friend-group app** (not a VC growth product), we optimize for **fidelity, session completion, reliability, and qualitative enjoyment**—not DAU/revenue.

| ID | Metric Name | Formula / Definition | Data Source | Initial Target / Rationale |
|---|---|---|---|---|
| **SM-01** | **Rule Parity Pass Rate** | `(Verified ORIGINAL rules passing automated tests) / (Total verified ORIGINAL rules) × 100` | Vitest suite (`GAMEPLAY_TESTING.md`) | **100%** — required before calling Classic/Special rules faithful (`PP-01`). |
| **SM-02** | **Time to Round 1** | Median elapsed seconds from host clicking *Create Room* to *Round 1 dealt* (with 2+ invited players) | Server room timestamps (no PII) | **< 90 s** (provisional UX benchmark; validate after Beta Night 1). |
| **SM-03** | **Guest Join Completion Rate** | `(Sessions successfully seated via invite link) / (Valid invite link openings) × 100` | Server invite telemetry (aggregated) | **≥ 95%** — confirms zero-signup invite flow works smoothly on mobile/desktop. |
| **SM-04** | **Match Completion Rate** | `(Started matches reaching final round) / (Started matches not intentionally aborted) × 100` | PostgreSQL `matches` table | **≥ 90%** — detects bugs, stuck states, or frustrating UX drops. |
| **SM-05** | **Reconnect Recovery Rate** | `(Disconnected player sessions resuming turn without reload failure) / (Total unintentional disconnects during active match) × 100` | Server WS lifecycle logs | **≥ 98%** — core differentiator over manual-refresh disconnects (`OBS-023`). |
| **SM-06** | **Invalid-Move Attempt Rate** | `(Rejected PLAY_CARD commands) / (Total PLAY_CARD commands) × 100` | Server command logs | **< 2%** after first match — high rates indicate confusing valid-move UI/highlighting, not necessarily cheating. |
| **SM-07** | **Zero Critical State Bugs** | Count of S0/S1 defects per game night (wrong winner, score mismatch, leaked hand, frozen room) | `BUG_TRACKING.md` | **0** per release candidate. |
| **SM-08** | **Mobile Usability Score** | Post-game-night quick 1–5 rating from friend group on phone playability | Informal group survey | **≥ 4.0 / 5** average across mobile testers. |
| **SM-09** | **Repeat Game Nights** | Matches played in a 30-day window by the invited group | PostgreSQL `matches` aggregate | Informational trend (no forced growth target). |

## 3. Measurement Guardrails

- **No third-party analytics trackers or cookies:** Collect only anonymous/pseudonymous room & match aggregates inside our own database/logs ([PRIVACY_POLICY_REQUIREMENTS.md](../10-legal-compliance/PRIVACY_POLICY_REQUIREMENTS.md)).
- **Baseline before tightening targets:** Provisional thresholds (`SM-02`, `SM-03`, `SM-04`, `SM-05`, `SM-06`) will be recalibrated after the first 3 private playtest nights.
- **No fabricated performance claims:** Latency/CPU benchmarks will be recorded only once real load tests run ([PERFORMANCE_TESTING.md](../07-quality-assurance/PERFORMANCE_TESTING.md)).

## 4. Review Cadence

Review metrics after: (a) Internal Alpha, (b) Private Beta Night 1, (c) Release 1.0 + 30 days, and (d) each major special-card wave.

## 5. Dependencies

- [PRD.md](PRD.md)
- [MONITORING_LOGGING.md](../08-deployment-operations/MONITORING_LOGGING.md)
- [PERFORMANCE_TESTING.md](../07-quality-assurance/PERFORMANCE_TESTING.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial private-product metrics framework. |
