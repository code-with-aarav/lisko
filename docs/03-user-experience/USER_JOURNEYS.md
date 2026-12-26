---
title: "User Journeys"
document_id: "LSK-DOC-036"
version: "0.1.0"
status: "DRAFT"
owner: "Design"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# User Journeys

## 1. Document Purpose

Maps end-to-end **proposed** user journeys for our private Lisko edition, highlighting emotional highs, failure points, and recovery paths.

## 2. Journey 1 — Host Creates & Runs Game Night (`P-01 Maya`)

```mermaid
journey
    title Host Creates Private Room & Plays to Rematch
    section Setup
      Open private URL & unlock (if passcode): 4: Maya
      Click "Create Room", pick Classic/Beginner: 5: Maya
      Copy invite link & drop in group chat: 5: Maya
    section Gathering
      Watch 4 friends appear in lobby live: 5: Maya
      Lock room & click Start Game: 5: Maya
    section Match
      Rounds 1-10: bid, play, laugh at upsets: 5: Maya
      Friend drops on Wi-Fi -> auto-reconnects: 4: Maya
    section Wrap
      Celebrate Top-3 podium & click Rematch: 5: Maya
```

## 3. Journey 2 — Mobile Newcomer Joins via Link (`P-02 Devon`)

| Step | User Action | System Response | Friction Risk & Mitigation |
|---|---|---|---|
| 1 | Taps invite link in phone chat | Lands directly on clean Join Room card (room name, player count, mode) | **Risk:** Forced login wall. **Mitigation:** Single display-name input + optional passcode. |
| 2 | Enters "Devon" & taps Join | Server issues seat token; enters lobby immediately | **Risk:** Duplicate name. **Mitigation:** Allow same name with `#2` tag or polite inline rename prompt. |
| 3 | Round 1 dealt | Hand fans cleanly; valid cards highlighted; tap **?** drawer for 10-second rules | **Risk:** Mis-tap wrong card. **Mitigation:** Touch preview lift + explicit Confirm Play button. |
| 4 | Switches app for 20 s to reply to text | Socket drops & reconnects seamlessly on return; missed events fast-forwarded | **Risk:** Lost seat / stuck table. **Mitigation:** Seat reservation + full state snapshot (`RECONNECTION_HANDLING.md`). |
| 5 | Round ends | Clear delta card (`+30: Guessed 1, Won 1!`) with plain-language reason | **Risk:** Confusing penalty math. **Mitigation:** Show `−10 × \|bid − won\|` breakdown inline. |

## 4. Journey 3 — Disconnection & Mid-Match Recovery (`P-03 Sam`)

1. Player loses network during their own turn.
2. Client immediately shows non-blocking amber pill: *"Reconnecting... (trying again)"* — never wipes the table view immediately.
3. Other players see a subtle *"Sam reconnecting..."* badge on Sam's seat (match stays intact; no instant kick).
4. Within seconds, network returns → client silently reconnects with `sessionToken`, sends `sync:request`, receives authoritative snapshot (`stateVersion`), restores exact hand & pile, and clears amber pill.
5. If disconnection lasts beyond grace period (e.g., 60 s, configurable), host sees optional controls: **Wait**, **Pause Match**, **Transfer Turn / Kick**, or (v2) **Let Bot Cover**.

## 5. Journey 4 — Owner Recovers After Server Restart (`P-05 Alex`)

1. Hosting platform restarts container unexpectedly during Round 6.
2. Clients show brief reconnecting indicator and retry with exponential backoff + jitter.
3. Server boots, reloads active rooms & latest game snapshots from PostgreSQL, restores paused rooms.
4. Clients reconnect, receive canonical Round 6 snapshot, and players finish Round 10 normally with zero lost progress.

## 6. Dependencies

- [USER_PERSONAS.md](USER_PERSONAS.md)
- [SCREEN_SPECIFICATIONS.md](SCREEN_SPECIFICATIONS.md)
- [RECONNECTION_HANDLING.md](../04-functional-requirements/RECONNECTION_HANDLING.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Design | Initial 4 end-to-end user journeys. |
