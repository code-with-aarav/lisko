---
title: "Recreation Policy and Reference Baseline"
document_id: "LSK-DOC-101"
version: "0.2.0"
status: "DRAFT"
owner: "Product / Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Recreation Policy and Reference Baseline

> **Authoritative Source:** Defines what “full recreation” means, how the reference version is selected, and how original behavior is distinguished from private-edition adaptations and new enhancements.

## 1. Owner-approved product decisions

| Decision | Approved direction | Consequence |
|---|---|---|
| Recreation fidelity | **Full** | The completion target is feature and experience parity with the selected original Lisko reference baseline, not merely a playable card-game MVP. |
| Access model | **Private** | Only the owner and explicitly invited people may access the application and its rooms. |
| Platform | **Web** | Deliver a browser-based experience responsive to supported desktop and mobile browsers. |

These decisions were explicitly confirmed by the project owner on 2026-12-25. They do not approve a technology stack, a specific access-gate mechanism, or any unverified game rule.

## 2. Definition of full recreation

“Full recreation” means implementing every feature and behavior that is verified as part of the selected reference baseline, including applicable:

- Core rules, card types, card effects, deck composition, bidding, turn order, trick resolution, scoring, tie-breakers, and game-ending behavior.
- Game modes, presets, host configuration, and supported rule variants.
- Home, account, lobby, in-game, result, history, settings, tutorial, and other reference screens.
- Player interactions, animations, transitions, audio, responsive behavior, and accessibility behavior present in the baseline.
- Social and multiplayer capabilities present in the baseline, subject to the private-access adaptation below.

A feature is not excluded merely because it is expensive or complex. Engineering may sequence implementation into milestones, but milestone sequencing must not silently turn an original baseline feature into a permanent non-goal.

## 3. Private-access adaptation

The private access decision changes the audience and discovery model, not the underlying game rules or feature fidelity.

**Required private constraints:**

- No public room directory or public matchmaking.
- No public registration or anonymous public discovery.
- Entry is limited to the owner and people granted an invitation or other explicitly approved access credential.
- Room invitations, join links, room codes, and any access credentials must be protected against guessing, leakage, replay, and unauthorized reuse.
- Public-facing social discovery, global stranger matching, and public leaderboards are excluded or replaced with private-group equivalents where needed.

**Do not infer:** The exact gate mechanism (global passphrase, per-person allowlist, account invitation, room token, or combination) remains an owner decision. See `DEC-005` and `OQ-008`.

## 4. Reference-version policy (`DEC-015` — APPROVED 2026-12-26)

The owner has approved **present-day live `playlisko.com` only** as the single reference baseline:

- Ignore all changelogs, previous releases, patch history, and deprecated rules.
- Do not research, document, compare, or build toggles for older versions of Lisko.
- When static `/rules` text or older notes conflict with current live behavior, discard the outdated text and follow current live behavior (and owner-locked current rulings such as random trump each round, Stage 0 Salamander override, and Komodo Dragon counting).
- Record date, URLs, screenshots, and live configuration only for the **current** experience.

## 5. Evidence and classification rules

Every statement about the reference product must be classified:

- `VERIFIED`: Directly observed in the current live baseline, with dated evidence.
- `PARTIALLY VERIFIED`: Supported by primary evidence for current behavior, not yet live-reproduced or fully tested.
- `INFERRED`: Reasoned from available evidence, not directly observed.
- `PENDING`: Requires live inspection, playtesting, or an owner decision.
- `NOT PRESENT IN BASELINE`: Inspected and confirmed absent from the current live baseline.

Product/implementation classification is separate:

- `ORIGINAL`: A behavior or capability of the current live reference baseline.
- `PRIVATE ADAPTATION`: A necessary change to enforce the owner's private-access requirement.
- `IMPROVEMENT`: New behavior not present in the reference baseline.

Never mark an indexed snippet or an assumption as `VERIFIED` for the current baseline.

## 6. Parity versus implementation sequence

The product scope defines the final parity target. The implementation plan may divide work into dependency-ordered milestones such as research, core engine, modes/cards, screens, social features, and hardening. A later milestone is still in scope unless explicitly classified as a private adaptation exclusion or an owner-approved non-goal.

The first playable build may be incomplete. It must not be described as the completed recreation.

## 7. Intellectual-property boundary

Recreate behavior through an independent implementation. Do not copy proprietary source code, private APIs, protected artwork, logos, sound recordings, or other assets. Create original replacement assets while documenting visual and interaction references. The working name “Lisko” remains subject to the separate naming/IP review.

## 8. Approval gates

Before implementation:

1. ~~Select and approve the reference baseline.~~ *(Approved 2026-12-26 — `DEC-015`: current live PlayLisko only.)*
2. Complete only the strictly necessary live inspection of current screens, settings, modes, and open gameplay edge cases.
3. Approve final naming (`DEC-001`), private-access mechanism (`DEC-005`), and technical ADRs (`ADR-001`–`ADR-010`).

## 9. Revision history

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product / Research | Added owner-approved full-fidelity and private-access policy; reference baseline remains pending. |
| 0.2.0 | 2026-12-26 | Product / Research | Recorded approved `DEC-015` (current live PlayLisko only); removed historical/changelog baseline options and outdated gates. |
