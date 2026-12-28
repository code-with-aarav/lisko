---
title: "Changelog"
document_id: "LSK-DOC-003"
version: "0.2.0"
status: "ACTIVE"
owner: "Project Management"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Changelog

All notable changes are recorded here ([Keep a Changelog](https://keepachangelog.com/) style).

## [Unreleased] — Phases 1–5 Complete (Pre-Release)

### Added
- **Friends edition look (`DEC-021`):**
  - *Look:* a comic style across every screen, with the Anybody font bundled instead of loaded from Google Fonts.
  - *Home:* an animated home page with the friends, their memories, a hand to try and a full menu. It replaces the sidebar.
  - *Avatars:* cartoon avatars of the twelve friends, kept in an encrypted vault behind a group password. Skipping the password still lets anyone play.
  - *Play:* name, avatar, create and join on one screen.
  - *Lobby:* room code block, seat tiles with faces, and game mode cards.
  - *Table:* players across the top with their faces, big guess buttons, the hand in a red tray, and the chat docked at the side.
  - *Sound:* a music loop made in the browser, and a clip slot for every big moment: drop `exact.mp3`, `miss.mp3` and so on into `apps/web/public/sounds`. Each has its own switch in Preferences.
- **Livelier table and Chaos Rounds (`DEC-020`, `FR-059`–`FR-061`):**
  - *Chaos Rounds* (optional): a random twist every round. The new *Total Chaos* mode adds all special cards and 3 risks.
  - *Table:* a lit table, a fanned hand, art on every special card, on-target markers, exact-guess streaks, bigger effects and animated round results.
  - *Phones:* the players, pile and hand come first, with chat below.
  - *Fixed:* ambushed and hedgehogged cards keep their color.
- **Owner backlog (`DEC-019`, `FR-043`–`FR-058`):**
  - *Host controls:* card history (off / finished / all), spectators, bots for absent players, stopwatch, risks per player, and kicking mid-match (the round is dealt again).
  - *Accounts:* leaderboard with clans and rivals, *Stay signed in*, optional Google sign-in, and clearing stored data.
  - *Table:* card zoom, hand sorting, last-trick peek, quick phrases, keyboard play, special-card animations, trick sweep, and richer sounds.
  - *Artwork:* card images are served as WebP and preloaded.
  - *Podium:* superlatives, plus text and image recaps.
  - *Other:* optional GIPHY GIFs in chat and home-screen install. Round results no longer fill the screen with green or red.
  - Database migration `v4` runs automatically on the next start.
- **Full-stack monorepo (`DEC-010`):** React 18 + Vite 6 + Tailwind v4 (`apps/web`), Express 5 + Socket.IO 4 + `pg` (`apps/server`), pure `@lisko/game-engine`, Zod `@lisko/shared`.
- **Canonical live specs (`specs/`):** 6 synchronized specs covering rules, card catalog (`60–102`), trick resolution, scoring, multiplayer/state, and UI bindings.
- **Gameplay & modes:** 18 special cards, 5 Room Challenges (`DEC-009`), `Battle Royale` (3 lives + Sudden Death), `Teams` (balanced `2v2`/`3v3` + `room:set_team` + `winningTeam`), `Risk it!` / `Secret risking`, `Secret guessing`, `Twister`, `Until The Bitter End`, `DEC-004` shared-rank tiebreaker.
- **Multiplayer reliability:** `schema_migrations` (`v1`–`v3`), `room_snapshots` debounced persistence & boot recovery, enriched `matches` metadata, `saveCompletedMatchWithRetry`, configurable `turnTimerSeconds` (`0|30|45|60`), 50-msg `room:chat_history` replay, graceful shutdown, `packages/*` dev watch.
- **UI/UX:** Modular components (`GameTableView`, `InGameChatDrawer`, `LobbySpecialRules`, `PreferencesModal` w/ `AvatarPicker`, `RoundScoringModal`, `PodiumModal`, `NamePromptModal`, `ErrorBoundary`), `Lock room` & `Max players` lobby controls, `serverNow` clock-skew adjustment, scoped `Anaconda` reveal burst, dark-only palette.
- **Security & QA:** Async `crypto.scrypt`, shared `/preview` + `/join` `10/min/IP` lockout, `TRUST_PROXY`, CSP/HSTS, CSRF `Origin`/`Referer` check, `auth_sessions` 30-day TTL + sweep, verified Postgres TLS default (`DATABASE_CA_CERT`), rate-limiter eviction, per-IP room cap (`5`), `GET /api/v1/ready`, ESLint flat config, GitHub Actions CI, Vitest + RTL web tests, and Playwright 2-player E2E smoke test.

- **Rejoin (`FR-041`, `AC-019`):** players who leave an unfinished room can return to the same seat from a home page banner, the room code screen, or the room link.
- **Deployment:** `render.yaml` Blueprint running the existing `Dockerfile` as one same-origin service (`ADR-009`). `vercel.json` makes `lisko.vercel.app` the public address by proxying `/api` and `/socket.io` to that service and serving `/room/CODE` links.

### Fixed
- **Rules:** a stolen card no longer overwrites the victim's `Raccoon` slot (`ENG-011`); `Secret risking` no longer leaks through `riskUsed` (`ENG-012`); `Twister` keeps the round-starter flag on the right player (`ENG-013`); `Battle Royale` ranks the survivor first (`ENG-014`); a fully destroyed pile is no longer blamed on `Salamander` (`ENG-015`).
- **Server:** request limits follow the real player on Render (`SEC-008`); JSON errors for bad JSON and malformed cookies (`BE-008`); `/ready` reports `memory` without a database (`BE-009`); host passes on when players return but the host does not (`BE-010`); dropped database connections no longer crash the server (`BE-011`); leaving a lobby frees the seat (`BE-012`, `FR-042`); one corrupt saved room no longer blocks startup (`BE-013`); missing assets and API paths return `404` (`BE-014`); migrations apply atomically.
- **Web:** invite links work while another room is stored; eliminated `Battle Royale` players see neutral round results; Vercel pages send the same kinds of security headers as the server.
- **Dependencies:** `zod` 4, `vitest` 4, `jsdom` 30 and `vite` 6.4.6 clear all 18 advisories reported by `pnpm audit`.
- Create/join/login on a host without the game server now shows a clear "Game server is not reachable" message instead of a raw JSON parse error.
- `Anaconda` hidden-card `eventLog`/prompt leaks and deferred reveal queue (`ENG-001`, `ENG-002`, `SEC-001`).
- `Battle Royale` Round 11+ Hook Rule against active hand size (`ENG-003`).
- `Raccoon` vs active `Anaconda` guard (`ENG-004`), consumed physical card tracking via `pendingDiscardThisRound` (`ENG-005`), `MAX_CHAIN_DEPTH` log (`ENG-006`), `BR` + `UTBE` mutual exclusion (`ENG-007`), `destroyedBy` card badge attribution.
- Server `.env` loading via `--env-file-if-exists=.env` (`STR-004`), `room:rename` `LOBBY`-only guard (`BE-002`), duplicate `bindSocket` emit (`BE-005`), `room.avatars` kick cleanup (`BE-007`).
- Stale Squirrel toast, hardcoded `/10 exact` podium rows, `detectModeCard`, `Escape` handling, `/room/CODE` pre-validation, cached `/preview` reuse, reconnecting reload view, and 4 broken `card_inventory.xlsx` links.

### Removed
- Room passcodes & invite tokens (`DEC-018`), built-in video/audio chat (`DEC-008`), Light theme toggle, stubbed `Become Spectator`, no-op analytics toggle, unverified testimonials, leftover `specs.zip`, unused `@lisko/server` `zod` dep, dead `pendingTrickAfterPrompt` & legacy `ErrorCode` values.

## [0.1.0] - 2026-12-25

### Added
- Initial Phase 0 documentation foundation and reverse-engineering registry.
