---
title: "Asset Inventory"
document_id: "LSK-DOC-029"
version: "0.1.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Asset Inventory

## 1. Document Purpose

Tracks (a) proprietary reference assets observed/implied on `playlisko.com` (strictly **do not copy**) and (b) the complete list of **original assets required** for our independent implementation.

## 2. Reference Product Assets (DO NOT REUSE — `CON-001`)

| Asset Category | Known Context on `playlisko.com` | Inspection Status | Reuse Policy |
|---|---|---|---|
| **Logo / Wordmark / Favicon** | Lisko brand identity (`OBS-001`) | NOT ACCESSIBLE | **PROHIBITED** — create original logo & favicon. |
| **Card Artwork (Base + 18 Specials)** | Illustrated by Salla Nevala (`OBS-003`), plus unlockable skins (Squirrel, Raccoon, Lizard Wizard — `OBS-022`). | NOT ACCESSIBLE | **PROHIBITED** — commission, generate, or design 100% original art/SVGs. |
| **Table Backgrounds & UI Icons** | Unknown exact textures/SVGs (`OBS-027`). | NOT ACCESSIBLE | **PROHIBITED** — use original CSS/SVG or MIT/ISC icons (e.g., Lucide). |
| **Audio / SFX** | Uninspected (`OBS-030`, `OBS-036`). | NOT ACCESSIBLE | **PROHIBITED** — synthesize original Web Audio tones or use CC0/licensed SFX. |

## 3. Original Assets Required for Private Lisko

### 3.1 MVP (Release 1.0)

| Asset ID | Asset Name | Qty | Format Target | Style Notes | Owner | Status |
|---|---|---|---|---|---|---|
| **AST-001** | App Logo & Favicon Set | 1 set | SVG + PNG (32/180/512) | Original minimal geometric reptile/card mark (subject to brand decision `DEC-001`). | Design | Not Started |
| **AST-002** | Suit Emblems (Red, Blue, Green, Yellow) | 4 | Inline SVG | Distinct shapes (not color-only!) for colorblind accessibility. | Design | Not Started |
| **AST-003** | Numbered Lizard Card Frames (1–13 × 4 suits) | 52 variants (templated) | SVG/CSS component | Programmatic template combining suit color, emblem, corner rank, center motif. | Design / Eng | Not Started |
| **AST-004** | Dragon Card Art | 1 (+ tint variants optional) | SVG / WebP | Original illustration clearly distinct from reference art. | Design | Not Started |
| **AST-005** | Snake Card Art | 1 (+ tint variants optional) | SVG / WebP | Original illustration clearly distinct from reference art. | Design | Not Started |
| **AST-006** | Default Card Back | 1 | SVG / CSS pattern | Subtle geometric pattern suitable at small hand-count scales. | Design | Not Started |
| **AST-007** | UI Icon Set | ~30 | Lucide / Heroicons (MIT) | Standard lock, copy, sound, rules, crown, wifi-off, exit, settings icons. | Design | Not Started |
| **AST-008** | Core SFX Pack | 6–8 | Web Audio API synth or CC0 `.ogg`/`.mp3` | Soft card deal, play click, invalid buzz, turn chime, trick win, round score, match fanfare. | Design | Not Started |

### 3.2 Post-MVP (Releases 1.1 – 1.2)

| Asset ID | Asset Name | Qty | Format Target | Status |
|---|---|---|---|---|
| **AST-009** | Wave 1 Special Card Illustrations | 7 | SVG / WebP (optimized < 40 KB each) | Not Started |
| **AST-010** | Wave 2 Special Card Illustrations | 10 | SVG / WebP (optimized < 40 KB each) | Not Started |
| **AST-011** | Reaction Emoji / Sticker Set | 6–8 | Unicode emoji or original SVG | Not Started |
| **AST-012** | Optional Extra Card Backs & Table Themes | 2–3 | CSS / SVG | Not Started |

## 4. Asset Licensing Check

Every external asset added to the repo must have its source, author, and license recorded in [THIRD_PARTY_LICENSES.md](../10-legal-compliance/THIRD_PARTY_LICENSES.md).

## 5. Dependencies

- [INTELLECTUAL_PROPERTY.md](../10-legal-compliance/INTELLECTUAL_PROPERTY.md)
- [CARD_CATALOG.md](CARD_CATALOG.md)
- [DESIGN_SYSTEM.md](../03-user-experience/DESIGN_SYSTEM.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial IP-safe asset inventory distinguishing reference assets (prohibited) from required original assets. |
