---
title: "Multiplayer Testing"
document_id: "LSK-DOC-083"
version: "0.1.0"
status: "DRAFT"
owner: "QA"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Multiplayer Testing

## 1. Document Purpose

Defines test scenarios specifically targeting real-time synchronization, concurrency, NAT/Wi-Fi quirks, reconnection, multi-tab handling, host failover, and server-restart durability.

## 2. Automated Multi-Context Matrix (Playwright / Socket.IO Clients)

| Scenario | Simulated Actors | Fault Injected | Pass Condition |
|---|---|---|---|
| **Full 6-Player Session** | 6 browser/socket contexts | None | All 6 bid, play Rounds 1–10, see identical podium & zero desyncs. |
| **Simultaneous Join Race** | 2 contexts joining 6th seat | Fired in `Promise.all` | Exactly 1 seated; 1 gets `ROOM_FULL`. |
| **Duplicate Command Retry** | 1 player | Emit identical `commandId` twice + retry on jitter | Executed exactly once; second gets cached ACK. |
| **Stale Client Resync** | 1 player | Drop 3 inbound frames artificially in harness | Client detects `stateVersion` gap, sends `sync:request`, snaps cleanly. |
| **Brief Network Blackout** | 1 active player | `context.setOffline(true)` for 15 s → `false` | Seat kept, amber banner shown, auto-resumes & plays turn without refresh. |
| **Mobile Refresh Mid-Turn** | 1 player | `page.reload()` during Round 4 | Restores exact hand & turn seamlessly via cookie. |
| **Host Failover** | Host + 2 guests | Close Host socket > grace timeout | Longest-present guest promoted to Host; original rejoins as Guest. |
| **Two Tabs Same Session** | 1 cookie, 2 tabs | Open `/room/:code` in Tab 2 | Tab 1 shows *Opened in another tab* & stops retrying; Tab 2 active. |
| **Server Restart Recovery** | 3 active players | Restart Node process mid-Round 5 | Clients reconnect automatically; Round 5 resumes exact trick/scores from Postgres. |
| **Shared NAT Home Wi-Fi** | 6 clients on same IP | Normal rapid clicking & reconnects | Zero false `429 RATE_LIMITED` blocks during normal game! |

## 3. Real-Device Manual Checklist (Before v1.0)

- [ ] iOS Safari: lock screen 30 s mid-match → unlock → auto-recovers.
- [ ] iOS Safari: switch to Messages app for 2 min → return → auto-recovers.
- [ ] Android Chrome: toggle Wi-Fi → 4G/5G handoff mid-round → auto-recovers.
- [ ] Mixed devices (Windows laptop + MacBook + iPhone + Android) finish full 10-round match together.

## 4. Dependencies

- [RECONNECTION_HANDLING.md](../04-functional-requirements/RECONNECTION_HANDLING.md)
- [MULTIPLAYER_SPECIFICATION.md](../04-functional-requirements/MULTIPLAYER_SPECIFICATION.md)
- [RATE_LIMITING.md](../05-technical-architecture/RATE_LIMITING.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | QA | Initial multiplayer fault-injection and real-device test plan. |
