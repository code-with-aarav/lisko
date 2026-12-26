---
title: "AI Coding Agent Guidelines"
document_id: "LSK-DOC-069"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# AI Coding Agent Guidelines

## 1. Document Purpose

Operational playbook for AI coding agents (**Google Antigravity**, **Claude Code**, **OpenAI Codex**) working inside this repository during Phase 1+ implementation. Complements the concise mandatory rules in root [AGENTS.md](../../AGENTS.md).

## 2. Reading Order Before Starting Any Task

1. Read root [AGENTS.md](../../AGENTS.md) and [README.md](../../README.md).
2. Read the task entry in [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md) and current status in [TASK_TRACKER.md](../09-project-management/TASK_TRACKER.md).
3. Consult **authoritative sources of truth** for the domain touched:
   - Rules/Cards → [GAME_RULEBOOK.md](../02-reverse-engineering/GAME_RULEBOOK.md), [CARD_CATALOG.md](../02-reverse-engineering/CARD_CATALOG.md)
   - Engine design → [GAME_ENGINE_ARCHITECTURE.md](../05-technical-architecture/GAME_ENGINE_ARCHITECTURE.md)
   - API/WS contracts → [API_SPECIFICATION.md](../05-technical-architecture/API_SPECIFICATION.md), [WEBSOCKET_EVENTS.md](../05-technical-architecture/WEBSOCKET_EVENTS.md)
   - UI/UX → [SCREEN_SPECIFICATIONS.md](../03-user-experience/SCREEN_SPECIFICATIONS.md), [DESIGN_SYSTEM.md](../03-user-experience/DESIGN_SYSTEM.md)
   - Testing → [TEST_PLAN.md](../07-quality-assurance/TEST_PLAN.md), [ACCEPTANCE_CRITERIA.md](../04-functional-requirements/ACCEPTANCE_CRITERIA.md)

## 3. Mandatory Stop-and-Ask Triggers

Agents **MUST pause and ask the human** instead of guessing when:
- A task touches an `UNVERIFIED`, `PENDING`, or `CONFLICT` rule (e.g., `OBS-009` trump rule, `OBS-038` special card precedence, `OBS-040` bonus formula).
- An ADR referenced by the task is still `PROPOSED` rather than `ACCEPTED`.
- A requested feature falls outside [PRODUCT_SCOPE.md](../01-product-strategy/PRODUCT_SCOPE.md).
- A change would alter `ORIGINAL` gameplay behavior.
- A new paid service, secret, database migration destructively dropping data, or major dependency is needed.

## 4. Safe Agent Workflow Loop

```mermaid
flowchart LR
    R["1. Read Task + Authority Docs"] --> P["2. Check Open Questions / ADRs"]
    P --> I["3. Implement Minimal Cohesive Change"]
    I --> T["4. Write/Run Tests + Typecheck + Lint"]
    T --> D["5. Update Affected Docs & TASK_TRACKER"]
    D --> S["6. Summarize Truthfully\n(Never claim untested = tested!)"]
```

## 5. Multi-Agent Coordination Conventions

- **Respect package ownership:** Engine tasks edit `packages/game-engine` + `packages/shared` only; UI tasks edit `apps/web` only; keep contracts in `packages/shared`.
- **Small focused diffs:** One `TASK-###` per branch/PR whenever practical.
- **No fabricated verification:** Always report exact commands run and actual outcomes; if a browser/DB/device wasn't tested, state that explicitly.
- **No silent cleanup of unrelated files:** Leave existing unrelated docs/code untouched.

## 6. Dependencies

- Root [AGENTS.md](../../AGENTS.md)
- [DEVELOPMENT_GUIDELINES.md](DEVELOPMENT_GUIDELINES.md)
- [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial operational guide for Antigravity, Claude Code, and Codex. |
