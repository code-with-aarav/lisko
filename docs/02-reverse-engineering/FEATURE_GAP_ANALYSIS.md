---
title: "Feature Gap Analysis"
document_id: "LSK-DOC-102"
version: "0.3.0"
status: "DRAFT"
owner: "Research / Product"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Feature Gap Analysis

> **Authoritative Source:** Tracks parity, private-access adaptations, and independent improvements. This matrix is provisional until a single reference baseline is approved and directly inspected.

## 1. Owner-approved target

The owner selected **full recreation**, **private access**, and **web**. The completed application must reproduce every feature verified in the selected PlayLisko baseline. Private access removes public discovery/matchmaking; it does not justify removing other baseline features.

## 2. Provisional comparison matrix

| Capability | Existing evidence | Private Lisko target | Current classification | Verification needed |
|---|---|---|---|---|
| Core trick-taking and exact-prediction game | `OBS-004`–`OBS-011`, partially verified | Full parity | Baseline candidate | Verify all rule conflicts and edge cases. |
| Classic / Beginner modes | `OBS-015`, indexed | Full parity if present in selected baseline | Baseline candidate | Inspect live mode selector and play both modes. |
| Special animal cards | `OBS-014`, indexed candidate list | Every card and interaction present in baseline | Baseline candidate | Verify deck counts, timing, effects, and pairwise precedence. |
| Battle Royale / Candy Mountain / Go Big / Custom | `OBS-015`, indexed | Full parity if present in selected baseline | Baseline candidate | Inspect and play every mode. |
| Card reactions | `OBS-020`, partially verified | Reproduce if present in selected baseline | Baseline candidate | Inspect reaction UI, allowed reactions, and rate limits. |
| Solo practice / AI | `OBS-016`, indexed | Reproduce if present in selected baseline | Baseline candidate | Inspect entry point, bot behavior, and rules. |
| Tutorial / rules reference | `OBS-017`, indexed | Reproduce if present in selected baseline | Baseline candidate | Capture full tutorial and help flows. |
| Public rooms / global matchmaking | `OBS-018`, indexed | Excluded; private invitations only | Private-access adaptation | Verify which original room features can be retained privately. |
| Accounts / profiles / progression / currency / global rankings / cosmetics | `OBS-022`, indexed | Reproduce if present in current live PlayLisko; replace public surfaces with private-group views where needed; assess monetization separately | Baseline candidate + private adaptation | Confirm which elements are active in live site today. |
| Chat | `OBS-021`, live status pending | Include if present in current live PlayLisko; private room context remains invite-only | Pending live check | Verify current chat presence and scope. |
| Video/audio communication | `DEC-008` | Excluded by owner (2026-12-26) | Removed | Completely removed from scope; text room chat remains. |
| Reconnect behavior | `OBS-023`, partially verified | Reproduce baseline behavior; reliability improvements may be added without changing game rules | Baseline + improvement | Inspect reconnect prompts, seat recovery, and active match recovery. |
| Public social discovery | Not yet fully inventoried | Exclude public discovery; retain private group capabilities | Private-access adaptation | Inventory each social surface. |
| Responsive behavior and visual system | `OBS-026`–`OBS-032`, not directly inspected | High-fidelity visual/interaction recreation using original replacement assets | Pending | Capture screenshots/video at supported viewports. |

## 3. Classification rules

- **Parity:** A capability verified in the selected reference baseline and required in the completed recreation.
- **Private adaptation:** A deliberate change required to make the product invite-only or to prevent public exposure.
- **Improvement:** New behavior not present in the selected baseline; must be clearly labeled and must not silently change original gameplay.
- **Pending:** Baseline presence or behavior has not been established.

A public-index snippet is not direct verification. Do not mark an omission intentional until the current live baseline (`DEC-015`) has been inspected.

## 4. Remaining Live Gaps Before Full Parity

- ~~Select reference baseline: `DEC-015`.~~ *(Approved 2026-12-26 — current live PlayLisko only; `DEC-003` random trump locked; `DEC-012` deck & toggles locked.)*
- Inspect current live screens, settings panels, modes, social surfaces, and responsive states.
- Verify remaining live items: `OBS-012` / `OBS-040` solo-correct bonus, `OBS-033` Armadillo low-deck behavior, `OBS-034` tiebreaker, remaining `OBS-038` pairs, and `OBS-039` turn order.
- Reconcile `FEATURE_CATALOG.md` against the complete observed feature inventory; add missing feature IDs.
- Confirm the private adaptation for any public-only feature without altering private-compatible original functionality.

## 5. Revision history

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial gap analysis with reduced-scope omissions. |
| 0.2.0 | 2026-12-25 | Research / Product | Rewritten for full reference-baseline parity and private-access adaptation; unverified/historical capabilities are pending, not omitted. |
| 0.3.0 | 2026-12-26 | Research / Product | Removed historical-baseline framing per approved `DEC-015` (current live PlayLisko only) and cleared resolved `OBS-009`. |