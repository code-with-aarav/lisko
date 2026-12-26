---
title: "AGENTS.md — AI Coding Agent Operating Rules"
document_id: "LSK-DOC-001"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# AGENTS.md — Lisko

> **Applies to ALL AI coding agents** working in this repository (**Google Antigravity**, **Claude Code**, **OpenAI Codex**, and any similar tool), as well as human contributors.

## Current Project Phase

**PHASE 1 — ACTIVE IMPLEMENTATION.**
Approved 2026-12-26: React 18 + TypeScript + Vite + Tailwind CSS + Node.js/Express + Socket.IO + PostgreSQL (`DEC-010`, `ADR-001`–`009`), code-only 6-letter `A–Z` rooms with no passcode/invite token (`DEC-017`, `DEC-018`, superseding `DEC-005`), working name *Lisko* privately (`DEC-001`), current live PlayLisko baseline only (`DEC-015`), random trump (`DEC-003`), `DEC-004` shared-rank tiebreaker, locked 60 fixed base / 102 max deck (`DEC-012`, `card_inventory_updated_ranges.xlsx`).

> **Canonical Live Specification (`specs/`):** During Phase 1–4, treat the 6 files in [specs/](specs/GAME_RULES.md) (`GAME_RULES.md`, `CARD_CATALOG.md`, `RESOLUTION_AND_EDGE_CASES.md`, `SCORING_SYSTEM.md`, `MULTIPLAYER_AND_STATE_SPEC.md`, `UI_RULE_BINDINGS.md`) as the **canonical live spec** matching implemented code. Full reconciliation/rewrite of legacy `docs/` files is scheduled for Phase 5.

## Mandatory Operating Rules (1–20)

1. **Read before editing:** Read root [README.md](README.md) and the authoritative documentation for your task area before making any changes.
2. **Respect sources of truth:** Follow the authoritative ownership table in [README.md](README.md) (and never duplicate full specifications across files — link instead).
3. **Never invent original Lisko mechanics:** Never fabricate card abilities, counts, scoring formulas, turn orders, tiebreakers, default settings, UI layouts, colors, fonts, or animations for `https://playlisko.com/`.
4. **Separate categories strictly:** Keep `ORIGINAL` (reference product behavior), `PROPOSED` (new private-edition improvements), and `PENDING` (research or decision needed) clearly distinguished.
5. **Rulebook authority:** Treat [specs/](specs/GAME_RULES.md) as the canonical live gameplay/API/UI spec (superseding stale drafts in `docs/02-reverse-engineering/GAME_RULEBOOK.md` and `docs/02-reverse-engineering/CARD_CATALOG.md` until Phase 5 reconciles `docs/`). Never implement unresolved or unverified rules as facts. Follow [RECREATION_POLICY.md](docs/00-project-foundation/RECREATION_POLICY.md) for evidence labels and baseline selection.
6. **Game engine authority:** Treat [docs/05-technical-architecture/GAME_ENGINE_ARCHITECTURE.md](docs/05-technical-architecture/GAME_ENGINE_ARCHITECTURE.md) as the single authority for game-engine design. Never put rule validation or scoring inside frontend components or socket handlers.
7. **Product requirements authority:** Treat [docs/01-product-strategy/PRD.md](docs/01-product-strategy/PRD.md) as the single authority for product requirements.
8. **Scope authority:** Treat [docs/01-product-strategy/PRODUCT_SCOPE.md](docs/01-product-strategy/PRODUCT_SCOPE.md) and [docs/00-project-foundation/RECREATION_POLICY.md](docs/00-project-foundation/RECREATION_POLICY.md) as the authorities for full reference-baseline parity and private-access adaptations. Public matchmaking, public room discovery, public registration, and built-in video/audio chat (`DEC-008`) are excluded.
9. **Protect architecture decisions:** Do not alter approved technical architecture without recording a new/superseding entry in [docs/05-technical-architecture/ARCHITECTURE_DECISION_RECORDS.md](docs/05-technical-architecture/ARCHITECTURE_DECISION_RECORDS.md).
10. **Keep docs synchronized:** Whenever approved behavior, schemas, events, env vars, or workflows change, update the corresponding authoritative doc (and [CHANGELOG.md](CHANGELOG.md) for releases) in the same change.
11. **Unique IDs required:** Assign unique stable IDs (`OBS-*`, `FEAT-*`, `FR-*`, `NFR-*`, `GAME-*`, `US-*`, `AC-*`, `ADR-*`, `TASK-*`, `TC-*`, `RISK-*`, `DEC-*`, `OQ-*`) to every new tracked item and keep traceability links intact.
12. **Acceptance criteria required:** Every implemented feature must map to explicit acceptance criteria in [docs/04-functional-requirements/ACCEPTANCE_CRITERIA.md](docs/04-functional-requirements/ACCEPTANCE_CRITERIA.md).
13. **Test coverage required:** Every important game mechanic, invariant, privacy boundary, and bug fix must have automated tests (deterministic seeded RNG inside `packages/game-engine`).
14. **Evidence honesty:** Never mark `UNVERIFIED`, `PARTIALLY VERIFIED`, or `NOT ACCESSIBLE` functionality as `VERIFIED` without actual dated primary evidence.
15. **Testing honesty:** Never mark untested functionality as `PASS` or `tested`. Report exact commands executed and real results.
16. **Secrets & privacy hygiene:** Never expose, commit, hardcode, or log secrets, credentials, passcodes, invite tokens, session tokens, or hidden player hands/deck order.
17. **Minimal dependencies:** Never introduce unnecessary packages or paid services; check [docs/06-development/DEPENDENCY_MANAGEMENT.md](docs/06-development/DEPENDENCY_MANAGEMENT.md) and [docs/10-legal-compliance/THIRD_PARTY_LICENSES.md](docs/10-legal-compliance/THIRD_PARTY_LICENSES.md) first.
18. **Modular quality:** Maintain clean TypeScript (`strict: true`), pure decoupled `game-engine` (zero framework/I/O/time/random globals), and readable modular code per [docs/06-development/CODING_STANDARDS.md](docs/06-development/CODING_STANDARDS.md).
19. **Follow QA strategy:** Follow [docs/07-quality-assurance/QA_STRATEGY.md](docs/07-quality-assurance/QA_STRATEGY.md) and [docs/06-development/DEFINITION_OF_DONE.md](docs/06-development/DEFINITION_OF_DONE.md) before declaring any task done.
20. **Preserve original gameplay:** Do not alter `ORIGINAL` gameplay unless an explicitly approved improvement in [docs/09-project-management/DECISION_LOG.md](docs/09-project-management/DECISION_LOG.md) authorizes it.

## Stop and Ask for Clarification

If a task depends on an unresolved critical decision — including:
- `OBS-038` (remaining special card pairwise interaction precedence beyond locked Salamander/Komodo/Lizard-Wizard/Anaconda rules)

*(Approved 2026-12-26: `DEC-001`, `DEC-003`, `DEC-004` shared rank, `DEC-006` Supabase DB, `DEC-008` video/audio removed, `DEC-009` Room Challenges screenshot-verified, `DEC-010`, `DEC-012`, `DEC-015`, `DEC-017`, `DEC-018`, `ADR-001`–`ADR-009`.)*

**STOP and ask the user for clarification/approval before implementing.** Do not silently guess and bake assumptions into code.

## Additional References

- Detailed agent playbook: [docs/06-development/AGENT_GUIDELINES.md](docs/06-development/AGENT_GUIDELINES.md)
- Current progress: [docs/09-project-management/TASK_TRACKER.md](docs/09-project-management/TASK_TRACKER.md)
- Documentation audit: [docs/DOCUMENTATION_AUDIT.md](docs/DOCUMENTATION_AUDIT.md)
