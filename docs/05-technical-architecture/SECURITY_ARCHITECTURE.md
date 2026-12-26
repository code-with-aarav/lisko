---
title: "Security Architecture"
document_id: "LSK-DOC-065"
version: "0.1.0"
status: "DRAFT"
owner: "Engineering"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# Security Architecture

## 1. Document Purpose

Provides a pragmatic STRIDE-style threat model and defense-in-depth checklist scaled for a private multiplayer web card game.

## 2. Threat Model & Mitigations

| Threat | Example Attack | Mitigation | Priority |
|---|---|---|---|
| **Information Disclosure (Game Cheat)** | Player inspects DevTools WS frames to read opponent hands or deck order. | Strict per-seat server projection (`projector.ts`); automated privacy tests (`TC-023`). | Critical |
| **Unauthorized Room Entry** | Stranger guesses a 6-letter (`A–Z`) room code or crawls URLs. | No public room directory, `X-Robots-Tag: noindex`, `robots.txt: Disallow /`, 10 failed joins/min/IP rate limit (`DEC-017`, `DEC-018`; invite token & passcode intentionally omitted for private personal use). | High |
| **Privilege Escalation** | Guest emits `lobby:kick_player` or `lobby:start_match` via DevTools. | Server checks `session.id === room.host_session_id` inside room lock on every event. | Critical |
| **Rule Tampering / Forged Move** | Client emits `game:play_card` with out-of-turn card, fake rank, or illegal suit. | Server ignores client-claimed card attributes; validates `cardInstanceId` strictly against server hand & engine rules. | Critical |
| **XSS / HTML Injection** | Malicious display name or chat message (`<img src=x onerror=...>`). | Strict length/type Zod check, zero `v-html` on user strings, strict CSP header (`default-src 'self'`). | High |
| **DoS / Brute Force** | Flooding room creation, passcode guesses, or giant WS payloads. | Per-IP & per-session rate limiting (`RATE_LIMITING.md`), 64 KB WS buffer cap, 16 KB JSON body limit. | Medium |
| **CSRF / Cross-Origin WS Hijack** | Malicious site opens WS/POST using victim's cookies. | `SameSite=Lax`, strict `Origin` allowlist check on HTTP mutations & Socket.IO handshake. | High |
| **SQL Injection** | Crafted room code or display name. | Parameterized queries via Drizzle ORM exclusively; zero string-interpolated SQL. | Critical |
| **Secret / Credential Leak** | Committing `.env`, logging `sessionToken` or `passcode` plaintext. | `.env` gitignored, `.env.example` placeholders only, Pino redaction rules (`logger.ts`), hashed tokens in DB. | High |
| **Dependency Supply Chain** | Compromised npm package. | Lockfile committed, minimal dependencies (`DEPENDENCY_MANAGEMENT.md`), automated `pnpm audit` in CI. | Medium |

## 3. Baseline HTTP Security Headers (Helmet)

- `Content-Security-Policy`: `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'` (tighten further at build time); `connect-src 'self' wss:`; `frame-ancestors 'none'`; `base-uri 'self'`.
- `Strict-Transport-Security`: `max-age=31536000; includeSubDomains` (production HTTPS only).
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`
- `X-Robots-Tag: noindex, nofollow, noarchive` (keeps private instance out of search engines!).

## 4. Security Verification Gate

Before inviting friends in Beta, verify:
- [ ] Privacy projection test proves zero opponent card/deck leaks.
- [ ] Non-host rejected on all host events.
- [ ] No `v-html` with dynamic data anywhere in `apps/web`.
- [ ] `pnpm audit --prod` has no unresolved high/critical issues.
- [ ] Secrets rotated & absent from git history.

## 5. Dependencies

- [AUTHENTICATION_AUTHORIZATION.md](AUTHENTICATION_AUTHORIZATION.md)
- [RATE_LIMITING.md](RATE_LIMITING.md)
- [PRIVACY_POLICY_REQUIREMENTS.md](../10-legal-compliance/PRIVACY_POLICY_REQUIREMENTS.md)

## 6. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Engineering | Initial STRIDE threat model and HTTP/WS hardening checklist. |
