---
title: "Coding Standards"
document_id: "LSK-DOC-071"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Coding Standards

## 1. Document Purpose

Defines consistent TypeScript, Vue 3, Node.js, SQL, and naming conventions enforced automatically by ESLint/Prettier/TypeScript once implementation begins.

## 2. TypeScript Rules (`strict: true`)

- Enable `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `exactOptionalPropertyTypes` (evaluate ergonomics during bootstrap).
- **Avoid `any`:** Use `unknown` + Zod parsing or explicit discriminated unions.
- **Prefer discriminated unions** for cards, game phases, commands, and `EngineResult<T>`.
- **Zero non-null assertions (`!`)** in game-engine logic — handle missing entries explicitly.
- **Explicit return types** on exported functions across `packages/shared` and `packages/game-engine`.

## 3. Naming Conventions

| Entity | Style | Example |
|---|---|---|
| Files (TS modules) | `camelCase.ts` or `kebab-case.ts` (pick one consistently; recommended `camelCase.ts` for logic, `PascalCase.vue` for SFCs) | `trickResolver.ts`, `PlayingCard.vue` |
| Types / Interfaces / Classes | `PascalCase` | `MatchState`, `CommandAck` |
| Functions / Variables | `camelCase` | `resolveTrick`, `playableCardIds` |
| Constants / Error Codes | `UPPER_SNAKE_CASE` | `MAX_PLAYERS`, `MUST_FOLLOW_SUIT` |
| DB Tables & Columns | `snake_case` | `room_sessions`, `state_version` |
| WS Events | `domain:action` lowercase snake | `game:play_card`, `room:snapshot` |

## 4. Package-Specific Standards

- **`packages/game-engine`:**
  - **Forbidden imports:** `vue`, `express`, `socket.io`, `pg`, `drizzle-orm`, `fs`, `http`, `node:crypto` (pass RNG adapter in!).
  - **Forbidden globals:** `Math.random()`, `Date.now()` (deterministic purity — `PP-10`).
- **`apps/server`:**
  - Validate every incoming body/params/WS payload via Zod before passing inward.
  - Never interpolate strings into SQL.
  - Log with structured Pino objects (`{ roomId, stateVersion, code }`), never raw secrets or player hands.
- **`apps/web`:**
  - `<script setup lang="ts">` exclusively in Vue 3 SFCs.
  - Never use `v-html` on user-controlled strings.
  - Always use `tabular-nums` for scores/bids/timers and `aria-label` on icon-only buttons.

## 5. Comments & Documentation

- Write brief comments explaining **why** (especially referencing rule IDs like `// GAME-007: Classic skips last-bidder restriction in Round 1`), never restating obvious syntax.
- Include `// TODO(OBS-038): ...` when referencing an open parity item (never merge unflagged guesses into prod).

## 6. Dependencies

- [DEVELOPMENT_GUIDELINES.md](DEVELOPMENT_GUIDELINES.md)
- [DEFINITION_OF_DONE.md](DEFINITION_OF_DONE.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial coding, naming, and purity standards. |
