---
title: "Design System"
document_id: "LSK-DOC-039"
version: "0.1.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Design System

## 1. Document Purpose

Defines the **proposed, independent** visual token system (colors, suit accessibility symbols, typography, spacing, card anatomy, elevation, and states) for our private Lisko implementation.

> [!IMPORTANT]
> Because `playlisko.com` visuals could not be inspected (`OBS-027`), **none of the tokens below claim to match the original site's exact colors or fonts**. They form an original, cohesive, WCAG-AA-oriented design system that can be tuned after live visual review.

## 2. Color Tokens (Proposed — Original "Forest Table" Palette)

| Token | Suggested Value | Role | Contrast Notes |
|---|---|---|---|
| `--surface-table` | `#163A2E` | Active felt table backdrop | Deep warm emerald; high contrast for white/cream cards. |
| `--surface-table-elev` | `#1E4D3E` | Subtle table ring / center mat | Soft tonal shift separating pile area. |
| `--surface-app` | `#0F1F1A` | Outer viewport / chrome | Calm framing on wide monitors. |
| `--surface-panel` | `#182B24` | Drawers, lobby cards, modals | Paired with `--text-primary` `#F4F7F5` (ratio > 12:1). |
| `--surface-card` | `#FAF8F2` | Card face background | Warm off-white reduces eye glare vs harsh `#FFFFFF`. |
| `--text-primary` | `#F4F7F5` | Primary UI text on dark | WCAG AAA on dark surfaces. |
| `--text-secondary` | `#B8C9C1` | Muted labels / hints | Verified ≥ 4.5:1 against panel/table. |
| `--text-on-card` | `#1C2420` | Text/numbers on card face | High legibility on cream cards. |
| `--accent-primary` | `#E8A838` | Active turn ring, primary CTAs, Host crown | Warm amber-gold; dark text `#1A1405` on CTA fill. |
| `--state-ok` | `#3FB979` | Exact bid matched, online dot | Always paired with check icon / text. |
| `--state-warn` | `#E6A23C` | Reconnecting, under-bid | Always paired with icon / text. |
| `--state-danger` | `#E05A5A` | Busted bid, illegal shake, kick/error | Always paired with icon / text. |

### 2.1 Card Suit Palette & Mandatory Shape Symbols (`OBS-006` + `ACCESSIBILITY`)

**Rule:** Never convey suit by color alone!

| Suit | Card Fill Accent | Ink Token | Distinct Emblem Shape |
|---|---|---|---|
| **Red** | `#C93B3B` | `#9E2525` | **Flame / Triangle (`▲`)** |
| **Blue** | `#2563B8` | `#1D4C8E` | **Water Drop / Diamond (`◆`)** |
| **Green** | `#1F8A56` | `#166840` | **Leaf / Club-like Clover (`♣`)** |
| **Yellow** | `#C88A04` | `#8F6100` | **Sun / Star (`★`)** |
| **Dragon (Base High)** | `#4A2B7A` | `#361D5C` | **Crown / Dragon Crest** |
| **Snake (Base Low)** | `#4B5563` | `#374151` | **Wave / Coil Glyph** |
| **Optional Special** | `#0F766E` (category tint) | `#0D5650` | **Spark / Animal Badge** |

## 3. Typography

- **Font Stack (self-hosted or system-safe, zero privacy-leaking external CDNs optional):**
  - Display / Card Numbers: Rounded geometric sans (e.g., *Plus Jakarta Sans* / *Fredoka* or system `ui-rounded`, self-hosted via `@fontsource` if licensed — check [THIRD_PARTY_LICENSES.md](../10-legal-compliance/THIRD_PARTY_LICENSES.md)).
  - UI Body: `Inter` / `system-ui, -apple-system, sans-serif`.
  - Numeric Alignment: Always apply `font-variant-numeric: tabular-nums` on scores, bids, round numbers, and timers so numbers never jitter when updating!
- **Scale:** `12px` (micro badge), `14px` (body/compact HUD), `16px` (inputs/mobile body — prevents iOS auto-zoom on inputs!), `18–20px` (card rank / modal title), `24–32px` (podium / page heading).

## 4. Spacing, Radii & Elevation

- **Spacing Grid:** 4 px base (`4, 8, 12, 16, 20, 24, 32, 48`).
- **Radii:** Cards `10px` (mobile) / `12px` (desktop); buttons & pills `8px` / `9999px`; modals `16px`.
- **Card Aspect Ratio:** Standard playing card ratio **`5 : 7`** (approx `0.714`), scaling cleanly from `58×81 px` (dense mobile hand) to `96×134 px` (desktop hand) and `110×154 px` (center pile/modal preview).
- **Elevation:** Subtle layered drop shadows for lifted hand cards and modals; crisp `2px` glowing ring (`--accent-primary`) for active turn / keyboard focus.

## 5. Core Component Inventory

1. `PlayingCard` (states: default, playable, dimmed/unplayable, hovered, selected/preview, face-down, hidden-by-anaconda, ambushed, compact pile, zoomed preview).
2. `PlayerSeatBadge` (name, host crown, connection dot, `won/bid` pill, score, card count, active pulse, reaction slot).
3. `TrumpPill` (suit color + emblem + text + `No Trump` variant).
4. `BidPicker` (stepper/grid buttons `0..N`, forbidden bid disabled state + tooltip).
5. `Button` (Primary, Secondary, Danger, Ghost, Icon — min 44×44 px on touch).
6. `Drawer / BottomSheet` (Rules, Scoreboard, Trick Log, Settings).
7. `Banner / Toast` (Reconnect, copy invite link, error code).

## 6. Dependencies

- [ASSET_INVENTORY.md](../02-reverse-engineering/ASSET_INVENTORY.md)
- [ACCESSIBILITY.md](ACCESSIBILITY.md)
- [FRONTEND_ARCHITECTURE.md](../05-technical-architecture/FRONTEND_ARCHITECTURE.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial independent design token system with colorblind-safe suits. |
