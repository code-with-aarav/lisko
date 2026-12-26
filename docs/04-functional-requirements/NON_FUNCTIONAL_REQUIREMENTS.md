---
title: "Non-Functional Requirements"
document_id: "LSK-DOC-043"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Non-Functional Requirements

## 1. Document Purpose

Defines quality attributes (performance, reliability, security, privacy, maintainability, compatibility, and accessibility) scaled realistically for a **private friend-group web app** (~5–30 total users, 1–3 concurrent rooms, 2–6 players/room).

## 2. NFR Registry (`NFR-001` – `NFR-020`)

| ID | Category | Requirement | Verification Target | Rationale |
|---|---|---|---|---|
| **NFR-001** | Performance | Server command validation + state broadcast p95 processing time (excluding network RTT) ≤ **100 ms** for 6-player rooms. | Vitest/k6 benchmark (`PERFORMANCE_TESTING.md`) | Keeps card plays feeling crisp and instantaneous. |
| **NFR-002** | Performance | Initial web bundle (gzipped JS on `/` before heavy post-MVP assets) ≤ **250 KB** target for fast mobile load. | Vite build analyzer | Friends join from phones on mobile data. |
| **NFR-003** | Performance | Client renders table & hand updates smoothly (target 60 fps desktop / ≥ 30 fps mid-range mobile) using GPU-only `transform`/`opacity` animations. | Browser DevTools perf profile | Prevents jank during trick animations. |
| **NFR-004** | Scalability | Single Node.js instance comfortably handles ≥ **20 concurrent active rooms** (120 players) without horizontal clustering. | Load test | Far above expected 1–3 concurrent rooms with cheap single-node ops. |
| **NFR-005** | Security | **Zero opponent-hand / deck-order leaks** in any REST response, WebSocket payload, or server error log. | Automated privacy-projection tests (`TC-023`) | Core multiplayer fairness invariant (`PP-03`). |
| **NFR-006** | Security | All client inputs validated via strict schema (e.g., Zod); HTTPS/WSS enforced in production; CSP, HSTS, `Referrer-Policy: no-referrer`, Helmet headers configured. | Security checklist + OWASP ZAP smoke | Protects private sessions & prevents XSS/injection. |
| **NFR-007** | Reliability | Active match state survives Node.js process restart with **zero lost completed tricks/scores** (`RPO = 0` committed events; brief reconnect pause allowed). | Restart recovery test (`TC-027`) | Protects 45-minute game nights. |
| **NFR-008** | Availability | Target **99%+ uptime** during evening play hours on lean managed hosting (planned maintenance announced beforehand). | Uptime health-check ping | Realistic for private non-SLA hobby app (`PP-08`). |
| **NFR-009** | Reconnect | Automatic client reconnection resumes active session within **5 s** of network restoration under normal conditions. | Throttled/offline Playwright test | Directly solves `OBS-023` pain point. |
| **NFR-010** | Compatibility | Latest 2 stable releases of Chrome, Edge, Firefox, Safari (macOS & iOS), and Chrome Android. | Cross-browser smoke matrix | Covers desktop, laptop, tablet, mobile (`FACT-002`). |
| **NFR-011** | Responsiveness | Zero horizontal overflow & usable controls from **360×640** to **2560×1440** (using `100dvh` & safe-area insets). | Viewport E2E suite | Essential for mixed-device nights. |
| **NFR-012** | Accessibility | Target **WCAG 2.1 Level AA** contrast, keyboard-only playability, color-independent suit symbols, `prefers-reduced-motion`. | axe + manual audit (`ACCESSIBILITY.md`) | Inclusive for colorblind & keyboard users. |
| **NFR-013** | Privacy | Minimal data collection (display name, match aggregates); **zero** third-party ad/analytics trackers; automated expiry of stale guest rooms/sessions. | Privacy checklist (`DATA_RETENTION.md`) | Private-by-default principle (`PP-04`). |
| **NFR-014** | Maintainability | Pure, decoupled game-engine package with **zero Vue/Express/Socket.IO/DB imports**; strict TypeScript (`strict: true`). | Import boundary lint + `tsc --noEmit` | Enables AI agents & humans to test/modify safely. |
| **NFR-015** | Testability | Deterministic seeded RNG injection into engine; ≥ **90% line/branch coverage** target on core game-engine rules & scoring module. | Vitest coverage report | Critical game logic demands thorough tests. |
| **NFR-016** | Observability | Structured JSON logs with `roomId`, `commandId`, `stateVersion`, error code (never secrets/hands); `/health` & `/ready` endpoints. | Log inspection | Fast debugging when a friend reports a glitch. |
| **NFR-017** | Recovery | Automated daily PostgreSQL backups retained 14 days (target `RTO ≤ 2 h` for private hobby instance; `RPO ≤ 24 h` for historical stats). | Restore drill (`BACKUP_RECOVERY.md`) | Low-cost insurance against disk/DB failure. |
| **NFR-018** | Cost Efficiency | Total baseline infrastructure target low/predictable (free tier to ~\$5–\$15/mo for private usage). | Hosting evaluation | Proportionate to private group (`CON-006`). |
| **NFR-019** | Legal / IP | 100% original code & assets, or OSI/CC0-compatible licensed dependencies documented in `THIRD_PARTY_LICENSES.md`. | License audit script | Avoids copyright/trademark issues (`CON-001`). |
| **NFR-020** | Agent Readiness | Clear modular repo structure, concise docs, reproducible single-command dev/test/typecheck scripts. | Fresh setup dry-run | Supports Antigravity, Claude Code, Codex. |

## 3. Dependencies

- [TECH_STACK.md](../05-technical-architecture/TECH_STACK.md)
- [SECURITY_ARCHITECTURE.md](../05-technical-architecture/SECURITY_ARCHITECTURE.md)
- [PERFORMANCE_TESTING.md](../07-quality-assurance/PERFORMANCE_TESTING.md)

## 4. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial 20 proportional NFRs. |
