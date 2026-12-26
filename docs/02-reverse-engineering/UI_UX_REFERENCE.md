---
title: "UI/UX Reference (Original Product)"
document_id: "LSK-DOC-028"
version: "0.2.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# UI/UX Reference (Original Product)

## 1. Document Purpose

Records visual, layout, tone, and usability observations of `https://playlisko.com/` and provides a structured inspection worksheet to complete once direct live browser access is available.

## 2. Live Inspection Status

> [!WARNING]
> **Status: `NOT ACCESSIBLE` (`OBS-026`, `OBS-027`).**
> Direct browser inspection failed due to missing Chrome `DevToolsActivePort`. **No exact hex colors, font families, spacing metrics, shadows, card dimensions, or layout coordinates of `playlisko.com` are recorded or invented here.**

## 3. Indirectly Observed UX Cues (`PARTIALLY VERIFIED`)

| Area | Observed / Indexed Cue | Evidence | Verification Needed |
|---|---|---|---|
| **Brand Tone** | Playful, lighthearted reptile/animal theme (e.g., *"Disconnected. Please refresh to reconnect. It was probably a Raccoon."*, card names like *Lizard Wizard*, *Candy Mountain*). | `OBS-014`, `OBS-015`, `OBS-023` | Inspect full UI copy tone live. |
| **Suit Colors** | Four colors: Red, Blue, Green, Yellow. Exact hex values and colorblind symbols unknown. | `OBS-006` | Capture exact suit legibility & icons live. |
| **Table Chrome** | Random trump indicator per round (`DEC-003`); game mode selector (`OBS-015`). | `OBS-009`, `OBS-015` | Inspect how random trump color is displayed live. |
| **Lobby Friction** | No manual "Ready" button required (`OBS-018`). | `OBS-018` | Confirm host start flow. |
| **Results Display** | Game Over screen shows top 3 scores (`OBS-019`). | `OBS-019` | Inspect layout, podium, rematch button. |
| **Social Affordance** | Reactions to played cards (`OBS-020`); live chat/video availability unverified (`OBS-021`). | `OBS-020`, `OBS-021` | Check exact reaction tray UX and live social features. |
| **Onboarding** | Interactive step-by-step tutorial available on homepage/rules page. | `OBS-017` | Inspect tutorial overlays & callouts. |

## 4. Pending Visual Audit Checklist

Complete when live browser access is restored:
- [ ] Primary/secondary/surface/text background color swatches & contrast check.
- [ ] Display font and body/numeric font pairing.
- [ ] Table seating geometry for 2, 3, 4, 5, and 6 players.
- [ ] Hand fan overlap, hover lift, selected state, and unplayable state styling.
- [ ] Trump badge, round indicator, score/guess badges (`won / bid`), turn indicator.
- [ ] Special card modal templates (choice of 3, suit picker, guess ±1, opponent card target).
- [ ] Hover tooltips vs mobile tap-to-inspect card details.
- [ ] Error banners, disconnect overlays, and toast notifications.

## 5. IP Boundary Reminder

Reference observations inform layout ergonomics and familiarity only; exact artwork, fonts (if commercial), logos, and CSS styles must **not** be copied ([INTELLECTUAL_PROPERTY.md](../10-legal-compliance/INTELLECTUAL_PROPERTY.md)).

## 6. Dependencies

- [ORIGINAL_PRODUCT_ANALYSIS.md](ORIGINAL_PRODUCT_ANALYSIS.md)
- [DESIGN_SYSTEM.md](../03-user-experience/DESIGN_SYSTEM.md)
- [SCREEN_SPECIFICATIONS.md](../03-user-experience/SCREEN_SPECIFICATIONS.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial UI/UX reference placeholder with indexed cues only. |
| 0.2.0 | 2026-12-26 | Design | Removed changelog dates and legacy UI references per `DEC-015`. |
