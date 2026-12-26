---
title: "Assumptions and Constraints"
document_id: "LSK-DOC-011"
version: "0.2.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Assumptions and Constraints

## 1. Document Purpose

Explicitly separates **confirmed facts**, **indexed partial facts**, **working assumptions**, **unknowns**, and **binding constraints** so no assumption is mistaken for a verified fact.

## 2. Confirmed Project Inputs (User-Approved)

| ID | Fact | Source |
|---|---|---|
| **FACT-001** | Primary reference product is `https://playlisko.com/`. | User request |
| **FACT-002** | Product is a browser-based multiplayer card game targeting desktop, laptop, tablet, and mobile browsers. | User request |
| **FACT-003** | Access model is private (owner and invited friends; invite-based rooms). | User request |
| **FACT-004** | Direction is faithful improved recreation (not an unrelated inspired game). | User request |
| **FACT-005** | Development approach is documentation-first; zero application code in Phase 0. | User request |
| **FACT-006** | Direct live Chrome inspection was blocked during Phase 0 (`DevToolsActivePort` ENOENT). | Tool execution log |

## 3. Partially Verified Reference Facts (Public Web Index Only)

Sourced exclusively from indexed `playlisko.com` pages via web search; **pending direct live browser verification**:
- 2–6 players (`OBS-002`), 10 rounds (`OBS-005`), 60-card base deck (`OBS-006`).
- Exact-prediction trick-taking objective (`OBS-004`), following suit (`OBS-007`), trick hierarchy (`OBS-008`), scoring formula `+20 + 10×tricks` / `−10×|diff|` (`OBS-011`).
- **18** special cards (`OBS-014`, `DEC-012`: 60 default / 102 full deck) and indexed modes/rule options (`OBS-015`).
- Random trump color each round (`OBS-009`, `DEC-003` — APPROVED).

## 4. Working Assumptions (Must Be Validated)

| ID | Assumption | Risk if Wrong | Validation Method |
|---|---|---|---|
| **ASM-001** | The private group has ~5–30 invited users and rarely exceeds 1–3 concurrent rooms. | Under-provisioned hosting or unneeded complexity. | Confirm with owner (`OQ-006`). |
| **ASM-002** | Players accept external voice tools (e.g., Discord) instead of built-in video chat for MVP. | User disappointment if video chat is expected. | Confirm with friend group (`OQ-004`). |
| **ASM-003** | Guest display-name + invite-token auth is sufficient for MVP before optional persistent accounts. | Harder cross-session stats binding until accounts/magic codes added. | Review `ADR-005`. |
| **ASM-004** | Turn-based card game tolerates WebSocket latencies up to ~250 ms without hurting perceived responsiveness. | Need tighter regional hosting if group spans continents. | Confirm player geography. |
| **ASM-005** | Standard round count stays 10 unless deck capacity forces adjustment when many special cards are enabled at 6 players. | Deck exhaustion bug in Round 10. | Live inspection (`OBS-033`) + rule decision. |
| **ASM-006** | Owner prefers free/low-cost single-service cloud hosting (~$0–$15/month) over complex multi-cloud setups. | Hosting architecture mismatch. | Confirm budget (`HOSTING_INFRASTRUCTURE.md`). |

## 5. Key Unknowns Requiring Research or Decisions

- **Only-correct-player bonus** (`OBS-012`, `OBS-040`): Exact bonus points and whether enabled in Classic.
- **Deck sizing with special cards** (`OBS-033`): How 6 players × 10 rounds + Armadillo draw works when deck runs low.
- **Special card interaction precedence** (`OBS-038`): Pairwise resolution order (e.g., Salamander vs Komodo Dragon vs Raccoon vs Anaconda vs Lizard Wizard).
- **Tiebreaker rule** (`OBS-034`): Joint winners vs secondary metric.
- **Starting player & turn direction** (`OBS-039`): Random vs rotated Round 1 starter; clockwise vs counter-clockwise.
- **Visual design tokens & animations** (`OBS-026`–`OBS-031`): Exact original layout, card proportions, colors, sounds.

## 6. Binding Constraints

| ID | Constraint | Category |
|---|---|---|
| **CON-001** | Must not copy proprietary code, APIs, artwork, logos, audio, or trademarks from `playlisko.com`. | Legal / IP |
| **CON-002** | Must run in modern desktop/mobile browsers without plugins or native installs. | Platform |
| **CON-003** | Zero public open registration / search-engine indexing. | Privacy / Access |
| **CON-004** | Documentation-first gate: no code before Phase 0 sign-off. | Process |
| **CON-005** | Single-owner/small-team maintainability; AI coding agents must be able to navigate cleanly. | Engineering |
| **CON-006** | Minimal operational cost suitable for a private hobby product. | Budget |

## 7. Dependencies

- [RISKS_DEPENDENCIES.md](../09-project-management/RISKS_DEPENDENCIES.md)
- [DECISION_LOG.md](../09-project-management/DECISION_LOG.md)
- [ORIGINAL_PRODUCT_ANALYSIS.md](../02-reverse-engineering/ORIGINAL_PRODUCT_ANALYSIS.md)

## 8. References

- [PROJECT_FOUNDATION.md](PROJECT_FOUNDATION.md)
- [INTELLECTUAL_PROPERTY.md](../10-legal-compliance/INTELLECTUAL_PROPERTY.md)

## 9. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial assumptions, facts, unknowns, and constraints register. |
| 0.2.0 | 2026-12-26 | Product | Updated special card count to 18 (`DEC-012`) and closed trump-rule conflict (`DEC-003`, `DEC-015`). |
