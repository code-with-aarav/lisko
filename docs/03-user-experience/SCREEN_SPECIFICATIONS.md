---
title: "Screen Specifications"
document_id: "LSK-DOC-038"
version: "0.1.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Screen Specifications

## 1. Document Purpose

Provides implementation-ready functional UI specifications for every screen in the **proposed** private Lisko edition (distinct from reference `SCR-001`–`SCR-014` in [SCREEN_INVENTORY.md](../02-reverse-engineering/SCREEN_INVENTORY.md)).

## 2. Screen Catalog & Specifications

### 2.1 Home / Private Entry (`/`)
- **Primary Actions:** *Create Private Room*, *Join with Code*, quick link to *Rules*.
- **Elements:** Original brand mark, concise tagline, optional global family passcode gate (if enabled — `OQ-008`), active reconnect prompt card if browser holds a live resumable session token (*"Rejoin room ABCDEF?"*).
- **States:** Default, Gate Locked, Active Session Resume, Server Offline error.
- **Anti-clutter:** Zero ads, zero public room list, zero forced signup.

### 2.2 Join Room Screen (`/join/:code`)
- **Elements:** Single 6-letter (`A–Z`) Room Code input that auto-uppercases (no passcode or invite token; `DEC-018`). After code check succeeds, shows the `HI! / What's your player name?` prompt (*Make Me One* random name generator + *Confirm* button) before seating the player. Creating a room skips the name prompt.
- **Error States:** Invalid/expired invite, room full (`6/6`), room locked, match already in progress (shows *"Ask host to unlock or wait for next match"*), wrong passcode, rate-limited.

### 2.3 Lobby View (`/room/:code` — `LOBBY`)
- **Elements:**
  - Share bar: 6-letter (`A–Z`) Room Code + *Copy Code* button + *Copy Invite Link* button with confirmation toast (`DEC-017`, `DEC-018`).
  - Seated player cards (2–6 slots + empty placeholder slots showing `Waiting...`): Avatar initial/color, Display Name, Host crown badge, Online/Reconnecting dot, Host kick action.
  - Config panel (editable by Host; read-only summary badges for Guests): Mode selector (Classic / Beginner; v1.1+ adds Custom & special modes), Round count (`10` default / `5` quick), Trump rule badge (pending `DEC-003`), Room Lock toggle, optional Turn Timer (v1.3).
  - Primary CTA: Host *Start Game* (enabled when `2 ≤ players ≤ 6`); Guests see *"Waiting for host to start..."*. No mandatory manual Ready button (`OBS-018` parity).

### 2.4 Active Gameplay Table (`/room/:code` — `ROUND_ACTIVE`)
- **Header HUD (compact, single line):** Room badge | Round `n/10` | **Trump Pill** (Color + Shape Emblem + Name, e.g., `Blue Drop` or `No Trump`) | Controls (`?` Rules, Scoreboard, Trick Log, Settings, Menu).
- **Opponent Ring:** Each opponent displays Display Name, connection badge, card-back count badge, **`Won / Bid`** pill (color-coded green when currently matching, amber when under, red when busted!), score total, active-turn ring, and (v1.1) tiny reaction bubble.
- **Center Table / Trick Pile:** Displays cards played in the current trick labeled with player name + lead order badge (`1st`, `2nd`, ...), plus subtle **Led Suit** indicator (`Must follow: Red ▲`). Shows winner glow before sweeping pile.
- **Action Prompt Slot (contextual):**
  - *Your Turn to Bid:* Clean inline numeric picker (`0..roundTricks`); forbidden value in Classic mode appears visually struck/disabled with clear note *"Total bids cannot equal N"*.
  - *Your Turn to Play:* Subtle banner *"Your turn — follow Blue or play Dragon/Snake"*.
  - *Waiting:* *"Waiting for Maya to play..."*.
- **Player Hand Dock (bottom, `safe-area-inset-bottom`):**
  - Playable cards: full brightness, subtle hover/focus lift.
  - Unplayable cards (when suit-locked): dimmed (`opacity: 0.45`) with non-interactive tooltip/tap message *"Must follow Red"*.
  - Touch devices: tap once to raise/preview + show card description & *Play Card* confirm button; tap another card to switch.
  - Hand sort toggle (Suit → Rank / Rank → Suit / As dealt).

### 2.5 Special Card Choice Modal (v1.1–v1.2)
Reusable polymorphic dialog supporting:
- **Pick 1 of 3 Cards** (Crocodile, Copycat, Golden Retriever, Unicorn) — shows card face, suit/emblem, concise effect text.
- **Pick Suit Color** (Chameleon, Dragon trump if applicable) — 4 huge color+symbol+text buttons.
- **Adjust Guess ±1** (Iguana) — displays current bid, `-1` and `+1` buttons, resulting new target.
- **Pick Mode Toggle** (Lizard Wizard) — *"Dragons → Snakes"* vs *"Snakes → Dragons"*.
- **Pick Target Pile Card** (Raccoon) — highlights eligible opponent cards directly on the pile with crisp selection rings.

### 2.6 Round Summary Overlay (`ROUND_COMPLETE`)
- Compact table: Player | Bid | Won | Delta (`+30`, `−20`) | New Total.
- Clear status icon: Checkmark (Exact) / Up arrow (Over-won) / Down arrow (Under-won).
- Auto-advance countdown (e.g., 5 s) OR Host *Next Round* button (keep configurable so groups can laugh and review scores without rushing).

### 2.7 Game Over / Results Screen (`MATCH_COMPLETE`)
- **Top-3 Podium** (`OBS-019` parity) showing 1st, 2nd, 3rd (handling ties gracefully pending `DEC-004`).
- Full standings table for all 2–6 players + fun round highlights (`Best Accuracy`, `Biggest Round`, `Longest Streak` — `PROPOSED`).
- Primary actions: Host *Rematch (Same Settings)*, *Return to Lobby (Change Settings)*, *Leave Room*.

### 2.8 Drawers & Overlays
- **Rules & Card Reference Drawer:** Tabs for *Quick Start*, *Trick Hierarchy*, *Scoring Example*, *Enabled Cards*. Never unmounts the table or breaks WebSocket.
- **Scoreboard Drawer:** Matrix of Rounds 1–10 (`bid/won` & delta per cell).
- **Trick Log Drawer:** Expandable list of completed tricks in current round.
- **Connection Banner:** Non-blocking amber (*Reconnecting...*) or red (*Connection lost — Retry Now*). Never loses the visible board.

## 3. Dependencies

- [INFORMATION_ARCHITECTURE.md](INFORMATION_ARCHITECTURE.md)
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)
- [INTERACTION_SPECIFICATIONS.md](INTERACTION_SPECIFICATIONS.md)
- [ACCESSIBILITY.md](ACCESSIBILITY.md)

## 4. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial implementation-ready screen specs for private edition. |
