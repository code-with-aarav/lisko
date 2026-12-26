---
title: "Rate Limiting"
document_id: "LSK-DOC-067"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Rate Limiting

## 1. Document Purpose

Defines lightweight, NAT-friendly rate limits preventing brute-force passcode guessing, room spam, and accidental WebSocket flood loops — without falsely blocking 6 friends playing together on the **same home Wi-Fi IP**!

> [!IMPORTANT]
> **Home-Wi-Fi / LAN Gotcha:** During in-person game nights, all 6 players often share **one single public IP address**. Limits on authenticated room gameplay must therefore key on **`sessionId`**, not solely on IP!

## 2. Provisional Rate-Limit Policy

*(Tune after Private Beta real traffic observations.)*

| Endpoint / Event | Key | Limit | Window | Action on Breach |
|---|---|---|---|---|
| `POST /api/v1/gate/unlock` | IP | 10 attempts | 15 min | `429 RATE_LIMITED` + `Retry-After` |
| `POST /api/v1/rooms` | IP (or gate session) | 10 rooms | 15 min | `429 RATE_LIMITED` |
| `POST /api/v1/rooms/:code/join` | IP | 10 **failed** attempts | 1 min | `429 RATE_LIMITED` (successful joins do not count; `DEC-017`) |
| `GET /api/v1/rooms/:code/preview` | IP | 60 reqs | 5 min | `429 RATE_LIMITED` |
| WS Handshake upgrades | IP | 40 connects | 1 min | Reject upgrade transiently (allows 6 NAT friends reconnecting!) |
| `game:*` mutating commands | `sessionId` | 20 events | 10 s | ACK `RATE_LIMITED` (plenty for normal play, stops loops) |
| `lobby:update_config` / `lock` | `sessionId` | 15 events | 10 s | ACK `RATE_LIMITED` |
| `sync:request` | `sessionId` | 6 reqs | 10 s | ACK `RATE_LIMITED` |
| `social:react` (v1.1) | `sessionId` | 5 reactions | 5 s | Drop excess silently / ACK `RATE_LIMITED` |
| `chat:send` (v1.3) | `sessionId` | 8 messages | 10 s | ACK `RATE_LIMITED` |

## 3. Implementation Notes

- Use simple in-memory sliding-window/token-bucket (e.g., `express-rate-limit` for HTTP + lightweight Map limiter for WS) since single Node.js instance (`PP-08`).
- Respect `TRUST_PROXY` env var accurately when behind reverse proxy/PaaS so `req.ip` reads the real client IP without allowing spoofed `X-Forwarded-For` headers.
- Periodically sweep expired buckets to avoid slow memory leaks.

## 4. Dependencies

- [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md)
- [ENVIRONMENT_VARIABLES.md](../08-deployment-operations/ENVIRONMENT_VARIABLES.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial NAT-friendly HTTP and WebSocket rate-limiting policy. |
| 0.2.0 | 2026-12-26 | Engineering | Updated `POST /api/v1/rooms/:code/join` to 10 failed attempts per minute per IP (`DEC-017`). |
