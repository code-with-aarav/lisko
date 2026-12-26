---
title: "Product Roadmap"
document_id: "LSK-DOC-019"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Product Roadmap

## 1. Document Purpose

Sequences product delivery into outcome-based phases without committing to premature calendar dates before team capacity and Phase 0 research are finalized.

## 2. Roadmap Overview

```mermaid
flowchart LR
    P0["Phase 0: Discovery & Spec\n(Docs + Live Audit)"] --> P1["Phase 1: v1.0 MVP\n(Private Rooms + Base Game\n+ Classic/Beginner + Reconnect)"]
    P1 --> P2["Phase 2: v1.1 Wave 1 Specials\n(7 Simpler Special Cards\n+ Custom Configurator)"]
    P2 --> P3["Phase 3: v1.2 Wave 2 Specials & Modes\n(10 Complex Cards + Battle Royale\n+ Candy Mountain + Go Big)"]
    P3 --> P4["Phase 4: v1.3 Group Experience\n(Presets + Chat + Accounts\n+ Stats + Turn Timers)"]
    P4 --> P5["Phase 5: v2.0+ Polish\n(AI Practice + Tutorial\n+ Spectators + Replays + PWA)"]
```

## 3. Phase Breakdown

| Phase | Exit Criteria / Key Deliverables | Gate Before Entry |
|---|---|---|
| **Phase 0 — Research & Documentation** | Complete 100-doc repo; live `playlisko.com` inspection (2–6 player playtest); resolve `OBS-009`, `OBS-012`, `OBS-033`, `OBS-034`, `OBS-038`–`OBS-040`; approve ADRs & brand name. | Current phase. |
| **Phase 1 — v1.0 Private MVP** | `FEAT-001`–`FEAT-012`: Invite rooms, guest join, lobby, 60-card base game, Classic & Beginner, server-authoritative engine, reconnect, responsive UI, rules drawer, DB persistence, original visuals. | Phase 0 sign-off (`DEC-001`–`DEC-010`). |
| **Phase 2 — v1.1 Special Cards Wave 1** | `FEAT-013`, `FEAT-014`, `FEAT-019`, `FEAT-021`, `FEAT-034`: Pluggable card-effect engine, 7 Wave 1 cards (Hedgehog, Iguana, Chameleon, Egg, Golden Egg, Lizard Wizard, T-Rex), custom toggles, reactions. | v1.0 stable across ≥ 3 friend-group nights; Wave 1 card rules verified. |
| **Phase 3 — v1.2 Special Cards Wave 2 & Modes** | `FEAT-015`–`FEAT-018`: 10 complex cards (Crocodile, Raccoon, Copycat, Golden Retriever, Unicorn, Komodo Dragon, Anaconda, Squirrel, Armadillo, Salamander), Battle Royale, Candy Mountain, Go Big Or Go Home. | Wave 1 engine stability + pairwise interaction matrix (`OBS-038`) approved. |
| **Phase 4 — v1.3 Private Group Suite** | `FEAT-020`, `FEAT-022`–`FEAT-025`: House-rule presets, ephemeral private room chat, turn timers/host pause, optional friend accounts, match history & group stats. | User feedback from v1.1/v1.2 nights. |
| **Phase 5 — v2.0+ Nice-to-Haves** | `FEAT-026`–`FEAT-033`: Practice AI, bot takeover, interactive tutorial, spectator view, free original themes, PWA, accessibility prefs, replay viewer. | Owner appetite & core stability. |

## 4. Sequencing Rationale

1. **Base game before special cards:** Classic Lisko alone is completely playable and validates networking, reconnection, UI ergonomics, and scoring without drowning debugging in 18-card edge cases.
2. **Engine pipeline before cards:** Designing `FEAT-013` once with deterministic triggers/prompts avoids spaghetti rewrites across 18 cards.
3. **Reliability before social extras:** Reconnection and state persistence ship in v1.0; chat/stats/themes wait until matches never break.

## 5. Dependencies

- [PRODUCT_SCOPE.md](PRODUCT_SCOPE.md)
- [MILESTONES.md](../09-project-management/MILESTONES.md)
- [IMPLEMENTATION_PLAN.md](../06-development/IMPLEMENTATION_PLAN.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial outcome-based roadmap. |
