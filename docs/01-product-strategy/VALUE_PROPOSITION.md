---
title: "Value Proposition"
document_id: "LSK-DOC-016"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Value Proposition

## 1. Document Purpose

Articulates why our private friend group gains meaningful value from building and maintaining a private Lisko recreation rather than relying solely on `playlisko.com` or generic card-game platforms.

## 2. Value Proposition Statement

> **For** our private group of friends who love Lisko's exact-prediction trick-taking gameplay, **our private Lisko edition** is an invite-only, cross-device web card game **that** faithfully delivers the rules and mischievous special cards of `playlisko.com` **with** seamless reconnection, saved house-rule presets, zero-account guest play, mobile ergonomics, and owned uptime—**unlike** third-party beta websites or generic *Wizard* clones that lack Lisko's special cards and private-group control.

## 3. Value Pillars by Persona

| Stakeholder | Job To Be Done | Why Private Lisko Wins |
|---|---|---|
| **Game Night Host** | Gather 2–6 friends fast and keep the session moving. | One shareable invite link, saved card presets, lock/kick/pause, zero ads or login walls. |
| **Mobile Guest** | Join from a couch phone without installing apps or reading PDFs. | Large tap targets, valid-move glow, instant tap-to-inspect card rules, survives app-switching. |
| **Core Lisko Fan** | Enjoy faithful trick-taking strategy & chaos. | Deterministic engine aligned to verified `GAME_RULEBOOK.md`; optional rule toggles stay transparent. |
| **Owner / Maintainer** | Guarantee game night never breaks due to an external outage. | Self-hosted/owned code, database backups, zero dependency on a beta third-party server. |

## 4. What We Do NOT Compete On

- Global player pool / instant random matchmaking.
- Monetized skins or competitive global ladders.
- Built-in video conferencing (Discord / FaceTime / Meet already do this far better).

## 5. Build vs. Stay-on-Original Check

| Criterion | Stay on `playlisko.com` | Build Private Lisko |
|---|---|---|
| Immediate cost / effort | Zero | High upfront build + low ongoing hosting |
| Control over uptime & rules | None (beta site; features removed — `OBS-021`) | Complete |
| Reconnection & mobile UX | Refresh-to-reconnect (`OBS-023`); mobile unverified | Engineered as core requirement |
| Custom house rules & group stats | Limited to site defaults | Full freedom |
| Special card parity speed | Already live | Phased (Wave 1 → Wave 2 after research) |

**Conclusion:** Worth building **only** because the owner wants long-term ownership, private control, reliability improvements, and a rich learning/portfolio-grade documentation-first build.

## 6. Dependencies

- [PROBLEM_STATEMENT.md](../00-project-foundation/PROBLEM_STATEMENT.md)
- [COMPETITIVE_ANALYSIS.md](COMPETITIVE_ANALYSIS.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial value proposition canvas summary. |
