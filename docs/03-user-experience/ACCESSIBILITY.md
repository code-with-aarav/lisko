---
title: "Accessibility"
document_id: "LSK-DOC-041"
version: "0.1.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Accessibility

## 1. Document Purpose

Defines accessibility targets and concrete design/engineering checks so our private Lisko edition targets **WCAG 2.1 Level AA** usability across vision, motor, cognitive, and hearing needs.

## 2. Core Accessibility Standards

| Category | Concrete Requirement | Verification Method |
|---|---|---|
| **Color Independence** | Every card suit, trump badge, bid status (`won/bid`), and connection dot pairs **color + distinct icon/shape + text label** (never hue alone). | Grayscale screenshot inspection (`TC-031`). |
| **Color Contrast** | Body text ≥ `4.5:1`; large text (≥ 18px bold / 24px) & UI borders/focus rings ≥ `3:1` against background. | Automated axe/contrast check. |
| **Keyboard Navigation** | Full game playable from Join → Lobby → Bid → Play → Results using **keyboard only** with visible focus ring (`2–3 px` high-contrast outline). | Manual keyboard-only walkthrough. |
| **Screen Reader Semantics** | Hand cards have descriptive `aria-label` (e.g., *"Blue 9 Lizard — playable"*, *"Red 4 Lizard — unplayable, must follow Blue"*). Live region (`aria-live="polite"`) announces turn start, card played, trick winner, and round score without spamming. | NVDA/VoiceOver spot check. |
| **Touch Targets** | Interactive controls ≥ `44 × 44 px` on touch screens; spacing prevents accidental adjacent plays. | Mobile viewport QA. |
| **Motion Sensitivity** | Honors `prefers-reduced-motion: reduce` + in-app toggle; disables flights/shakes/pulses safely. | Browser emulation test. |
| **Audio Independence** | Turn notification, errors, and wins always have clear **visual** indicators — SFX are strictly optional enhancements. | Mute-mode full match test. |
| **Cognitive Clarity** | Short plain-language rule tooltips; no unexplained jargon; bid-restriction button explains *why* it is disabled; optional confirm-before-play prevents mis-clicks. | Newcomer playtest (`P-02`). |
| **Zoom & Reflow** | Layouts remain usable at 200% browser zoom on desktop without clipping controls or horizontal scroll. | Chromium zoom test. |
| **Modal Focus Management** | Focus traps cleanly inside open modals/drawers and restores to triggering element on close. | Playwright + manual test. |

## 3. Screen-Reader Live Region Budget

Use two ARIA live regions:
- `polite`: Turn transitions (*"It is your turn to play"*), trick resolution (*"Maya won the trick with Blue 11"*), player joined/reconnected.
- `assertive`: Only critical errors (*"Connection lost"*, *"Illegal move rejected"*).

## 4. Known Accessibility Challenges & Planned Solutions

- **Fanned overlapping cards:** Use proper DOM reading order (sorted left-to-right), roving `tabindex`, and generous hit targets for the active card while avoiding CSS `clip-path` traps that break screen-reader hitboxes.
- **High-density 10-card mobile hand:** Allow two-row toggle or scrollable strip with card preview magnifying card rank & emblem before playing.

## 5. Dependencies

- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)
- [INTERACTION_SPECIFICATIONS.md](INTERACTION_SPECIFICATIONS.md)
- [RESPONSIVE_BEHAVIOUR.md](../02-reverse-engineering/RESPONSIVE_BEHAVIOUR.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial WCAG 2.1 AA accessibility specification. |
