---
title: "Interaction Specifications"
document_id: "LSK-DOC-040"
version: "0.1.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Interaction Specifications

## 1. Document Purpose

Specifies precise micro-interactions, state feedback, duplicate-click prevention, touch ergonomics, and keyboard interactions across lobby, bidding, trick play, and special-card modals.

## 2. Card Play Interaction States

| Interaction State | Visual Feedback | Pointer (Mouse) Behavior | Touch Behavior | Server Action |
|---|---|---|---|---|
| **Idle (Not Your Turn)** | Normal card rendering; dimmed slightly when waiting | Hover lifts slightly to inspect | Tap opens quick card preview tooltip | None |
| **Your Turn — Playable** | Crisp full contrast + subtle top glow | Hover lifts; **Single click** plays (double-click disabled via pending lock!) | **First tap** selects & elevates card + shows floating *Play* button; **Second tap** on Confirm plays | Sends `game:play_card` with `commandId` |
| **Your Turn — Unplayable (Must Follow Suit)** | Dimmed (`opacity: 0.45`) + subtle lock badge | Click gives micro-shake + inline hint *"Must follow [Suit]"* | Tap shows brief non-blocking hint *"Must follow [Suit]"* | None (no spam sent) |
| **In-Flight (Submitting)** | Selected card shows subtle pulse; **entire hand locked** until server ACK or error | Further clicks ignored | Further taps ignored | Prevents double-send |
| **Rejected by Server (Race/Stale)** | Card snaps back to hand; clear toast reason + auto-resync | Re-enables hand from authoritative snapshot | Re-enables hand | Snapshot resync |

## 3. Bidding / Prediction Interaction

- Numeric button grid (`0` through `tricksInRound`) for ≤ 10 values (faster and less error-prone than `<input type="number">`!).
- **Forbidden Last-Bidder Value (Classic, Rounds 2–10):** Disabled button with diagonal hatch + caption *"Blocked: bids can't sum to {roundTricks}"*.
- Shows live context chip: *"Others bid: {sumSoFar} / {roundTricks} tricks"*.
- Explicit *Lock In Bid* confirmation (or single tap with subtle highlight + confirm on mobile — toggleable preference).

## 4. Special-Card Prompt Interactions (v1.1–v1.2)

- Modals are **non-dismissible** when an action is mandatory (e.g., choosing Dragon↔Snake after playing Lizard Wizard) until a valid option is submitted — preventing soft-locks!
- Include clear prompt title (e.g., *"Chameleon: Pick the new Trump color"*), brief icon reminder of remaining options, and (in v1.3 timers) visible countdown + deterministic server timeout fallback.
- For **Raccoon** targeting: eligible cards on the central pile pulse with amber outline; clicking cancels? No — only valid pile cards selectable once Raccoon is committed (or confirm before committing Raccoon!).

## 5. Keyboard Shortcuts (Desktop Accessibility)

| Key | Action | Scope |
|---|---|---|
| `Tab` / `Shift+Tab` | Move focus cleanly across hand cards, bid buttons, HUD controls | Global |
| `ArrowLeft` / `ArrowRight` | Navigate adjacent cards in hand (roving `tabindex`) | Active hand |
| `Enter` / `Space` | Select/confirm focused card or button | Active control |
| `R` | Toggle Rules / Card Reference Drawer (ignored when typing in input/chat) | Match |
| `S` | Toggle Scoreboard Drawer | Match |
| `M` | Toggle Mute Sound | Global |
| `Esc` | Close non-mandatory drawer/modal or cancel touch preview | Drawers |

## 6. Copy Invite Link & Clipboard Feedback

- Use `navigator.clipboard.writeText(url)` with graceful fallback selecting a read-only input (for restricted HTTP dev contexts / older Safari).
- Button morphs to *"Copied!"* with checkmark for 2 seconds.

## 7. Dependencies

- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)
- [ANIMATION_ANALYSIS.md](../02-reverse-engineering/ANIMATION_ANALYSIS.md)
- [ACCESSIBILITY.md](ACCESSIBILITY.md)
- [WEBSOCKET_EVENTS.md](../05-technical-architecture/WEBSOCKET_EVENTS.md)

## 8. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial card, bidding, modal, touch, and keyboard interaction specs. |
