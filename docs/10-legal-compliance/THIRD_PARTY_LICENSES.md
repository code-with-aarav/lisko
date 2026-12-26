---
title: "Third-Party Licenses"
document_id: "LSK-DOC-099"
version: "0.1.0"
status: "DRAFT"
owner: "Legal"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Third-Party Licenses

## 1. Document Purpose

Tracks license compliance for all planned open-source packages, fonts, icons, and audio assets. **Zero dependencies are installed during Phase 0; exact versions and licenses must be verified automatically (`pnpm licenses list`) once installed in Phase 1.**

## 2. Acceptable License Policy

- **Preferred (Auto-Approve):** `MIT`, `ISC`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `CC0-1.0`, `OFL-1.1` (fonts).
- **Requires Explicit Review:** `MPL-2.0`, `LGPL-*`, `CC-BY-*` (needs attribution text).
- **Blocked Without Legal Approval:** `GPL-*`, `AGPL-*`, `SSPL`, non-commercial (`NC`), or unlicensed/unknown assets.

## 3. Planned Dependency License Inventory (To Verify on Install!)

| Package / Asset | Intended Use | Expected License *(Verify!)* | Installed? | Verified Date |
|---|---|---|---|---|
| `vue`, `vue-router`, `pinia` | Web UI framework & state | MIT | No (Phase 0) | Pending |
| `vite`, `@vitejs/plugin-vue` | Build tooling | MIT | No (Phase 0) | Pending |
| `tailwindcss` | Styling | MIT | No (Phase 0) | Pending |
| `socket.io`, `socket.io-client` | Real-time transport | MIT | No (Phase 0) | Pending |
| `express`, `helmet`, `express-rate-limit` | HTTP server & security | MIT | No (Phase 0) | Pending |
| `zod` | Schema validation | MIT | No (Phase 0) | Pending |
| `pg`, `drizzle-orm`, `drizzle-kit` | Database & migrations | MIT / Apache-2.0 *(verify exact)* | No (Phase 0) | Pending |
| `pino` | Structured logging | MIT | No (Phase 0) | Pending |
| `argon2` or `bcryptjs` | Passcode hashing | MIT | No (Phase 0) | Pending |
| `lucide-vue-next` | UI icons | ISC | No (Phase 0) | Pending |
| `typescript`, `vitest`, `@playwright/test`, `eslint`, `prettier` | Dev / test tooling | Apache-2.0 / MIT | No (Phase 0) | Pending |
| Self-hosted fonts (e.g., Inter / Plus Jakarta Sans via `@fontsource`) | Typography | OFL-1.1 *(verify exact font!)* | No (Phase 0) | Pending |
| Original artwork / SFX | Cards, logo, sounds | Owned / CC0 (TBD) | No (Phase 0) | Pending |

## 4. Verification Process (Phase 1+)

1. Run `pnpm licenses list --json` in CI before each release tag.
2. Confirm zero blocked/copyleft licenses in production bundle.
3. Preserve any required copyright/attribution notices (e.g., `OFL`, `CC-BY`) in an in-app *About / Licenses* drawer and/or `NOTICE` file.

## 5. Dependencies

- [DEPENDENCY_MANAGEMENT.md](../06-development/DEPENDENCY_MANAGEMENT.md)
- [ASSET_INVENTORY.md](../02-reverse-engineering/ASSET_INVENTORY.md)
- [INTELLECTUAL_PROPERTY.md](INTELLECTUAL_PROPERTY.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Legal | Initial license policy and planned Phase 1 verification table. |
