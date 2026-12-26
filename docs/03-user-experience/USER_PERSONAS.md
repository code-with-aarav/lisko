---
title: "User Personas"
document_id: "LSK-DOC-035"
version: "0.1.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# User Personas

## 1. Document Purpose

Defines representative private-group user personas to ground UX decisions, flows, and accessibility requirements. These are **synthetic design personas** (not claims about `playlisko.com` analytics).

## 2. Persona Profiles

### P-01: "Maya" — The Game Night Host
- **Role:** Primary / Organizer (20s–40s, laptop or desktop, often on Discord voice with friends).
- **Goal:** Create a private room, pick Classic or saved chaos preset, paste link in group chat, start in < 60 seconds, finish smoothly.
- **Frustrations:** Friends getting dropped mid-round and needing to restart; explaining card rules repeatedly; random trolls joining unsecured links.
- **Must-Have Features:** One-click copy invite link, room lock/passcode, kick/pause, rematch with same settings, clean scoreboard.

### P-02: "Devon" — The Mobile First-Timer
- **Role:** Primary / Newcomer (joins from phone on couch via WhatsApp/Discord invite link).
- **Goal:** Jump in with zero account creation, learn what cards are legal to play, avoid ruining the game with mis-taps.
- **Frustrations:** Tiny overlapping cards, unclear "why can't I play this card?", forced sign-up forms, losing seat when switching to reply to a text.
- **Must-Have Features:** Guest nickname join, Beginner mode, dimmed illegal cards + tooltip reason, tap-to-preview + confirm play, instant background resume.

### P-03: "Sam" — The Strategic Lisko Regular
- **Role:** Primary / Returning Friend (desktop or tablet, knows `playlisko.com` rules).
- **Goal:** Faithful prediction gameplay, quick snappy pacing, exact scoring transparency, special card variety, friend-group rivalry stats.
- **Frustrations:** Ambiguous rule differences from original, slow unskippable animations, lost match history, missing trick-won counter.
- **Must-Have Features:** Verified original rule parity, crisp `won / bid` badges, round-by-round score breakdown, Wave 1–2 special cards, private leaderboard.

### P-04: "Priya" — The Colorblind / Accessibility-Conscious Player
- **Role:** Primary / Inclusive Design Representative (laptop or iPad).
- **Goal:** Immediately distinguish all 4 suits and active trump without relying solely on red/green hue differences; play comfortably via keyboard or reduced motion.
- **Frustrations:** Red vs Green cards looking identical, flashing animations causing eye fatigue, low-contrast text on dark felt.
- **Must-Have Features:** Distinct geometric suit emblem on every card corner + trump indicator, WCAG AA contrast, `prefers-reduced-motion`, full keyboard focus order.

### P-05: "Alex" — The Owner / Self-Hoster Admin
- **Role:** Administrative User (maintains deployment, backups, access control).
- **Goal:** Keep the private instance running cheaply, securely, and stress-free with minimal maintenance hours.
- **Frustrations:** Silent state bugs, opaque WebSocket crashes, accidental credential leaks, painful DB restores.
- **Must-Have Features:** Clear env config, health check endpoint, structured logs, room-passcode rotation, reliable backup/restore docs.

## 3. Dependencies

- [TARGET_AUDIENCE.md](../00-project-foundation/TARGET_AUDIENCE.md)
- [USER_JOURNEYS.md](USER_JOURNEYS.md)
- [ACCESSIBILITY.md](ACCESSIBILITY.md)

## 4. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial 5 synthetic personas grounded in private-group needs. |
