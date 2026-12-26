---
title: "Implementation Plan"
document_id: "LSK-DOC-078"
version: "0.1.0"
status: "DRAFT"
owner: "Project Management"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Implementation Plan

## 1. Document Purpose

Sequences the tasks in [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md) into vertical slices and dependency waves so the team delivers playable value early while minimizing rework.

## 2. Dependency & Sequencing Diagram (MVP v1.0)

```mermaid
flowchart TD
    G["Gate 0: Live Research + Approvals\n(TASK-000A, 000B, 000C)"] --> S["Bootstrap & Shared Contracts\n(TASK-001, TASK-002)"]
    G --> Art["Original MVP Assets\n(TASK-013)"]
    S --> Eng["Wave A: Pure Game Engine\n(TASK-003 -> 008)"]
    S --> DB["Wave B: DB & REST Rooms\n(TASK-009 -> 010)"]
    Eng --> RT["Wave C: Socket.IO & Reconnect\n(TASK-011 -> 012)"]
    DB --> RT
    S --> WebBase["Wave D: Web Shell & Lobby\n(TASK-014 -> 016)"]
    Art --> WebBase
    RT --> WebTable["Wave E: Table, Modals & A11y\n(TASK-017 -> 019)"]
    WebBase --> WebTable
    WebTable --> QA["Wave F: E2E & Ops Launch\n(TASK-020 -> 021)"]
    RT --> QA
```

## 3. Recommended Execution Order (Vertical Slices)

1. **Slice 1 — Provable Core Engine:** Complete `TASK-001`–`TASK-008` first. Verify a full simulated 10-round 2–6 player match in Vitest before touching UI or sockets.
2. **Slice 2 — End-to-End "Walking Skeleton":** Wire `TASK-009`–`TASK-011` + `TASK-014`–`TASK-016` so two browser tabs can create a private room, join via invite link, and start a match.
3. **Slice 3 — Complete Playable Match:** Add `TASK-017`–`TASK-018` so friends can play Rounds 1–10 through the Top-3 Podium and Rematch.
4. **Slice 4 — Hardening & Polish:** Add `TASK-012` (full restart recovery & failover), `TASK-019` (a11y/audio/motion), `TASK-020` (Playwright multi-context E2E + security checks).
5. **Slice 5 — Deploy & Beta:** `TASK-021` staging → Private Alpha (2 testers) → Private Beta (4–6 friends) → v1.0 tag.

## 4. Parallelization Opportunities

- While backend completes `TASK-009`–`TASK-012`, design/frontend can build `TASK-013` (original SVG cards & SFX) and `TASK-014`–`TASK-015` against mocked `shared` projections.
- Unit tests (`TASK-003`–`TASK-008`) execute completely independently of Postgres or browsers.

## 5. Rollback & Contingency If Live Research Is Delayed

If `playlisko.com` remains unverified after a short window:
- **Safe to build:** Repo scaffold (`TASK-001`), room auth/lobby (`TASK-009`–`010`), design tokens, and pure base-deck components (using configurable flags for `trumpRule` — `DEC-003` — and `soloCorrectBonus`).
- **DO NOT start:** Wave 1 or Wave 2 special-card handlers until live behavior (`OBS-014`, `OBS-038`) is confirmed or explicitly replaced by documented house rules!

## 6. Dependencies

- [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md)
- [MILESTONES.md](../09-project-management/MILESTONES.md)
- [RISKS_DEPENDENCIES.md](../09-project-management/RISKS_DEPENDENCIES.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Project Management | Initial vertical-slice MVP implementation plan. |
