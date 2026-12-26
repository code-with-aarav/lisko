---
title: "Target Audience"
document_id: "LSK-DOC-009"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Target Audience

## 1. Document Purpose

Defines who the private Lisko application serves, distinguishing primary, secondary, and administrative user segments so UX, access control, and performance stay focused.

## 2. Primary Users

| Segment | Description | Typical Device | Key Needs |
|---|---|---|---|
| **Invited Friend — Regular** | Friends who already know Lisko or trick-taking games (Wizard, Oh Hell!) and play recurring nights (2–6 players). | Laptop, Desktop, Tablet | Fast entry, faithful rules, special card variety, smooth animations, match stats, rematch button. |
| **Invited Friend — Newcomer** | Guests invited to a game night with little or no prior knowledge of Lisko or its special cards. | Phone or Laptop | Zero-signup guest join, Beginner mode, clear valid-move highlighting, instant card-ability tooltips. |
| **Room Host** | Player organizing the session (often the owner or a trusted friend). | Desktop or Laptop | Invite link/code sharing, mode & special-card presets, kick/lock/pause controls, turn timer toggle. |

## 3. Secondary Users

| Segment | Description | Key Needs |
|---|---|---|
| **Solo Learner / Practice Player** | An invited friend practicing rules or special cards before a live group session (`OBS-016` inspiration). | Short solo match against AI bots (post-MVP). |
| **Spectator** | A friend joining late or hanging out while 6 seats are full (max 6 active players — `OBS-002`). | Read-only table view without seeing hidden hands (post-MVP). |

## 4. Administrative Users

| Segment | Description | Key Needs |
|---|---|---|
| **Application Owner / Admin** | Self-hoster / maintainer managing invites, backups, server health, bug fixes, and private access controls. | Invite allowlist/passcode rotation, basic health dashboard, structured error logs, easy rollback & backup recovery. |

## 5. Non-Target Users (Explicit Exclusions)

- General public seeking random stranger matchmaking.
- Competitive esports / cash-tournament players needing anti-collusion auditing.
- Users looking for paid cosmetic marketplaces or ad-supported casual portals.
- Very large party groups (> 6 concurrent active players in a single standard match; requires house-rule redesign — out of scope).

## 6. Device & Environment Profile

- **Primary browsers:** Modern Chromium (Chrome, Edge), Firefox, and Safari (desktop + iOS/iPadOS).
- **Network conditions:** Home Wi-Fi, occasional mobile 4G/5G switching, background tab suspension on iOS/Android.
- **Scale envelope:** Small private community (~5–30 invited friends total; 1–3 simultaneous rooms, 2–6 players each — see [NON_FUNCTIONAL_REQUIREMENTS.md](../04-functional-requirements/NON_FUNCTIONAL_REQUIREMENTS.md)).

## 7. Dependencies

- [PROBLEM_STATEMENT.md](PROBLEM_STATEMENT.md)
- [USER_PERSONAS.md](../03-user-experience/USER_PERSONAS.md)

## 8. Open Questions

- `OQ-006`: Estimate exact expected headcount (invited friends & max simultaneous rooms) to finalize hosting tier in [HOSTING_INFRASTRUCTURE.md](../08-deployment-operations/HOSTING_INFRASTRUCTURE.md).

## 9. References

- [PRODUCT_SCOPE.md](../01-product-strategy/PRODUCT_SCOPE.md)
- [AUTHENTICATION_AUTHORIZATION.md](../05-technical-architecture/AUTHENTICATION_AUTHORIZATION.md)

## 10. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial target audience segmentation. |
