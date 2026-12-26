---
title: "Development Guidelines"
document_id: "LSK-DOC-070"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Development Guidelines

## 1. Document Purpose

Establishes day-to-day engineering practices for developing Lisko once Phase 0 documentation is approved. **No application code exists yet.**

## 2. Core Engineering Practices

1. **Pure-First Development:** Build and test domain logic inside `packages/game-engine` with deterministic seeded RNG *before* wiring sockets or UI components.
2. **Contract-First Integration:** Define Zod schemas + TypeScript DTOs in `packages/shared` first so server and client stay compiler-checked.
3. **Minimal, Focused Changes:** Implement only what the active `TASK-###` requires (`YAGNI`). Avoid speculative abstractions for future waves until scheduled.
4. **Defensive Server / Honest Client:** Validate every external REST/WS payload on the server; client validation is UX convenience only.
5. **Reversible Migrations:** Write clean forward SQL migrations; never edit an already-applied migration in shared environments.
6. **Documentation Co-Updates:** Whenever an approved behavior, event payload, env var, or rule changes, update its single authoritative doc in the same PR.

## 3. Feature Flags During Phased Rollout

Keep incomplete or newly researched features behind server-side boolean env flags (default `false` in production):
- `FEATURE_SPECIAL_CARDS_WAVE1`
- `FEATURE_SPECIAL_CARDS_WAVE2`
- `FEATURE_CHAT_ENABLED`
- `FEATURE_REACTIONS_ENABLED`

Client receives active feature flags in `GET /api/v1/rules` / `room:snapshot` so UI never shows broken toggles.

## 4. Local Development Expectations (Planned Scripts)

Root `package.json` (created in `TASK-001`) should expose unified single-command scripts:
- `pnpm dev` — starts `apps/server` + `apps/web` concurrently.
- `pnpm test` — runs Vitest unit/integration tests.
- `pnpm test:e2e` — runs Playwright multi-tab E2E suite.
- `pnpm typecheck` — runs `tsc --noEmit` across all workspaces.
- `pnpm lint` — runs ESLint + Prettier check (plus engine import-boundary rule).
- `pnpm build` — compiles shared, engine, server, and web production bundles.

## 5. Dependencies

- [CODING_STANDARDS.md](CODING_STANDARDS.md)
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)
- [GIT_WORKFLOW.md](GIT_WORKFLOW.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial development practices and planned workspace scripts. |
