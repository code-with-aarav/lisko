---
title: "Performance Testing"
document_id: "LSK-DOC-084"
version: "0.1.0"
status: "DRAFT"
owner: "QA"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Performance Testing

## 1. Document Purpose

Defines lightweight, realistic performance verification aligned to our private-app scale (`NFR-001`–`NFR-004`) without wasteful enterprise load-testing rigs.

## 2. Provisional Target Budgets (Verify Once Built)

| Metric | Target Budget | Measurement Tool | Current Result |
|---|---|---|---|
| Server command → DB persist → broadcast (p95, local/same-region) | ≤ 100 ms (`NFR-001`) | Node perf timer / Socket.IO benchmark | NOT MEASURED |
| Concurrent rooms on 1 modest Node instance (512 MB–1 GB RAM) | ≥ 20 rooms / 120 players (`NFR-004`) | Synthetic Socket.IO bot script | NOT MEASURED |
| Client initial JS bundle on `/` (gzipped) | ≤ 250 KB (`NFR-002`) | `vite build` output / bundle visualizer | NOT MEASURED |
| Card image payload (MVP SVG/WebP) | ≤ 40 KB per special illustration | Build asset check | NOT MEASURED |
| Steady-state memory across 50 sequential completed/expired rooms | No monotonic upward leak | Node `process.memoryUsage().rss` soak test | NOT MEASURED |
| Mobile UI responsiveness (mid-range phone) | Smooth animations, zero input lag | Chrome DevTools 4× CPU throttle | NOT MEASURED |

## 3. Soak / Memory-Leak Test (Critical for Long-Lived Node Server)

Simulate 50 rooms creating → playing 10 rounds → disconnecting → expiring via accelerated TTL. Confirm:
- `roomManager.size` returns to `0`.
- All `setTimeout` / `setInterval` handles cleared on room close.
- Heap usage returns near baseline after GC.

## 4. Database Query Checks

- Verify `EXPLAIN` on startup room hydration query and `room_sessions(token_hash)` lookup uses indexes (no full table scans).
- Confirm typical `match_snapshots.state_json` size stays `< 25 KB` even with 6 players in Round 10 (with Wave 2 specials).

## 5. Dependencies

- [NON_FUNCTIONAL_REQUIREMENTS.md](../04-functional-requirements/NON_FUNCTIONAL_REQUIREMENTS.md)
- [HOSTING_INFRASTRUCTURE.md](../08-deployment-operations/HOSTING_INFRASTRUCTURE.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | QA | Initial private-scale performance budgets and soak test plan. |
