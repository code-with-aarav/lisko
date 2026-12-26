---
title: "Contributing Guide"
document_id: "LSK-DOC-004"
version: "0.2.0"
status: "ACTIVE"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Contributing to Lisko

Read [AGENTS.md](AGENTS.md) and [README.md](README.md) first.

## Sources of Truth

- Gameplay, card catalog, edge cases, scoring, API/WS contracts, and UI bindings: **`specs/`**.
- Decisions and task status: [DECISION_LOG.md](docs/09-project-management/DECISION_LOG.md) and [TASK_TRACKER.md](docs/09-project-management/TASK_TRACKER.md).
- Never add unapproved mechanics or reintroduce excluded features (`DEC-008` video/audio chat, public room discovery, passcodes/invite tokens).

## Local Development & Verification

1. Copy [.env.example](.env.example) to `apps/server/.env` if connecting Supabase PostgreSQL (omit `DATABASE_URL` for in-memory dev storage).
2. Run `pnpm install` then `pnpm dev` (watches `shared`, `game-engine`, `server`, and `web`).
3. Before opening a PR, all checks must pass:
   - `pnpm typecheck`
   - `pnpm lint`
   - `pnpm build`
   - `pnpm test`
   - `pnpm test:e2e`

## Code & Spec Rules

- Keep `@lisko/game-engine` strictly pure (no React, Express, Socket.IO, `pg`, `Date.now()`, or `Math.random()`).
- Keep validation and scoring server-authoritative inside `packages/game-engine` and `packages/shared` (Zod).
- Update the matching file under `specs/` (and [CHANGELOG.md](CHANGELOG.md) for releases) whenever behavior, schemas, or events change.
- Never commit secrets, `.env` files, or unverified third-party assets.
