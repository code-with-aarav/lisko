---
title: "Risks and Dependencies"
document_id: "LSK-DOC-094"
version: "0.1.0"
status: "DRAFT"
owner: "Project Management"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Risks and Dependencies

## 1. Document Purpose

Tracks material product, technical, research, legal, and operational risks (`RISK-001`–`RISK-015`) alongside key external/internal dependencies.

## 2. Risk Register

| ID | Risk | Likelihood | Impact | Mitigation / Contingency | Owner | Status |
|---|---|---|---|---|---|---|
| **RISK-001** | **Unverified Original Rules Drift** (e.g., trump conflict `OBS-009`, solo bonus `OBS-040`, special card precedence `OBS-038`) | High | High | Block special-card coding until live playtest (`TASK-000A`/`B`); keep configurable rule flags (`DEC-003`). | Research | Open |
| **RISK-002** | **Special-Card Interaction Bugs** (18 cards = hundreds of pairs, e.g., Salamander + Anaconda + Raccoon) | High | High | Build pluggable pipeline (`FEAT-013`) + phased waves + exhaustive pair tests. | Engineering | Open |
| **RISK-003** | **Opponent Hand / Hidden Info Leak** | Medium | Critical | Strict server projector (`projector.ts`) + automated `TC-023` frame-inspection tests on every build. | Engineering | Open |
| **RISK-004** | **Trademark / IP Overlap** using name "Lisko" or art resembling reference site | Medium | High | 100% original art/code/SFX; evaluate alternate private/display name (`DEC-001`); strictly non-commercial private use (`INTELLECTUAL_PROPERTY.md`). | Legal / Owner | Open |
| **RISK-005** | **Mobile Browser Disconnects (iOS Safari suspend)** | High | High | Seat reservation + `visibilitychange` instant reconnect + `100dvh` + real-iPhone QA (`MULTIPLAYER_TESTING.md`). | Engineering | Open |
| **RISK-006** | **Deck Exhaustion at 6p Round 10 + Armadillo** (`OBS-033`) | Medium | Medium | Safe bounded draw guard + custom-config warning + live verification before Wave 2. | Engineering | Open |
| **RISK-007** | **Scope Creep Delaying Playable MVP** (jumping to chat/stats/bots/video too early) | High | Medium | Enforce strict [PRODUCT_SCOPE.md](../01-product-strategy/PRODUCT_SCOPE.md) tiers; base game ships first. | Product | Open |
| **RISK-008** | **Unsecured Private Link Shared Publicly** | Medium | High | 128-bit fragment token + optional passcode + global gate + host kick/lock/rotate + `noindex`. | Security | Open |
| **RISK-009** | **Home Wi-Fi False Rate-Limiting** (6 friends behind 1 NAT IP) | Medium | Medium | Key gameplay limits on `sessionId`, generous IP upgrade ceiling (`RATE_LIMITING.md`). | Engineering | Open |
| **RISK-010** | **Hosting Cold-Start / Sleep Kills Active WS** | Medium | High | Choose always-on container or VPS (`HOSTING_INFRASTRUCTURE.md`); test idle behavior in staging. | Operations | Open |
| **RISK-011** | **Original Art Bottleneck** (18 distinct special illustrations take time/budget) | Medium | Medium | MVP needs only Dragon + Snake + 4 geometric suits; use clean cohesive SVG/placeholder style initially. | Design | Open |
| **RISK-012** | **Server Restart Losing Active Match** | Low | High | Snapshot persistence to Postgres + boot hydration + `TC-027` test. | Engineering | Open |
| **RISK-013** | **AI Coding Agent Hallucinating Rules / Architecture** | Medium | High | Strict root `AGENTS.md`, stop-and-ask rules, pure engine tests, mandatory human PR review on rules/auth. | Engineering | Open |
| **RISK-014** | **Stale Original Site / Reference Disappearing** | Low | Medium | Complete live audit promptly while `playlisko.com` is accessible; document everything in `02-reverse-engineering/`. | Research | Open |
| **RISK-015** | **Unmaintained Dependencies / CVEs** | Low | Medium | Minimal dependency list + quarterly updates + `pnpm audit --prod`. | Operations | Open |

## 3. Critical External Dependencies

1. Chrome remote debugging (or manual browser inspection by owner) to unblock `TASK-000A`.
2. Availability of 2–6 friends for `TASK-000B` parity playtest & later Beta night.
3. Hosting provider & Postgres instance selection (`DEC-006`).
4. Original asset creation/commissioning (`TASK-013`).

## 4. Dependencies

- [ASSUMPTIONS_CONSTRAINTS.md](../00-project-foundation/ASSUMPTIONS_CONSTRAINTS.md)
- [DECISION_LOG.md](DECISION_LOG.md)
- [INTELLECTUAL_PROPERTY.md](../10-legal-compliance/INTELLECTUAL_PROPERTY.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Project Management | Initial 15-item risk register and external dependencies. |
