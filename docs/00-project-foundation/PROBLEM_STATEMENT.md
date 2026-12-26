---
title: "Problem Statement"
document_id: "LSK-DOC-008"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Problem Statement

## 1. Document Purpose

Articulates the user and owner problems motivating a private, improved recreation of Lisko—without prescribing technical solutions prematurely.

## 2. Scope

Focuses strictly on player, host, and owner pain points observed or anticipated when playing Lisko online with friends.

## 3. Core Problem

Small private friend groups who love playing Lisko together online currently depend entirely on a single beta third-party website (`https://playlisko.com/` — `OBS-003`), which carries four practical problems:

1. **External Availability & Control Risk:** The group has no control over uptime, maintenance, feature removals (`OBS-021`), unexpected rule tweaks, or eventual shutdown of a hobby-scale beta site.
2. **Multiplayer Disruption & Reconnection Friction:** Players who drop momentarily must manually refresh to reconnect (`OBS-023`), and there is no private-host recovery control for stuck turns, dropped hosts, or accidental disconnects (exact original behavior unverified — `OBS-032`, `OBS-035`).
3. **Limited Private-Group Experience:** The original emphasizes global accounts, quests, Eggs currency, and global leaderboards (`OBS-022`), rather than persistent friend-group statistics, saved house-rule presets, private rematches, and zero-account guest play.
4. **Cross-Device & Accessibility Uncertainty:** Players join from laptops, tablets, and phones with mixed screen sizes and visual needs; exact color/contrast/mobile UX parity on `playlisko.com` could not be verified (`OBS-027`, `OBS-031`, `OBS-036`) and friends need dependable touch ergonomics and color-independent suit clarity.

## 4. Who Is Affected?

| User Group | Pain Point | Severity |
|---|---|---|
| **Game Night Host** | Wants fast invite-only setup, reliable lobbies, pause/kick/bot controls, and repeatable custom rule presets. | High |
| **Casual Invited Friend** | Wants to click a link on phone or laptop and play immediately without creating accounts or memorizing 18 special cards. | High |
| **Returning Regular Player** | Wants fair rule enforcement, zero desyncs, rematch flow, and fun friend-group stats/history. | Medium |
| **Project Owner** | Wants long-term ownership, clean private privacy posture, and a codebase customizable with house rules. | High |

## 5. Evidence & Constraints

- `OBS-003`: Original product is labeled Beta by its creators (`PARTIALLY VERIFIED`).
- `OBS-021`: Live chat and video/audio availability unverified (`NOT ACCESSIBLE`, `DEC-008`).
- `OBS-023`: Original disconnect UX instructs users to refresh manually (`PARTIALLY VERIFIED`).
- Direct usability testing with real players on `playlisko.com` has **not yet been conducted**; user pain assumptions will be validated during Phase 0 playtesting.

## 6. Desired Outcomes (Problem-Space Criteria)

A solution succeeds if:

- Our friend group can start and finish a 2–6 player match reliably even when players join from phones or experience brief network drops.
- Players familiar with `playlisko.com` experience the same rules and enjoyment with zero surprises.
- No third-party beta outage can cancel game night.
- New friends can learn enabled cards inside the match without leaving the game screen.

## 7. Dependencies

- [TARGET_AUDIENCE.md](TARGET_AUDIENCE.md)
- [USER_PERSONAS.md](../03-user-experience/USER_PERSONAS.md)
- [ORIGINAL_PRODUCT_ANALYSIS.md](../02-reverse-engineering/ORIGINAL_PRODUCT_ANALYSIS.md)

## 8. Open Questions

- `OQ-005`: Conduct 1–2 live game-night feedback interviews with the friend group to rank which original pain points hurt most (reconnection vs card clarity vs mobile layout vs custom presets).

## 9. References

- [PROJECT_FOUNDATION.md](PROJECT_FOUNDATION.md)
- [VALUE_PROPOSITION.md](../01-product-strategy/VALUE_PROPOSITION.md)

## 10. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial problem statement drafted. |
