---
title: "Milestones"
document_id: "LSK-DOC-092"
version: "0.1.0"
status: "DRAFT"
owner: "Project Management"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Milestones

## 1. Document Purpose

Defines outcome-based engineering milestones from discovery through full reference-baseline parity and private hardening. Milestone sequencing does not defer or exclude verified original features from the final product target. No speculative calendar deadlines are fabricated before capacity is confirmed.

## 2. Milestone Schedule

```mermaid
flowchart LR
    M0["M0: Docs Repo Ready\n(Current!)"] --> M1["M1: Live Research & Sign-Off\n(Playtest + ADRs + Brand)"]
    M1 --> M2["M2: Pure Engine Complete\n(Base Game + Fuzz Tests)"]
    M2 --> M3["M3: Playable Walking Skeleton\n(Rooms + Sync + Lobby)"]
    M3 --> M4["M4: MVP Alpha Ready\n(Table + Reconnect + E2E)"]
    M4 --> M5["M5: v1.0 Private Beta & GA\n(Friend Group Launch)"]
    M5 --> M6["M6: Full Gameplay Parity — Specials & Modes"]
    M6 --> M7["M7: Full Experience Parity — Social, Profiles & Polish"]
```

## 3. Milestone Exit Gates

| Milestone | Scope / Tasks | Exit Gate | Status |
|---|---|---|---|
| **M0 — Documentation Foundation** | All 100 docs created, audited, cross-linked | `DOCUMENTATION_AUDIT.md` complete with zero broken links | In Progress (finalizing now) |
| **M1 — Research & Approval Gate** | `TASK-000A`, `TASK-000B`, `TASK-000C` | Trump conflict (`OBS-009`), bonus (`OBS-040`), tiebreaker (`DEC-004`), brand (`DEC-001`), and ADRs (`ADR-001`–`010`) approved | Blocked (needs Chrome/manual audit + owner review) |
| **M2 — Deterministic Engine** | `TASK-001`–`TASK-008` | Base 60-card game + Classic/Beginner + 1,000 fuzz matches green, ≥ 90% coverage | Not Started |
| **M3 — Rooms & Realtime Skeleton** | `TASK-009`–`TASK-011`, `TASK-013`–`TASK-016` | Two real browsers create/join private room via link and start match cleanly | Not Started |
| **M4 — MVP Feature Complete (Alpha)** | `TASK-012`, `TASK-017`–`TASK-020` | Rounds 1–10 playable on desktop + mobile; reconnect, host failover & restart tests green | Not Started |
| **M5 — v1.0 Private Beta & Launch** | `TASK-021` + Beta playtests | ≥ 2 friend-group sessions completed, 0 S0/S1 bugs, backup restore drill passed | Not Started |
| **M6 — Full Gameplay Parity** | `TASK-022`–`TASK-026` | All verified special cards, original game modes, custom configurations, and edge cases | Not Started |
| **M7 — Full Experience Parity** | `TASK-027`–`TASK-032` plus tasks added after inspection | All verified baseline social, profile, progression, tutorial, practice, spectator, cosmetic, history, and communication features | Not Started |

## 4. Dependencies

- [TASK_BREAKDOWN.md](../06-development/TASK_BREAKDOWN.md)
- [TASK_TRACKER.md](TASK_TRACKER.md)
- [PRODUCT_ROADMAP.md](../01-product-strategy/PRODUCT_ROADMAP.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Project Management | Initial 8 outcome-based milestones. |
