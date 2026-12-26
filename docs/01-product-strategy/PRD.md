---
title: "Product Requirements Document (PRD)"
document_id: "LSK-DOC-013"
version: "0.2.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Product Requirements Document (PRD)

> **Authoritative Source:** Product intent and requirements. Functional details remain in `docs/04-functional-requirements/`; final parity boundaries are in [PRODUCT_SCOPE.md](PRODUCT_SCOPE.md).

## 1. Executive summary

Lisko is a private, invite-only, browser-based recreation of PlayLisko. The owner has selected **full fidelity**: the completed product must reproduce all features and behaviors verified in one approved reference baseline, including its game rules, cards, modes, screens, settings, social capabilities, interactions, animations, audio, and responsive experience. The owner has also selected **private access**: only the owner and invited people may use the application. The platform is web.

This is not a requirement to copy proprietary implementation or assets. The recreation will use independent code and original replacement assets while matching observed behavior and experience as closely as possible.

> **Research status:** The reference baseline has not yet been approved and direct live inspection is incomplete. Therefore this PRD defines the target and governance, not a claim that every listed original feature or rule has already been verified. See `RECREATION_POLICY.md` and `ORIGINAL_PRODUCT_ANALYSIS.md`.

## 2. Product objectives

| ID | Objective | Completion evidence |
|---|---|---|
| `OBJ-01` | Full parity with the approved PlayLisko baseline. | Every baseline observation maps to a feature, requirement, test, and acceptance result. |
| `OBJ-02` | Restrict access to the owner and invited people. | Unauthorized users cannot discover, enter, or enumerate the app/rooms. |
| `OBJ-03` | Preserve game integrity. | Server-authoritative rules, deterministic tests, and no hidden-hand leakage. |
| `OBJ-04` | Reproduce the original experience across supported web viewports. | Screen-by-screen visual and interaction comparison. |
| `OBJ-05` | Deliver reliable multiplayer sessions. | Reconnection, persistence, and recovery tests pass. |
| `OBJ-06` | Maintain an independent, maintainable implementation. | Original assets/code, documented architecture, dependency and IP review. |

## 3. Product principles

1. **Parity before invention:** Do not add, remove, or alter original behavior based on assumptions.
2. **Private by design:** The access model is private; it does not reduce game or feature fidelity.
3. **Evidence-led:** Distinguish current-baseline facts, inference, and pending live checks (`DEC-015` — current live PlayLisko only).
4. **Complete final target, staged delivery:** Incremental builds are allowed; the finished recreation is not complete until all in-baseline features pass parity checks.
5. **Independent implementation:** Do not copy proprietary source code, private APIs, or protected media assets.
6. **Explicit improvements:** New reliability or usability enhancements must be labeled `IMPROVEMENT` and must not silently change original gameplay.

## 4. Users and access

Primary users are the owner and invited friends. The application must support the original baseline's player roles and multiplayer capacity, subject to private access. The precise authorization mechanism (global gate, allowlist, account invitation, room token, or combination) remains pending under `DEC-005` / `OQ-008`.

## 5. Product requirements

### 5.1 Mandatory final-parity requirements

The following are mandatory at final completion when verified in the approved reference baseline:

| PRD ID | Requirement | Traceability |
|---|---|---|
| `PRD-001` | Reproduce all original game modes and their configuration behavior. | `FEAT-*`, `GAME-*`, `OBS-*` |
| `PRD-002` | Reproduce the complete original card catalogue, card counts, effects, targeting, timing, and interaction precedence. | `CARD-*`, `GAME-*`, `OBS-*` |
| `PRD-003` | Reproduce bidding/prediction, turn order, legal plays, trick resolution, round lifecycle, scoring, tie-breakers, and match completion. | `GAME-*`, `FR-*`, `AC-*` |
| `PRD-004` | Reproduce all original screens, navigation, room/lobby flows, host controls, settings, and result views. | `SCR-*`, `FR-*`, `AC-*` |
| `PRD-005` | Reproduce baseline multiplayer and social features, including chat/reactions/voice/video only where present in the selected baseline. | `FEAT-*`, `OBS-*`, `FR-*` |
| `PRD-006` | Reproduce baseline account, profile, progression, statistics, leaderboard, tutorial, practice, spectator, cosmetic, and history features where present. | `FEAT-*`, `OBS-*`, `FR-*` |
| `PRD-007` | Match baseline interaction behavior, animation, sound, visual hierarchy, responsive layouts, and settings. | `SCR-*`, `AST-*`, `OBS-*` |
| `PRD-008` | Restrict all app access to explicitly invited users; no public matchmaking or room directory. | `DEC-014`, `FR-*`, `AC-*` |
| `PRD-009` | Protect private data, invite credentials, player hands, deck order, and room state. | `NFR-*`, `SECURITY_ARCHITECTURE.md` |
| `PRD-010` | Provide reliable reconnect, recovery, persistence, and idempotent actions without changing original game rules. | `FR-*`, `NFR-*`, `AC-*` |

### 5.2 Private-edition adaptations

These requirements are adaptations, not claims about original PlayLisko behavior:

- Private invitation and authorization gate.
- No public matchmaking, open room directory, or public user discovery.
- Public/global social or ranking surfaces, if any, become private-group equivalents or are omitted if they inherently require public participation.
- Operational reliability, privacy, and security improvements needed for a private hosted web application.

### 5.3 Optional improvements

Features not present in the selected baseline may be considered separately, but must be labeled `IMPROVEMENT`, assigned a separate feature ID, and must not delay or distort parity work. Examples may include enhanced reconnection UX, extra accessibility options, private house-rule presets, or replay tools if not original.

## 6. Release and milestone policy

There is no reduced-feature product definition that supersedes full parity. The project may deliver internal increments for validation, but:

- `Playable alpha` means a subset is usable; it does not mean parity is complete.
- `Feature-complete beta` means all baseline capabilities are implemented, with remaining QA and polish tracked.
- `Parity release` means every in-scope baseline feature has passed its acceptance and regression tests, and the private-access constraints pass security tests.

The actual milestone ordering is maintained in `IMPLEMENTATION_PLAN.md`, `TASK_BREAKDOWN.md`, and `MILESTONES.md` after research is complete.

## 7. Acceptance and traceability

Every verified baseline observation must map to:

`OBS/SCR/CARD → FEAT → PRD/FR → USER STORY → ACCEPTANCE CRITERION → TEST CASE → IMPLEMENTATION TASK`.

A baseline feature cannot be marked complete based only on a plausible implementation. It requires comparison evidence and passing tests. Unverified baseline areas remain blockers for a final parity claim.

## 8. Open questions

- ~~Select the exact reference baseline (current live version or a named historical release/date).~~ *(Approved 2026-12-26 — `DEC-015`: current live PlayLisko only.)*
- Resolve trump selection, solo-correct bonus, deck exhaustion, final tie-breaker, turn direction, and special-card precedence through direct evidence.
- Confirm all modes, social/communication features, profile/progression systems, and settings present in the chosen baseline.
- Approve the exact private-access mechanism.
- Approve the technical stack and hosting model after feature requirements are known.

## 9. Revision history

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial reduced MVP/post-MVP PRD. |
| 0.2.0 | 2026-12-25 | Product | Reframed PRD around full reference-baseline parity with private access; removed arbitrary feature deferrals from the product target. |
