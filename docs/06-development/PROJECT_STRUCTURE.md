---
title: "Project Structure (Target Repository Layout)"
document_id: "LSK-DOC-072"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Project Structure (Target Repository Layout)

## 1. Document Purpose

Maps the **current Phase 0 documentation-only layout** and the **planned Phase 1+ monorepo layout** so humans and AI agents place new files cleanly.

## 2. Current Layout (Phase 0 — Active Today)

```text
./ (workspace root; prompt refers to as lisko/)
├── AGENTS.md
├── README.md
├── CHANGELOG.md
├── CONTRIBUTING.md
└── docs/
    ├── DOCUMENTATION_AUDIT.md
    ├── 00-project-foundation/     (8 docs)
    ├── 01-product-strategy/       (8 docs)
    ├── 02-reverse-engineering/    (14 docs)
    ├── 03-user-experience/        (7 docs)
    ├── 04-functional-requirements/(13 docs)
    ├── 05-technical-architecture/ (14 docs)
    ├── 06-development/            (10 docs)
    ├── 07-quality-assurance/      (7 docs)
    ├── 08-deployment-operations/  (6 docs)
    ├── 09-project-management/     (4 docs)
    └── 10-legal-compliance/       (4 docs)
```

## 3. Target Layout (Phase 1+ — Planned, Do NOT Create Yet!)

```text
./
├── AGENTS.md, README.md, CHANGELOG.md, CONTRIBUTING.md
├── package.json              # Workspace root scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .env.example              # Placeholder env keys ONLY (never real secrets)
├── .gitignore
├── Dockerfile                # Multi-stage single-service prod build
├── docker-compose.yml        # Local PostgreSQL dev service
├── docs/                     # Complete documentation tree (unchanged!)
├── packages/
│   ├── shared/               # Zod schemas, DTOs, card IDs, error codes, constants
│   └── game-engine/          # Pure deterministic rules engine + Vitest unit tests
├── apps/
│   ├── server/               # Express + Socket.IO + Room Actor + Drizzle migrations + tests
│   └── web/                  # Vue 3 + Vite + Pinia + Tailwind + original assets
└── tests/
    └── e2e/                  # Playwright multi-context & responsive specs
```

## 4. Placement Rules

- Shared types or Zod schemas used by ≥ 2 packages → `packages/shared`.
- Pure card/trick/scoring/FSM logic → `packages/game-engine`.
- HTTP routes, sockets, timers, DB queries → `apps/server`.
- UI components, styles, audio, animations → `apps/web`.
- Never place generated secrets, screenshots with real player emails, or `node_modules` in git.

## 5. Dependencies

- [SYSTEM_ARCHITECTURE.md](../05-technical-architecture/SYSTEM_ARCHITECTURE.md)
- [GAME_ENGINE_ARCHITECTURE.md](../05-technical-architecture/GAME_ENGINE_ARCHITECTURE.md)
- [FRONTEND_ARCHITECTURE.md](../05-technical-architecture/FRONTEND_ARCHITECTURE.md)
- [BACKEND_ARCHITECTURE.md](../05-technical-architecture/BACKEND_ARCHITECTURE.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial Phase 0 current tree and planned Phase 1+ monorepo layout. |
