---
title: "Competitive Analysis"
document_id: "LSK-DOC-017"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Competitive Analysis

## 1. Document Purpose

Benchmarks Lisko (and our private edition) against `playlisko.com` and adjacent online trick-taking/prediction card games to identify best-in-class UX expectations and gaps.

## 2. Comparison Matrix

> [!NOTE]
> Details for third-party alternatives reflect general product positioning; exact current pricing/features of external sites were **not** live-audited in Phase 0 and are marked where verification is needed.

| Product | Core Game | Special / Chaos Cards | Private Invite Rooms | Mobile Web UX | Self-Hosted / Owned | Key Strength | Key Limitation for Our Group |
|---|---|---|---|---|---|---|---|
| **`playlisko.com` (Primary Ref)** | Lisko (2–6p, 10r, exact bid) | 18 indexed animal/special cards (`OBS-014`) | Yes (link rooms, `OBS-018`) | Unverified (`OBS-031`) | No | Canonical Lisko rules & charm | External beta, manual refresh disconnect (`OBS-023`), no owned presets/stats |
| **Wizard Online / Tabletopia / Board Game Arena** | *Wizard* (exact-bid trick-taking) | Wizards & Jesters only (base) | Yes (varies by platform) | Mixed (some require app/paid host) | No | Mature online trick-taking & scoring polish | Lacks Lisko's 18 special cards; BGA requires premium host for some games |
| **Trickster Cards (*Oh Hell!*)** | *Oh Hell!* / *Up and Down the River* | No special cards | Yes | Good | No | Clean casual UI, fast lobbies, reliable reconnect | Standard playing cards only; no Dragons/Snakes/Lisko specials |
| **Custom Discord Activity / Private Clones** | Varies | Varies | Yes | Good | Sometimes | Zero-friction inside Discord voice | Typically lacks full Lisko rule parity or maintained docs |
| **Our Private Lisko Edition** | Faithful Lisko (`ORIGINAL`) | Phased: 0 (default 60) → 18 (102 full) | Yes (invite-only, passcode optional) | First-class target | Yes | Owned, private, resilient, house-rule presets, group stats | Requires build effort & live parity research |

## 3. UX Patterns Worth Borrowing (Ideas, Not Copied Assets)

- **From mature trick-taking sites:** Clear suit-color + unique corner glyph for instant scanning; dimming unplayable cards so players immediately see following-suit obligations; compact trick-history drawer showing who won each pile.
- **From modern private party web apps:** One-tap "Copy Invite Link" button in lobby; avatar/initial circles with crisp online/reconnecting indicators; instant "Play Again (Same Settings)" rematch flow.
- **From `playlisko.com` (`OBS-017`, `OBS-019`, `OBS-020`):** Friendly playful tone (e.g., humorous reconnect copy), top-3 Game Over podium, quick card reactions, and optional compact Beginner mode removing the last-player bid restriction.

## 4. Risks Highlighted by Benchmark

- Generic trick-taking apps feel boring to Lisko fans without special cards → schedule Wave 1 special cards quickly after a rock-solid MVP (`PRODUCT_ROADMAP.md`).
- Over-building social/account chrome slows down casual game nights → keep guest join front and center.

## 5. Dependencies

- [VALUE_PROPOSITION.md](VALUE_PROPOSITION.md)
- [FEATURE_GAP_ANALYSIS.md](../02-reverse-engineering/FEATURE_GAP_ANALYSIS.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial competitive landscape benchmark. |
