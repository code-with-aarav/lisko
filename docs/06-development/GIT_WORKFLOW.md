---
title: "Git Workflow"
document_id: "LSK-DOC-074"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Git Workflow

## 1. Document Purpose

Defines lightweight branching, commit formatting, PR review, and tagging conventions suited to a solo owner + occasional friends + AI coding agents.

## 2. Branching Strategy (Simplified GitHub Flow)

- `main`: Always deployable (staging/prod releases tagged from `main`).
- Short-lived feature/fix/docs branches:
  - `docs/<topic>` — documentation updates
  - `feat/TASK-###-<short-slug>` — new features
  - `fix/BUG-###-<short-slug>` — bug fixes
  - `chore/<topic>` — tooling, dependency updates, refactors

No heavy `develop`/`release/*` long-lived branches needed for a small team (`PP-08`).

## 3. Commit Message Convention (Conventional Commits)

Format: `<type>(<scope>): <imperative summary>`

Examples:
- `docs(rules): record live trump-selection verification for OBS-009`
- `feat(engine): implement Classic last-bidder restriction (GAME-007)`
- `fix(reconnect): preserve seat when mobile tab backgrounds`
- `test(engine): add Snake-only trick winner edge test`

## 4. Pull Request & Review Checklist

- Links relevant `TASK-###`, `FR-###`, `BUG-###`, or `OBS-###`.
- CI passes: `typecheck`, `lint`, `test` (and `test:e2e` for UI/multiplayer changes).
- Docs updated if behavior/contracts/env changed.
- No secrets, `.env` files, or unattributed third-party assets.
- Human reviews AI-agent-generated PRs touching security, auth, game rules, or migrations.

## 5. Release Tagging

Tag releases on `main` using SemVer (`v1.0.0`, `v1.1.0`, `v1.1.1`) synchronized with root [CHANGELOG.md](../../CHANGELOG.md).

## 6. Dependencies

- Root [CONTRIBUTING.md](../../CONTRIBUTING.md)
- [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial Git branching and commit conventions. |
