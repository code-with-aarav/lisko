---
title: "Animation Analysis"
document_id: "LSK-DOC-030"
version: "0.2.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Animation Analysis

## 1. Document Purpose

Documents animation observations on `playlisko.com` (currently uninspected) and defines the **proposed** animation catalog and performance/accessibility principles for our independent implementation.

## 2. Original Product Animations (`NOT ACCESSIBLE`)

| Animation Event | Observed Behavior on `playlisko.com` | Status |
|---|---|---|
| Card deal fan-in | Unknown timing, easing, stagger (`OBS-030`). | NOT ACCESSIBLE |
| Hand hover / card play flight | Unknown arc/rotation/speed (`OBS-030`). | NOT ACCESSIBLE |
| Trick pile sweep to winner | Unknown pause duration before clear (`OBS-030`). | NOT ACCESSIBLE |
| Special card effects (Anaconda hide/reveal, Hedgehog destroy, Lizard Wizard flip, Raccoon steal, Egg hatch, Salamander cancel, Blizzard shuffle) | Exact animations uninspected (`OBS-014`, `OBS-030`). | NOT ACCESSIBLE |
| Trump selection reveal | Random trump color display uninspected (`OBS-009`, `DEC-003`). | NOT ACCESSIBLE |
| Reaction pop-ups | Reactions exist (`OBS-020`); exact motion uninspected. | NOT ACCESSIBLE |
| Game Over podium reveal | Top-3 screen exists (`OBS-019`); confetti/motion uninspected. | NOT ACCESSIBLE |

## 3. Proposed Motion Principles (Independent Design)

1. **Purposeful, brisk, never blocking:** Animations clarify state transitions (who played what, who won the pile) without slowing down experienced players.
2. **GPU-friendly only:** Animate `transform` and `opacity` — avoid animating layout properties (`top`, `left`, `width`, `height`) to keep mobile browsers smooth.
3. **Server-decoupled playback queue:** Engine sends discrete `DomainEvent[]`; client animates sequentially with bounded max durations while allowing instant snap-forward after tab refocus or reconnect.
4. **Accessible reduced motion:** Strictly respect `@media (prefers-reduced-motion: reduce)` and an in-app toggle — replacing flights/shakes with instant fades or subtle highlights.

## 4. Proposed MVP Animation Budget (Provisional Targets)

| Interaction | Motion Type | Provisional Duration | Reduced-Motion Fallback |
|---|---|---|---|
| Card deal (per card stagger) | Subtle fade + slide from center | 150 ms (30–40 ms stagger) | Instant render with 80 ms fade |
| Hand card hover / focus | Lift `translateY(-8px)` + shadow | 120 ms ease-out | Border highlight only |
| Play card to center pile | Arc/translate to table slot | 220 ms cubic-bezier | 100 ms opacity fade |
| Illegal move attempt | Horizontal micro-shake | 180 ms | Brief red ring + text hint |
| Trick winner pause + sweep | Highlight winner → sweep pile | 800–1000 ms pause + 300 ms sweep | Highlight badge 800 ms + clear |
| Round score summary | Number tick / fade-in | 250 ms | Instant display |
| Active turn pulse | Gentle ring pulse on current player | 1.8 s infinite subtle | Static highlight ring |

## 5. Dependencies

- [UI_UX_REFERENCE.md](UI_UX_REFERENCE.md)
- [INTERACTION_SPECIFICATIONS.md](../03-user-experience/INTERACTION_SPECIFICATIONS.md)
- [ACCESSIBILITY.md](../03-user-experience/ACCESSIBILITY.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial animation analysis placeholder and proposed motion budget. |
| 0.2.0 | 2026-12-26 | Design | Removed changelog/legacy trump references per `DEC-015` and added Blizzard to special-effect list. |
