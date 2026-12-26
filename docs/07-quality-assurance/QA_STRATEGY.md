---
title: "QA Strategy"
document_id: "LSK-DOC-079"
version: "0.1.0"
status: "DRAFT"
owner: "QA"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# QA Strategy

## 1. Document Purpose

Defines the layered quality-assurance approach protecting gameplay fidelity, multiplayer integrity, privacy, responsiveness, and recovery before every release.

## 2. Testing Pyramid (Proportional to Lisko)

```mermaid
flowchart TB
    E2E["E2E & Multi-Browser (Playwright)\nFull 2-6p matches, reconnect, mobile 360px, privacy"]
    INT["Integration Tests (Vitest + Test DB)\nREST auth, Socket.IO room lock, persistence, restart"]
    UNIT["Unit & Property Tests (Vitest)\nPure game engine, trick rules, scoring, fuzzing, RNG"]
    UNIT --- INT --- E2E
```

## 3. Test Layers & Ownership

| Layer | Scope | Tooling | Target / Bar |
|---|---|---|---|
| **Unit / Pure Engine** | Deck build, shuffle determinism, trump rules, bidding restriction, following suit, trick winner, scoring, projections, state invariants | Vitest | ≥ **90% line/branch coverage** on `packages/game-engine` (`NFR-015`). |
| **Fuzz / Simulation** | Run 1,000+ random legal 2–6 player 10-round matches with seeded RNG asserting invariants after every move | Vitest | Zero thrown errors, zero invariant failures, zero leaked card IDs. |
| **Integration** | REST endpoints, rate limiting, Zod rejection, room lock concurrency, duplicate `commandId`, Postgres snapshot round-trip & hydration | Vitest + Supertest + Socket.IO client + Postgres | All happy + error paths green. |
| **End-to-End (E2E)** | Multi-context real browser tabs playing a match, offline/online drop, manual refresh, mobile viewport (360×844), keyboard-only flow | Playwright | Core critical journeys green across Chromium + WebKit smoke. |
| **Manual / Playtest** | Real friend-group game nights on mixed phones/laptops, Safari iOS app-switch, audio feel, card clarity, parity vs `playlisko.com` | Human testers | Zero S0/S1 bugs; `SM-08 ≥ 4.0/5`. |
| **Security & A11y** | Opponent-hand payload inspection, non-host privilege fuzz, XSS display name, axe-core contrast/ARIA, grayscale suit test | Automated + manual | Security gate pass ([SECURITY_ARCHITECTURE.md](../05-technical-architecture/SECURITY_ARCHITECTURE.md)). |

## 4. Non-Negotiable Testing Principles

1. **Zero fake passes:** A specification existing ≠ tested! In Phase 0, all tests are `NOT EXECUTED`.
2. **Deterministic bugs stay dead:** Every reported gameplay bug becomes a minimal seeded-RNG regression test in `packages/game-engine` before fixing.
3. **Never mock the engine inside server integration tests:** Exercise real `applyCommand` + real `projector` so privacy & rule bugs can't hide behind mocks.

## 5. Dependencies

- [TEST_PLAN.md](TEST_PLAN.md)
- [TEST_CASES.md](TEST_CASES.md)
- [DEFINITION_OF_DONE.md](../06-development/DEFINITION_OF_DONE.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | QA | Initial testing pyramid and QA governance strategy. |
