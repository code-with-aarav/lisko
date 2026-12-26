---
title: "Project Foundation"
document_id: "LSK-DOC-005"
version: "0.2.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Project Foundation

> **Authoritative Source:** This document is the single source of truth for **project identity**, background metadata, and high-level foundation decisions.

## 1. Document Purpose

This master brief establishes the identity, purpose, boundaries, development philosophy, and current status of the **Lisko** recreation project. Every human contributor and AI coding agent must treat this file as the starting reference for what the project is and is not.

## 2. Scope

Covers project identity, reference product, access model, target platforms, product direction, documentation principles, and baseline constraints. Detailed requirements live in [PRD.md](../01-product-strategy/PRD.md); scope boundaries live in [PRODUCT_SCOPE.md](../01-product-strategy/PRODUCT_SCOPE.md).

## 3. Background

| Attribute | Value | Category |
|---|---|---|
| Project Name | Lisko (working codename; subject to trademark review — see [INTELLECTUAL_PROPERTY.md](../10-legal-compliance/INTELLECTUAL_PROPERTY.md)) | PENDING |
| Product Category | Browser-based real-time multiplayer trick-taking / prediction card game | ORIGINAL / PROPOSED |
| Primary Reference | `https://playlisko.com/` (current live version only — `DEC-015`; created by Murat Kemaldar & Salla Nevala, Berlin 2018–2021) | PARTIALLY VERIFIED (`OBS-001`, `OBS-003`) |
| Product Direction | Full feature and experience parity with one approved PlayLisko reference baseline | APPROVED |
| Target Platforms | Desktop, laptop, tablet, and mobile web browsers | APPROVED |
| Access Model | Private application for owner and invited friends (invitation/room-code access) | APPROVED |
| Development Approach | Documentation-first, AI-agent-ready engineering (Antigravity, Claude Code, OpenAI Codex) | APPROVED |
| Current Phase | Phase 0 — Documentation Foundation & Reverse-Engineering Research | ACTIVE |

## 4. Core Objectives

1. **Gameplay Fidelity:** Preserve the verified core rules, prediction loop, trick-resolution hierarchy, scoring math, and special card behaviors of the original Lisko (`OBS-004`–`OBS-015`), without unintentionally altering gameplay.
2. **Private Access Adaptation:** Restrict the application to the owner and invited people. This changes discovery and authorization, not the original game feature set.
3. **Improved Reliability & Usability:** Strengthen reconnection handling, mobile/tablet responsiveness, room management, error recovery, match statistics, and accessibility without breaking classic mechanics.
4. **Server-Authoritative Integrity:** Design an independent, deterministic, server-authoritative game engine so clients never decide rule validity or scores.
5. **Documentation-First Rigor:** Maintain an explicit, traceable, uncertainty-honest repository before writing application code.

## 5. High-Level Capabilities

Capabilities are summarized here and detailed authoritatively in [PRODUCT_OVERVIEW.md](PRODUCT_OVERVIEW.md) and [FEATURE_CATALOG.md](../01-product-strategy/FEATURE_CATALOG.md):

- Invite-only room creation, configuration, sharing, and lobby readiness.
- Standard 60-card base trick-taking engine (4 colors × 13 numbered Lizards, 4 Dragons, 4 Snakes) with prediction phase (`PARTIALLY VERIFIED`, `OBS-006`).
- Configurable optional special animal cards (**18** total per `card_inventory.xlsx` / `DEC-012` — see [CARD_CATALOG.md](../02-reverse-engineering/CARD_CATALOG.md)).
- All game modes verified in the approved reference baseline (currently indexed candidates include Classic, Beginner, Battle Royale, Candy Mountain, Go Big Or Go Home, and Custom — `OBS-015`, pending direct baseline verification).
- Real-time multiplayer synchronization with graceful disconnection recovery.
- All baseline account, progression, history, statistics, social, practice, and customization capabilities where verified; private-group adaptations are documented separately from original behavior.

## 6. Core Constraints

- **No fabrication of original mechanics:** Public web search indexing provided partial rules evidence, while direct live inspection of `https://playlisko.com/` was blocked because Chrome remote debugging was unavailable (`OBS-026`–`OBS-032`).
- **No application code in Phase 0:** Do not initialize frameworks, install packages, or implement source code until documentation and critical open questions are approved.
- **Independent implementation:** No copying proprietary source code, private APIs, artwork, audio, trademarks, or branding from `playlisko.com`.
- **Lean private infrastructure:** Keep hosting, database, and operational footprint proportionate to a small private friend group.

## 7. Development & Documentation Philosophy

1. **Evidence before specification:** Every original-product claim carries an evidence tag (`VERIFIED`, `PARTIALLY VERIFIED`, `UNVERIFIED`, `NOT ACCESSIBLE`, `NOT APPLICABLE`) and observation ID (`OBS-xxx`).
2. **Separation of concerns:** Clearly distinguish `ORIGINAL`, `PROPOSED`, and `PENDING` items.
3. **Single source of truth:** Reference authoritative files rather than duplicating specifications (see root [README.md](../../README.md)).
4. **Traceability:** Connect `OBS-*` → `FEAT-*` → `FR-*`/`GAME-*` → `US-*` → `AC-*` → `ADR-*` → `TASK-*` → `TC-*`.

## 8. Current Project Status

| Workstream | Status | Blocker / Next Gate |
|---|---|---|
| Documentation Repository | Initial Draft (`v0.1.0`) | Human review & approval |
| Live Browser Reverse Engineering | Blocked (`NOT ACCESSIBLE`) | Requires Chrome remote debugging + manual 2–6 player playtest |
| Product Requirements & Scope | Draft | Confirm MVP special cards, modes, and access auth (`OQ-001`–`OQ-008`) |
| Technical Architecture | Proposed | Human approval of `ADR-001`–`ADR-010` |
| Application Implementation | Not Started | Blocked pending Phase 0 approval gate |

## 9. Dependencies

- [ASSUMPTIONS_CONSTRAINTS.md](ASSUMPTIONS_CONSTRAINTS.md)
- [ORIGINAL_PRODUCT_ANALYSIS.md](../02-reverse-engineering/ORIGINAL_PRODUCT_ANALYSIS.md)
- [INTELLECTUAL_PROPERTY.md](../10-legal-compliance/INTELLECTUAL_PROPERTY.md)

## 10. Open Questions

- `OQ-001`: Final project display name / domain branding after trademark check (`DEC-001`).
- `OQ-002`: Which game modes and special cards are mandatory for MVP v1.0 vs later releases?

## 11. References

- Root [AGENTS.md](../../AGENTS.md)
- [PROJECT_VISION.md](PROJECT_VISION.md)
- [PRODUCT_OVERVIEW.md](PRODUCT_OVERVIEW.md)
- [GLOSSARY.md](GLOSSARY.md)
- Primary Reference Site: `https://playlisko.com/`

## 12. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial documentation foundation created. |
| 0.2.0 | 2026-12-26 | Product | Aligned baseline (`DEC-015`: current live PlayLisko only) and special card count (`18`, `DEC-012`). |
