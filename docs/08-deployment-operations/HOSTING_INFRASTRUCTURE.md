---
title: "Hosting Infrastructure"
document_id: "LSK-DOC-087"
version: "0.1.0"
status: "DRAFT"
owner: "Operations"
created: "2026-12-25"
last_updated: "2026-12-25"
---

# Hosting Infrastructure

## 1. Document Purpose

Compares **minimum practical, low-cost** hosting options for a private 2–6 player card game (1–3 concurrent rooms, ~5–30 invited friends). Prices below are **rough illustrative ranges** — verify current provider pricing before purchasing!

## 2. Hosting Option Evaluation

| Option | App Runtime | PostgreSQL | Est. Monthly Cost Tier | WebSocket / Always-On | Pros | Cons |
|---|---|---|---|---|---|---|
| **A. Managed PaaS (e.g., Railway / Fly.io / Render)** | Single Docker container (512 MB–1 GB RAM) | Managed Postgres add-on (or Neon/Supabase free/starter) | ~\$0–\$10–\$15/mo *(check current pricing!)* | Good (avoid aggressive sleep-to-zero mid-match!) | Zero Linux patching, auto TLS, easy deploys/rollbacks | Free tiers may sleep or have DB limits |
| **B. Single Small VPS (e.g., Hetzner / DigitalOcean) + Docker Compose** | Node container + Caddy auto-HTTPS | Postgres 16 on persistent volume | ~\$5–\$8/mo *(check current pricing!)* | Excellent (always-on, no cold starts) | Lowest cost for 24/7 always-on, full control, SQLite also viable (`ADR-004`) | Owner handles OS updates, firewall, automated backup cron |
| **C. Serverless Functions (e.g., Vercel / Lambda)** | Stateless functions | Managed Postgres | ~\$0/mo | **Poor fit** for long-lived Socket.IO rooms | Great for static SPAs | Requires separate WS broker/Durable Objects — unnecessary complexity! |

## 3. Recommended Baseline Topology (`PROPOSED` — Confirm Before Phase 1 Deploy)

- **Recommended default:** **Option A** (managed container PaaS with always-on single small instance + managed Postgres) if minimizing sysadmin time, **OR Option B** (small VPS + Caddy + Docker Compose) if minimizing recurring cost and comfortable with basic Linux admin.
- **Region choice:** Pick the single geographic region closest to the majority of the friend group (typically < 80 ms RTT).
- **Avoid sleep-on-idle tiers during active play:** Cold-start sleeping kills open WebSocket connections unexpectedly!
- **Domain:** Custom cheap subdomain (e.g., `lisko.example.com` or platform subdomain) with TLS and `noindex` header (`SECURITY_ARCHITECTURE.md`).

## 4. Capacity Sizing (Generous Headroom)

- 1–20 concurrent rooms × ~50 KB RAM/room ≈ **< 50 MB** game state RAM.
- 1 shared vCPU + **512 MB – 1 GB RAM** + **1–5 GB DB disk** handles private usage comfortably with huge margin (`NFR-004`).

## 5. Open Infrastructure Questions

- `OQ-006`: Expected friend-group headcount & geography (region choice).
- `DEC-006`: Choose Option A (Managed PaaS) vs Option B (VPS + Caddy).

## 6. Dependencies

- [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md)
- [TECH_STACK.md](../05-technical-architecture/TECH_STACK.md)
- [NON_FUNCTIONAL_REQUIREMENTS.md](../04-functional-requirements/NON_FUNCTIONAL_REQUIREMENTS.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Operations | Initial lean hosting comparison for private friend-group scale. |
