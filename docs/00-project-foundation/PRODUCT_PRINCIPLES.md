---
title: "Product Principles"
document_id: "LSK-DOC-010"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Product Principles

## 1. Document Purpose

Establishes non-negotiable decision principles that guide trade-offs across gameplay rules, UX, security, architecture, and prioritization.

## 2. Core Principles

| ID | Principle | Operational Meaning | Anti-Pattern to Avoid |
|---|---|---|---|
| **PP-01** | **Original Gameplay First** | When replicating `ORIGINAL` rules, fidelity beats clever redesigns. Proposed tweaks must be opt-in toggles, never silent defaults. | Silently altering scoring, following-suit, or card precedence. |
| **PP-02** | **Honest About Uncertainty** | Never invent unverified original behavior; flag gaps openly and block rule implementation until resolved or explicitly decided. | Guessing card tie-break rules and labeling them "exact original". |
| **PP-03** | **Server Is the Only Referee** | Clients render state and send intents; only the server shuffles decks, validates moves, filters private hands, and computes scores. | Client-side validation trusted by server, or broadcasting opponents' hands. |
| **PP-04** | **Private by Default** | Rooms, stats, and player lists are never publicly indexed or open to uninvited traffic. Collect minimal personal data. | Open room directory, mandatory email sign-up for casual guests, tracking pixels. |
| **PP-05** | **Frictionless Game Night** | Optimize for "link → sit down → play" in seconds, especially on phones, while supporting optional profiles for returning friends. | Mandatory onboarding wizards or password resets mid-game-night. |
| **PP-06** | **Resilience Over Spectacle** | Reconnection, duplicate-click safety, and state recovery always outrank fancy visual effects or experimental video chat. | Dropping an entire match when one player switches apps on iOS. |
| **PP-07** | **Clarity Without Clutter** | Every card's suit, value, special icon, and playability should be readable at a glance (including colorblind-safe symbols). | Color-only suits or buried tooltips requiring a wiki during a timed turn. |
| **PP-08** | **Proportional Engineering** | Choose boring, well-supported, low-cost tools suited for 2–6 players per room and small private usage. | Microservices, Kubernetes, or complex distributed event buses for a friends' card game. |
| **PP-09** | **Clean Independent IP** | All code, illustrations, icons, copy, and sound effects are independently created or permissively licensed. | Scraping sprites, copying `playlisko.com` CSS/JS, or reusing branded artwork. |
| **PP-10** | **Testable Determinism** | The core game engine must be pure, seeded-RNG testable, and decoupled from network/UI frameworks. | Putting rule logic inside Vue components or Socket.IO event handlers. |

## 3. Principle Precedence

When principles conflict, resolve in this order:
1. Security, privacy & IP (`PP-03`, `PP-04`, `PP-09`)
2. Gameplay correctness & honesty (`PP-01`, `PP-02`, `PP-10`)
3. Reliability & accessibility (`PP-06`, `PP-07`)
4. Speed & simplicity (`PP-05`, `PP-08`)

## 4. Dependencies

- [PROJECT_FOUNDATION.md](PROJECT_FOUNDATION.md)
- [CODING_STANDARDS.md](../06-development/CODING_STANDARDS.md)
- [SECURITY_ARCHITECTURE.md](../05-technical-architecture/SECURITY_ARCHITECTURE.md)

## 5. References

- Root [AGENTS.md](../../AGENTS.md)
- [ARCHITECTURE_DECISION_RECORDS.md](../05-technical-architecture/ARCHITECTURE_DECISION_RECORDS.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial product principles established. |
