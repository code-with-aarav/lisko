---
title: "User Stories"
document_id: "LSK-DOC-044"
version: "0.1.0"
status: "DRAFT"
owner: "Product"
created: "2026-12-25"
last_updated: "2026-12-25"
---

> [!WARNING]
> **Superseded / Archived (Phase 0):** This draft retains legacy Phase 0 references (e.g. Vue 3, Drizzle ORM, global gate, passcodes/invite tokens, or `TRUMP_SELECTION`). Treat [`specs/`](../../specs/GAME_RULES.md) as the canonical live technical specification for the current React 18 / Express 5 / plain `pg` / 6-letter room-code implementation.

# User Stories

## 1. Document Purpose

Translates product and functional requirements into concise, persona-anchored user stories (`US-001`–`US-024`) mapped directly to acceptance criteria in [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md).

## 2. MVP Stories (`Must Have` — v1.0)

| ID | Story | Linked PRD / FR / AC |
|---|---|---|
| **US-001** | As **Maya (Host)**, I want to create a private room and copy a shareable invite link/code so that only my invited friends can join. | `PRD-001`, `FR-001`–`FR-003`, `AC-001` |
| **US-002** | As **Devon (Guest)**, I want to join a room using just a display name (and optional passcode) so that I can play immediately without registering an account. | `PRD-002`, `FR-005`, `AC-002` |
| **US-003** | As **Maya (Host)**, I want to pick Classic or Beginner mode, lock the room, kick unwanted guests, start the match without manual Ready checks, and trigger a rematch afterward. | `PRD-003`, `FR-006`–`FR-008`, `FR-023`, `AC-003` |
| **US-004** | As **Sam (Regular)**, I want the deck to match the 60-card Lisko base deck and enforce Classic's last-guesser restriction (skipping Round 1) or Beginner's unrestricted guessing so gameplay feels faithful. | `PRD-004`, `PRD-005`, `FR-009`–`FR-012`, `AC-004`, `AC-005` |
| **US-005** | As **Sam (Regular)**, I want following-suit rules, Dragon/Snake exceptions, trick winners, and scoring (`+20+10×won` / `−10×\|diff\|`) enforced by the server so every round is undeniably fair. | `PRD-006`, `FR-013`–`FR-015`, `AC-006` |
| **US-006** | As **Sam (Regular)**, I want opponents' hands and deck order completely hidden from my browser network payloads so nobody can accidentally or intentionally peek. | `PRD-007`, `FR-017`, `AC-007` |
| **US-007** | As **Devon (Mobile Guest)**, I want unplayable cards dimmed with a brief reason and a tap-to-preview + confirm button so I never mis-play an illegal or unintended card on my phone. | `PRD-009`, `PRD-010`, `FR-019`, `AC-009` |
| **US-008** | As **Devon (Mobile Guest)**, I want my seat and hand preserved automatically when I switch apps or briefly lose Wi-Fi so I resume seamlessly without ruining game night. | `PRD-008`, `FR-025`–`FR-029`, `AC-008` |
| **US-009** | As **Priya (Accessibility)**, I want distinct suit emblem shapes, keyboard-only playability, readable contrast, and reduced-motion support so I can play comfortably alongside everyone. | `PRD-009`, `FR-024`, `AC-009` |
| **US-010** | As **Devon (Newcomer)**, I want an in-game Rules drawer, round scoreboard, and top-3 podium at match end so I always know how scoring works and who won. | `PRD-010`, `FR-016`, `FR-022`, `AC-010` |
| **US-011** | As **Alex (Owner)**, I want active match snapshots persisted to PostgreSQL so a brief server restart never destroys a match in progress. | `PRD-011`, `FR-030`, `AC-011` |
| **US-012** | As **Maya (Host)**, I want duplicate rapid clicks on Play Card or Start Game to execute at most once so nobody double-plays or corrupts state. | `PRD-008`, `FR-020`, `FR-021`, `AC-012` |
| **US-013** | As **Maya (Host)**, if I accidentally lose connection for a long time, I want Host privileges to transfer safely to another friend so the room is never deadlocked. | `PRD-008`, `FR-007`, `FR-027`, `AC-013` |
| **US-014** | As **Alex (Owner)**, I want original vector cards, clean motion, and muteable audio with zero copied `playlisko.com` artwork so the app is legally clean. | `PRD-012`, `NFR-019`, `AC-014` |

## 3. Post-MVP Stories (`Should Have` / `Could Have` — v1.1 – v2.0)

| ID | Story | Release |
|---|---|---|
| **US-015** | As **Sam**, I want verified Wave 1 special cards (Hedgehog, Iguana, Chameleon, Egg, Golden Egg, Lizard Wizard, T-Rex) available via room toggles. | v1.1 |
| **US-016** | As **Sam**, I want verified Wave 2 special cards (Crocodile, Raccoon, Copycat, Golden Retriever, Unicorn, Komodo Dragon, Anaconda, Squirrel, Armadillo, Salamander) with accurate precedence rules. | v1.2 |
| **US-017** | As **Maya**, I want Battle Royale, Candy Mountain, Go Big Or Go Home, and Custom deck modes. | v1.1–v1.2 |
| **US-018** | As **Devon**, I want to tap quick emoji reactions on dramatic card plays. | v1.1 |
| **US-019** | As **Maya**, I want to save named house-rule presets so Friday night setup takes one click. | v1.3 |
| **US-020** | As **Maya**, I want optional turn timers and a Pause button when someone steps away briefly. | v1.3 |
| **US-021** | As **Devon**, I want optional host-toggleable private room text chat inside the table drawer. | v1.3 |
| **US-022** | As **Sam**, I want an optional lightweight profile tracking our friend group's match history, win rate, and bid accuracy. | v1.3 |
| **US-023** | As **Devon**, I want a 5-round solo practice mode against simple AI bots to learn special cards before game night. | v2.0 |
| **US-024** | As a **7th friend**, I want to spectate a full 6-player match without seeing anyone's hidden hand. | v2.0 |

## 4. Dependencies

- [PRD.md](../01-product-strategy/PRD.md)
- [FUNCTIONAL_REQUIREMENTS.md](FUNCTIONAL_REQUIREMENTS.md)
- [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md)

## 5. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Product | Initial 24 user stories linked to PRD/FR/AC. |
