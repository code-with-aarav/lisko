---
title: "Dependency Management"
document_id: "LSK-DOC-075"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Dependency Management

## 1. Document Purpose

Prevents dependency bloat, supply-chain risk, and license violations (`NFR-019`) by establishing strict approval criteria for adding or updating packages.

## 2. Rules for Adding a New Dependency

Before running `pnpm add <pkg>`, confirm ALL five checks:
1. **Standard library / existing package insufficient?** (Prefer native `crypto`, `structuredClone`, `Intl`, CSS Grid over extra npm libraries.)
2. **Permissive OSI-approved license?** (MIT, Apache-2.0, ISC, BSD-2/3 preferred; **never** add GPL/AGPL/non-commercial without explicit legal review — record in [THIRD_PARTY_LICENSES.md](../10-legal-compliance/THIRD_PARTY_LICENSES.md).)
3. **Actively maintained & reputable?** (Recent releases, TypeScript types, low transitive footprint.)
4. **Minimal bundle impact on `apps/web`?** (Keep gzipped client bundle within `NFR-002` ≤ 250 KB target.)
5. **AI-agent rule:** Agents **must ask** before introducing new runtime dependencies outside the approved stack in [TECH_STACK.md](../05-technical-architecture/TECH_STACK.md).

## 3. Planned Core Dependency Allowlist (Phase 1+ — NOT Installed Yet)

- **Shared:** `zod`
- **Game Engine:** *Zero runtime dependencies* (pure TypeScript + workspace link to `shared`!)
- **Server:** `express`, `socket.io`, `pg`, `drizzle-orm`, `helmet`, `express-rate-limit`, `pino`, `argon2` (or `bcryptjs`), `dotenv`
- **Web:** `vue`, `vue-router`, `pinia`, `socket.io-client`, `lucide-vue-next`, `tailwindcss`
- **Dev/Test:** `typescript`, `vite`, `@vitejs/plugin-vue`, `vitest`, `@playwright/test`, `drizzle-kit`, `eslint`, `prettier`

## 4. Maintenance & Security Auditing

- Commit `pnpm-lock.yaml` strictly; use `pnpm install --frozen-lockfile` in CI/Docker.
- Run `pnpm audit --prod` monthly and before every release tag.
- Batch non-security minor updates quarterly; patch critical CVEs promptly.
- Pin Node.js LTS & PostgreSQL major versions intentionally.

## 5. Dependencies

- [TECH_STACK.md](../05-technical-architecture/TECH_STACK.md)
- [THIRD_PARTY_LICENSES.md](../10-legal-compliance/THIRD_PARTY_LICENSES.md)
- [MAINTENANCE_PLAN.md](../08-deployment-operations/MAINTENANCE_PLAN.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial dependency governance and core allowlist. |
