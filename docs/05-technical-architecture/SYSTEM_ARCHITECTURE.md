---
title: "System Architecture"
document_id: "LSK-DOC-056"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# System Architecture

## 1. Document Purpose

Presents the high-level C4-style architecture of the **proposed** private Lisko system, showing deployable components, data boundaries, and runtime responsibilities.

## 2. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Player Browsers (Desktop / Tablet / Mobile)"]
        Web1["Player A (Vue 3 SPA)"]
        Web2["Player B..F (Vue 3 SPA)"]
    end

    subgraph Edge["TLS / Reverse Proxy (Managed PaaS or Caddy/Nginx)"]
        TLS["HTTPS + WSS Termination\nSecurity Headers"]
    end

    subgraph App["Single Node.js Service (Modular Monolith)"]
        HTTP["Express REST API\n(Health, Room Create/Join, Rules, Stats v1.3)"]
        WS["Socket.IO Gateway\n(Auth Handshake, Rate Limit, ACK)"]
        Coord["Room Coordinator\n(Per-Room Async Lock Queue\n+ Idle Timers + Projector)"]
        Engine["Pure Game Engine Package\n(Deterministic FSM, Rules, Scoring)"]
        Repo["Persistence Layer\n(Drizzle ORM / SQL)"]
        Static["Static Web Bundle\n(Built Vite SPA — optional same-origin)"]
    end

    DB[("PostgreSQL 16+\nRooms, Matches, Snapshots,\nRounds, Audit/Stats")]

    Web1 & Web2 <-->|"HTTPS / WSS"| TLS
    TLS <--> Static & HTTP & WS
    HTTP --> Coord
    WS --> Coord
    Coord -->|"Pure (state, cmd, rng)"| Engine
    Coord --> Repo
    Repo <--> DB
```

## 3. Architectural Style: Modular Monolith

A single deployable Node.js process serving both REST + Socket.IO (and optionally the static built Vite SPA for ultra-simple **same-origin cookies & zero CORS headaches!**) gives:
- Lowest operational cost and simplest deployment.
- Atomic in-memory per-room command serialization without distributed locking.
- Clean internal workspace boundaries (`packages/shared`, `packages/game-engine`, `apps/server`, `apps/web`) so any package can evolve independently later.

## 4. Workspace Boundary Rules

```mermaid
flowchart LR
    Shared["packages/shared\n(DTOs, Zod Schemas, Card IDs, Error Codes)"]
    Engine["packages/game-engine\n(PURE TS — zero I/O, zero Vue/Node/DB)"]
    Server["apps/server\n(Express, Socket.IO, Room Actor, Drizzle)"]
    Web["apps/web\n(Vue 3, Pinia, Tailwind, Audio/Anim)"]

    Engine --> Shared
    Server --> Engine
    Server --> Shared
    Web --> Shared
```

**Strict invariant:** `apps/web` **never** imports `packages/game-engine` directly to decide rule validity or calculate authoritative scores (may share pure display helpers or constants from `packages/shared` only — `PP-03`, `NFR-014`).

## 5. Runtime Data Flow (Card Play Example)

1. Player clicks Play → `apps/web` locks hand UI, sends `game:play_card { commandId, cardInstanceId }` over WSS.
2. `Socket.IO Gateway` verifies session binding, rate-limits, validates payload with Zod.
3. `Room Coordinator` acquires `withRoomLock(roomId)`, checks idempotency cache, calls pure `applyCommand(state, cmd, rng)`.
4. If rejected → returns `{ ok: false, code: 'MUST_FOLLOW_SUIT' }` to sender only; no mutation.
5. If accepted → increments `stateVersion`, persists snapshot to PostgreSQL (before ACK on critical transitions), generates **individual sanitized projections** per connected seat, broadcasts `game:state_update` to each socket, and returns ACK `{ ok: true, stateVersion }`.

## 6. Key Failure Domains

| Failure Domain | Blast Radius | Mitigation |
|---|---|---|
| One player's bad Wi-Fi | Single seat | Seat preserved, silent WS reconnect + snapshot (`RECONNECTION_HANDLING.md`). |
| Bug in one room command | Single room | Try/catch around room actor rolls back unapplied state, logs structured error, returns safe error code. |
| Node process restart | Brief disconnect for active rooms | Boot loader hydrates active rooms from PostgreSQL snapshots. |
| PostgreSQL brief outage | Persistence paused / writes fail | Critical mutations fail loudly with retryable error (never silently lie that match is saved). |

## 7. Dependencies

- [TECH_STACK.md](TECH_STACK.md)
- [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md)
- [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md)
- [GAME_ENGINE_ARCHITECTURE.md](GAME_ENGINE_ARCHITECTURE.md)

## 8. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial modular-monolith system architecture. |
