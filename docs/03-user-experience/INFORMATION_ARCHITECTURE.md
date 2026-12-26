---
title: "Information Architecture"
document_id: "LSK-DOC-037"
version: "0.1.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Information Architecture

## 1. Document Purpose

Defines the route hierarchy, global navigation, drawer/modal taxonomy, and information priority for the **proposed** private Lisko web application.

## 2. Sitemap & Route Structure

```mermaid
flowchart TD
    Root["/ (Home / Private Gate)"] --> Create["/create (Create Room\nor opens modal from Home)"]
    Root --> Join["/join/:code (Direct Invite Join)"]
    Root --> Rules["/rules (Full Rules & Card Encyclopedia)"]
    Root --> History["/history (Group Stats & Matches — v1.3)"]
    Root --> Account["/profile (Optional Friend Account — v1.3)"]
    Root --> Practice["/practice (Solo AI — v2.0)"]
    Create --> Room["/room/:code"]
    Join --> Room
    Room --> Lobby["State: Lobby"]
    Room --> Match["State: Active Match"]
    Room --> Results["State: Results / Podium"]
```

## 3. Navigation Rules

- **Minimal top-level nav** (keeps focus on getting into a game):
  - Home (`/`)
  - Rules (`/rules`)
  - Stats / History (`/history`, hidden or gated until v1.3)
  - Settings icon (global audio, reduced motion, contrast, confirm-on-tap)
- **Inside Active Match (`/room/:code`):** Full-focus table canvas — **no heavy website header or footer**. Compact corner HUD strip holds only:
  - Room Code / Connection Dot
  - Round `x / 10` & Active Trump Pill (color + emblem + text label!)
  - Quick Drawers: **Rules / Card Ref (`?`)**, **Scoreboard**, **Trick Log**, **Settings / Leave**
  - Host-only menu (Lock, Pause, Kick, Abort Match)

## 4. Information Hierarchy Inside Active Table

| Priority Tier | Always Visible on Table | Accessible via One Tap/Click Drawer |
|---|---|---|
| **P0 — Action Critical** | Own hand cards (playable vs dimmed), active turn indicator, active trump color + emblem, led suit indicator, current pile cards, own `won / bid` | — |
| **P1 — Strategic Context** | Every opponent's name, connection dot, hand count, `won / bid`, cumulative score, round number `x/10` | Last trick winner / full trick history |
| **P2 — Reference & Social** | Quick reaction trigger (v1.1), subtle toast feedback | Full rules, enabled special-card reference, full round-by-round score matrix, private room chat (v1.3) |
| **P3 — Admin / Rare** | Reconnection warning banner (only when disconnected) | Host controls, sound mixer, reduced motion, leave room |

## 5. URL & Privacy Safety

- Secret invite tokens should live in URL fragment or short-lived query stripped cleanly into `sessionStorage` / `HttpOnly` cookie after handshake so invite tokens are less likely to leak in browser history screenshots or referrer headers (`Referrer-Policy: no-referrer`).

## 6. Dependencies

- [SCREEN_SPECIFICATIONS.md](SCREEN_SPECIFICATIONS.md)
- [AUTHENTICATION_AUTHORIZATION.md](../05-technical-architecture/AUTHENTICATION_AUTHORIZATION.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial route map, HUD hierarchy, and privacy-safe URL strategy. |
