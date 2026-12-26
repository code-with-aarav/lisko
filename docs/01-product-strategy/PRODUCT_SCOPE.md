---
title: "Product Scope"
document_id: "LSK-DOC-014"
version: "0.2.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Product Scope

> **Authoritative Source:** Defines the final product boundary. Read with [RECREATION_POLICY.md](../00-project-foundation/RECREATION_POLICY.md), which defines full parity and the reference-version policy.

## 1. Owner-approved scope

The owner selected **Full recreation + Private access + Web platform**.

The final target is a faithful recreation of every feature verified in the approved PlayLisko reference baseline, adapted only where necessary to keep access private. The project is not limited to the base deck, Classic mode, or a reduced MVP feature set.

## 2. In-scope product capabilities

The following capability groups are in scope whenever they are present in the selected original baseline:

1. **Complete game engine:** all baseline card types, card effects, decks, bids, turn order, trick evaluation, scoring, rounds, game modes, rule variants, tie-breakers, and end states.
2. **Game setup and rooms:** baseline room creation, configuration, lobby, player seats, host controls, invites, readiness, start/rematch, and supported room settings, adapted to invitation-only access.
3. **All baseline screens:** home, lobby, active game, results, rules/help, settings, profile/account, history, and other observed screens.
4. **Social and communication:** baseline reactions, chat, voice/video, friend or group features, where verified in the approved baseline. Private access does not itself justify omitting them.
5. **Progression and personalization:** baseline profiles, statistics, leaderboards, achievements, cosmetics, themes, and preferences, adapted to private-group visibility where required.
6. **Experience fidelity:** baseline visual hierarchy, card presentation, interaction patterns, animations, transitions, audio cues, responsive layouts, and accessibility behavior.
7. **Reliability:** reconnect, recovery, persistence, privacy-safe state projection, and operational safeguards needed to deliver the same experience reliably.

The current feature catalog is provisional until the reference inspection is complete. It must be expanded if the original baseline contains capabilities not yet represented.

## 3. Private-access adaptation (approved)

- Only the owner and explicitly invited people may access the application.
- No public matchmaking, public room directory, or public stranger discovery.
- No open public registration.
- Invitations and room credentials must be private, revocable where practical, and protected against unauthorized use.
- Public/global social surfaces, if present in the reference, must be assessed individually and replaced with private-group equivalents or excluded only when they inherently require public access.
- Private room hosting, joining, multiplayer, and all game mechanics remain fully supported.

The exact gate design remains pending under `DEC-005` / `OQ-008`.

## 4. Implementation milestones are not product exclusions

The project may ship internal playable increments. These are engineering milestones, not cuts to the final target:

- **Milestone A — Research baseline:** complete product, screen, settings, rule, card, and feature inventory.
- **Milestone B — Core engine:** implement and test verified base rules and state transitions.
- **Milestone C — Full gameplay parity:** implement all verified special cards, game modes, configurations, and edge cases.
- **Milestone D — Full experience parity:** implement all baseline screens, social/communication, profiles/progression, settings, animations, audio, and responsive behavior.
- **Milestone E — Private adaptation and hardening:** complete invite-only access, privacy/security, persistence, reconnection, QA, and deployment.

The order may change based on dependencies discovered during research. No original baseline feature may be moved out of scope solely to make an early release smaller.

## 5. Explicit non-goals / adaptations

| Item | Scope treatment | Reason |
|---|---|---|
| Public matchmaking / open room directory | Excluded | Conflicts with owner-approved private access. |
| Public registration / stranger discovery | Excluded | Conflicts with owner-approved private access. |
| Public/global leaderboards or public social discovery | Excluded or replaced by private-group equivalent | Must not expose private users or activity. |
| Copying proprietary code, private APIs, artwork, logos, or sound recordings | Prohibited | Independent implementation and original replacement assets. |
| Native iOS/Android app-store binaries | Not in current platform scope | Owner selected web; responsive mobile web remains in scope. |
| Monetization/ad infrastructure | Not part of the private recreation unless separately requested | No commercial product requirement has been approved. |

**Explicit exclusions:** Public matchmaking, public room discovery, public registration, and built-in video/audio chat (`DEC-008`, removed by owner 2026-12-26). Text room chat remains in scope.

## 6. Open decisions and research gates

- `OQ-001`: Final public/display name and trademark review.
- `OQ-002`: Implementation order for special cards; all verified baseline cards remain in final parity scope.
- `OQ-004`: Whether built-in voice/video exists in the selected baseline; include if present and technically/legal feasible.
- `OQ-008` / `DEC-005`: Exact private-access gate mechanism.
- ~~`OQ-009`: Resolve historical trump-rule conflict against the selected baseline.~~ *(Resolved 2026-12-26 — `DEC-003`: random trump each round.)*
- **New baseline decision:** Select the target PlayLisko version/date under `RECREATION_POLICY.md` before declaring parity complete.

## 7. Scope-change governance

Any change to the approved final parity target requires:
1. Updating this file and [PRD.md](PRD.md).
2. Updating [RECREATION_POLICY.md](../00-project-foundation/RECREATION_POLICY.md) if it changes the baseline or classification rules.
3. Recording the decision in [DECISION_LOG.md](../09-project-management/DECISION_LOG.md).
4. Updating the feature catalog, requirements, implementation tasks, and acceptance criteria.

## 8. Revision history

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial staged MVP/post-MVP scope. |
| 0.2.0 | 2026-12-25 | Product | Replaced reduced MVP product boundary with full reference-baseline parity; private access is the only approved major product adaptation. |
