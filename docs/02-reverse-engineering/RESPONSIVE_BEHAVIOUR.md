---
title: "Responsive Behaviour"
document_id: "LSK-DOC-031"
version: "0.1.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Responsive Behaviour

## 1. Document Purpose

Documents responsive layout observations of `playlisko.com` (currently blocked) and establishes responsive layout contracts for desktop, laptop, tablet, and mobile browsers.

## 2. Original Product Responsive Status (`NOT ACCESSIBLE`)

Direct multi-viewport inspection (`OBS-031`) was blocked because Chrome remote debugging was unavailable. Complete the audit table below once live access is restored:

| Viewport | Width × Height | Original Status | Questions to Verify Live |
|---|---|---|---|
| Mobile Portrait | 390 × 844 | NOT ACCESSIBLE | Hand scrolling vs overlap? Are 10 cards readable? Does landscape prompt appear? |
| Mobile Landscape | 844 × 390 | NOT ACCESSIBLE | Does vertical height crush central pile vs hand? |
| Tablet Portrait | 768 × 1024 | NOT ACCESSIBLE | Seat positioning for 6 players? Modal width? |
| Laptop | 1280 × 720 | NOT ACCESSIBLE | Does full table fit above the fold without scroll? |
| Desktop | 1440 × 900+ | NOT ACCESSIBLE | Max-width container vs full-bleed felt table? |

## 3. Proposed Responsive Breakpoint Strategy

Standard mobile-first Tailwind-aligned breakpoints (confirm in [DESIGN_SYSTEM.md](../03-user-experience/DESIGN_SYSTEM.md)):

| Tier | Range | Target Devices | Table & Hand Layout Strategy |
|---|---|---|---|
| **Mobile (`xs`/`sm`)** | 320–639 px | Phones (portrait) | Compact top bar; 2–5 opponents arranged in compact horizontal/arc badge strip showing name + `won/bid` + card count; center trick pile scales dynamically; bottom hand uses smart two-row grid or tightly fanned scroll with **first-tap preview / second-tap confirm** (prevent accidental plays). Rules & scoreboard open in bottom-sheet drawers. |
| **Mobile Landscape** | Height < 500 px | Phones (rotated) | Minimal chrome bar; single horizontal hand strip with generous tap height; side-positioned trump/round pill. |
| **Tablet (`md`)** | 640–1023 px | iPad / Android tablets | Semi-oval seating around center pile; comfortable card fan; slide-over side drawer for rules/scores/chat. |
| **Laptop (`lg`)** | 1024–1279 px | 13–14" laptops | Full oval table fitting `100dvh` with **zero vertical page scroll**; fanned 10-card hand unobstructed. |
| **Desktop (`xl`/`2xl`)** | 1280 px+ | Wide monitors | Centered max-table layout with optional collapsible right panel (Scoreboard / Trick Log / Chat). |

## 4. Key Cross-Device Invariants

- Use **`100dvh`** (dynamic viewport height) instead of `100vh` so iOS Safari / Android Chrome address bars never clip the player's hand.
- Respect CSS `env(safe-area-inset-bottom)` / notches on modern phones.
- **No horizontal overflow** at 360 px width on homepage, lobby, results, or modals.
- Minimum interactive touch target **44 × 44 px** for primary controls on touch devices.
- Handle **10+ cards in hand** cleanly (e.g., Round 10 + Armadillo drawing extra cards).

## 5. Dependencies

- [SCREEN_SPECIFICATIONS.md](../03-user-experience/SCREEN_SPECIFICATIONS.md)
- [INTERACTION_SPECIFICATIONS.md](../03-user-experience/INTERACTION_SPECIFICATIONS.md)
- [ACCESSIBILITY.md](../03-user-experience/ACCESSIBILITY.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial responsive audit template and proposed breakpoint architecture. |
