---
title: "Project Vision"
document_id: "LSK-DOC-006"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Project Vision

> **Authoritative Source:** Single source of truth for **long-term product vision** and strategic direction.

## 1. Document Purpose

Defines where Lisko should be 12–24 months after initial launch so feature prioritization, architecture decisions, and visual design stay aligned with a durable north star.

## 2. Scope

Covers long-term vision, target outcomes, evolution horizons, and explicit anti-goals. Short-term release commitments are owned by [PRODUCT_SCOPE.md](../01-product-strategy/PRODUCT_SCOPE.md) and [PRODUCT_ROADMAP.md](../01-product-strategy/PRODUCT_ROADMAP.md).

## 3. Vision Statement

> *To give our private group of friends the most faithful, reliable, fast, and delightful browser-based Lisko card game experience on any screen—preserving the mischievous charm and strategic prediction gameplay of the original while adding rock-solid multiplayer, clean controls, and rich group history.*

## 4. Strategic Pillars

| Pillar | Long-Term Outcome | Guiding Measure |
|---|---|---|
| **Faithful Core** | Players who know `playlisko.com` immediately recognize the rules, card rhythm, and strategic tension. | Verified parity on every `ORIGINAL` rule in [GAME_RULEBOOK.md](../02-reverse-engineering/GAME_RULEBOOK.md). |
| **Effortless Private Play** | Starting a 2–6 player evening session takes under one minute from invite link to Round 1 on desktop or phone. | Time-to-first-trick & zero setup friction (`SUCCESS_METRICS.md`). |
| **Unbreakable Sessions** | Wi-Fi drops, mobile tab switches, and server restarts do not ruin a 45-minute match. | Reconnection success rate & persistent room state. |
| **Joyful Friend-Group Culture** | Match history, light stats, quick card reactions, and house-rule presets turn games into memorable nights. | Repeat session frequency within the friend group. |
| **Clean, Independent Craft** | 100% original artwork, sound, codebase, and accessible UI built for longevity and easy iteration. | Zero proprietary asset dependencies; maintainable modular engine. |

## 5. Evolution Horizons

```mermaid
flowchart LR
    H0["Horizon 0: Discovery & Baseline Approval\n(Docs + Live Research)"] --> H1["Horizon 1: Core Engine Parity\n(Verified rules, cards, scoring)"]
    H1 --> H2["Horizon 2: Full Gameplay Parity\n(All verified modes and configurations)"]
    H2 --> H3["Horizon 3: Full Experience Parity\n(All baseline screens, social, settings, media)"]
    H3 --> H4["Horizon 4: Private Adaptation & Hardening\n(Invites, security, reliability, QA)"]
```

## 6. Anti-Vision (What We Will Never Become)

- **Not a public social casino or monetized live-service game:** No ads, loot boxes, pay-to-win mechanics, or public global stranger matchmaking unless vision is formally revised.
- **Not a generic unrelated card game:** We will not drift away from Lisko's core exact-prediction trick-taking DNA.
- **Not an over-engineered enterprise platform:** Complexity must serve a small private community, not hypothetical millions of concurrent users.
- **Not a clone copying protected assets:** Original illustrations, branding, and clean code only.

## 7. Dependencies

- [PROJECT_FOUNDATION.md](PROJECT_FOUNDATION.md)
- [PRODUCT_PRINCIPLES.md](PRODUCT_PRINCIPLES.md)
- [VALUE_PROPOSITION.md](../01-product-strategy/VALUE_PROPOSITION.md)

## 8. Open Questions

- `OQ-003`: The owner has selected private access; determine the exact invitation/authorization mechanism under `DEC-005`.
- `OQ-004`: Verify whether voice/video communication exists in the selected reference baseline. Include it if present; do not exclude it solely due to implementation complexity.

## 9. References

- [PRODUCT_ROADMAP.md](../01-product-strategy/PRODUCT_ROADMAP.md)
- [RELEASE_STRATEGY.md](../01-product-strategy/RELEASE_STRATEGY.md)

## 10. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial vision statement and strategic horizons. |
