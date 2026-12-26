---
title: "Reconnection Handling"
document_id: "LSK-DOC-053"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Reconnection Handling

## 1. Document Purpose

Defines complete recovery behavior for **client network drops**, **mobile background suspension**, **browser refreshes**, **host disconnections**, and **unexpected server restarts**—directly fixing the manual-refresh limitation observed on `playlisko.com` (`OBS-023`).

## 2. Disconnect Detection & Recovery Matrix

| Failure Scenario | Detection Mechanism | Immediate State Change | Recovery Path | Timeout / Fallback |
|---|---|---|---|---|
| **Brief Wi-Fi blip / cellular handoff (< 10 s)** | Socket.IO ping timeout (`pingInterval: 10s`, `pingTimeout: 10s`) or client `offline` event | Player marked `RECONNECTING` / `DISCONNECTED`; **seat & hand preserved**; match stays active on current phase | Client retries silently (exponential backoff `0.5s → 1s → 2s → 4s → max 10s` + jitter); re-auths via `sessionToken`; receives full snapshot | No auto-kick; peers see amber badge |
| **Mobile app switch / screen lock (iOS/Android)** | `visibilitychange` fires on resume | Socket often closed by OS; client checks socket health immediately on `visible` | Immediate reconnect attempt + `sync:request` without waiting for backoff timer | Instant resume feels native |
| **Manual browser refresh (`F5` / pull-to-refresh)** | `sessionToken` stored in `HttpOnly` cookie or `sessionStorage`/`localStorage` (scoped) | Old socket drops briefly | Page loads `/room/:code`, attaches existing `sessionToken`, skips Join screen, receives full snapshot | Seamless continuity |
| **Host disconnects in Lobby or Match** | Same heartbeat detection | Other players see *"Host reconnecting..."* | If Host returns within grace window (`45 s`, configurable), keeps Host crown | After `45 s`, Host transfers automatically to longest-present connected player (`FR-027`) |
| **Non-host disconnects on their own turn** | Heartbeat detection | Turn remains assigned to disconnected seat; table shows *"Waiting for [Name] to reconnect..."* | Player reconnects and finishes turn | v1.0: Host may wait, pause, or kick. v1.3+: Optional turn timer executes safe auto-play. v2.0+: Optional bot takeover. |
| **Server restarts / container crash** | All sockets drop simultaneously | Clients enter backoff retry loop (`Reconnecting to table...`) | Server boots, reloads active rooms + latest PostgreSQL snapshots (`isPaused` optional safety flag), accepts rebinds, resumes exact trick/turn | Active rooms preserved up to 24 h |
| **Kicked or expired session** | Server rejects handshake with `AUTH_REVOKED` / `ROOM_EXPIRED` | Client stops retrying immediately! | Displays clean terminal message + button back to `/` | No infinite reconnect storm |

## 3. Reconnection Handshake Sequence

```mermaid
sequenceDiagram
    participant C as Reconnecting Client
    participant S as Server (Socket.IO)
    participant Q as Room Lock Queue

    C->>S: Connect + auth { roomCode, sessionToken }
    S->>S: Verify sessionToken hash & room active
    alt Invalid / Kicked / Expired
        S-->>C: Reject (`AUTH_REVOKED` / `ROOM_EXPIRED`)
        C->>C: Stop retry & show clear banner
    else Valid Session
        S->>Q: Enqueue rebind(seatId, socketId)
        Q->>Q: Cancel disconnect/host-transfer timer
        Q->>Q: Mark seat CONNECTED (replace stale socket if any)
        Q->>C: Emit `room:snapshot` (full sanitized state + stateVersion)
        Q-->>S: Broadcast `room:player_connection` to peers
        C->>C: Reconcile UI, unlock pending inputs, clear banner
    end
```

## 4. Client Resilience Rules

- **Never wipe the table on temporary disconnect:** Keep last-known board rendered beneath a subtle amber banner so players retain context.
- **Pending command recovery:** If a player clicked Play Card right as Wi-Fi died, client stores `lastPendingCommandId`; after reconnect snapshot arrives, check whether `stateVersion` / hand already reflects the play (and if needed, let user tap again safely — never blindly double-fire stale moves after a long outage!).
- **Heartbeat feedback:** Display a subtle connection dot (green / amber / red) in the HUD so players spot bad connections early.

## 5. Dependencies

- [MULTIPLAYER_SPECIFICATION.md](MULTIPLAYER_SPECIFICATION.md)
- [REALTIME_SYNCHRONIZATION.md](../05-technical-architecture/REALTIME_SYNCHRONIZATION.md)
- [BACKUP_RECOVERY.md](../08-deployment-operations/BACKUP_RECOVERY.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial reconnection matrix, handshake flow, and host-failover spec. |
