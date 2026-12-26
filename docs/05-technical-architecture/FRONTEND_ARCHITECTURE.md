---
title: "Frontend Architecture"
document_id: "LSK-DOC-057"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Frontend Architecture

## 1. Document Purpose

Defines the internal structure, state management, WebSocket client lifecycle, rendering layers, and performance strategy of `apps/web` (Vue 3 + TypeScript + Vite + Tailwind CSS — `PROPOSED`).

## 2. Folder & Module Architecture (Planned)

```text
apps/web/src/
├── main.ts                 # Bootstrap app, Pinia, router, global error handler
├── router/index.ts         # /, /create, /join/:code, /room/:code, /rules, /history
├── stores/
│   ├── session.store.ts    # Guest identity, room code, resumable session ref
│   ├── connection.store.ts # WS status (connected/reconnecting/offline), latency, serverOffset
│   ├── room.store.ts       # Authoritative RoomProjection & MatchProjection + stateVersion
│   └── prefs.store.ts      # localStorage prefs (audio, reducedMotion, confirmTap, handSort)
├── services/
│   ├── api.client.ts       # Typed fetch wrapper for REST endpoints + error mapping
│   ├── socket.client.ts    # Socket.IO wrapper, backoff, visibilitychange resume, ACK timeout
│   └── audio.service.ts    # Web Audio / sound pack player honoring mute & autoplay unlock
├── composables/
│   ├── useCardPlay.ts      # Touch preview vs mouse click, in-flight lock, commandId UUID
│   ├── useKeyboardNav.ts   # Roving tabindex for hand + global shortcuts (R/S/M/Esc)
│   └── useReducedMotion.ts # Media query + user preference override
├── components/
│   ├── ui/                 # Button, Modal, Drawer, Badge, Toast, Banner
│   ├── cards/              # PlayingCard, CardArt, SuitEmblem, HandFan, CenterPile
│   ├── table/              # PlayerSeat, TrumpPill, BidPicker, ActionBanner, ReactionBubble
│   └── panels/             # RulesDrawer, ScoreboardDrawer, TrickLogDrawer, HostMenu
└── views/
    ├── HomeView.vue
    ├── JoinView.vue
    ├── RoomView.vue        # Switches Lobby / ActiveTable / Results views seamlessly
    └── RulesView.vue
```

## 3. State Ownership Rules (Strict Unidirectional Flow)

- **Server-truth state (`room.store.ts`):** Only mutated by validated inbound socket snapshots/events (`incoming.stateVersion > current.stateVersion`). Components **never** optimistically remove a played card permanently before server ACK — only mark it `isSubmitting`!
- **UI-ephemeral state (local refs/composables):** Hovered card, selected touch preview card, open drawer tab, animation playback queue.
- **Persisted local prefs (`prefs.store.ts`):** Sound volume, reduced motion, hand sort order, mobile confirm toggle.

## 4. Animation Playback Queue

Because a round may emit several rapid events (e.g., last card played → `TrickResolved` → `RoundScored`) or arrive in bulk on reconnect:
- Inbound `room:snapshot` **always** replaces canonical display state immediately (snapping past old animations).
- Live `game:state_update` pushes discrete visual cues (card flight, winner highlight, ~900 ms pile pause) into a lightweight cancellable queue that gracefully shortens or skips if the user switches tabs (`document.hidden`).

## 5. Audio Autoplay & Mobile Lifecycle

- Unlock `AudioContext` on the first user gesture (Join/Start click) so iOS Safari plays sounds reliably.
- Bind `visibilitychange` and `online` window listeners to trigger immediate Socket.IO reconnection check when returning from background apps.
- Bind `beforeunload` warning gently only when a match is actively in progress (optional; never trap users!).

## 6. Bundle & Asset Hygiene

- Route-level lazy loading for `/rules` and post-MVP `/history` or `/practice`.
- Optimize SVG/WebP card art; preload active match card backs & suit emblems upon entering `LOBBY`.
- Zero third-party analytics scripts or external font CDNs required at runtime.

## 7. Dependencies

- [TECH_STACK.md](TECH_STACK.md)
- [DESIGN_SYSTEM.md](../03-user-experience/DESIGN_SYSTEM.md)
- [WEBSOCKET_EVENTS.md](WEBSOCKET_EVENTS.md)
- [REALTIME_SYNCHRONIZATION.md](REALTIME_SYNCHRONIZATION.md)

## 8. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial Vue 3 frontend architecture and unidirectional state rules. |
