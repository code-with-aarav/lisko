---
title: "Original Product Analysis"
document_id: "LSK-DOC-021"
version: "0.3.0"
status: "DRAFT"
owner: "Research"
created: "2026-12-25"
last_updated: "2026-12-26"
---

# Original Product Analysis

> **Authoritative Source:** Single source of truth for **original-product observations** (`OBS-001`–`OBS-040`), research limitations, and evidence classifications regarding `https://playlisko.com/`.

## 1. Document Purpose

Records every factual observation gathered about the reference product **Lisko** (`https://playlisko.com/`) with strict evidence tags, provenance, and explicit documentation of research limitations.

## 2. Research Method & Access Limitation

> [!WARNING]
> **Direct live browser inspection was NOT possible during Phase 0.**
> Attempting to attach the browser subagent to Chrome failed with:
> `Could not find DevToolsActivePort for chrome at C:\Users\PC\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` (`ENOENT`).
> Per project rules, **no navigation or DOM/visual inspection of `playlisko.com` was performed**, and no fabricated visual or interactive details appear anywhere in this repository.

**What evidence WAS collected:** Publicly indexed content from current `playlisko.com` pages (homepage summary, Handbook rules pasted by the owner on 2026-12-26, and creator credits) plus owner-supplied [card_inventory_updated_ranges.xlsx](../../card_inventory_updated_ranges.xlsx). Per `DEC-015`, only **present-day live** behavior is in scope; changelog history and deprecated rules are excluded. Items requiring live browser/playtest confirmation remain `PARTIALLY VERIFIED` or `NOT ACCESSIBLE`.

## 3. Evidence Classification Key

| Status | Meaning |
|---|---|
| `VERIFIED` | Directly observed live in browser or confirmed by multiple primary inspections. *(0 items currently.)* |
| `PARTIALLY VERIFIED` | Supported by indexed public `playlisko.com` text or creator posts; requires live verification of current production behavior. |
| `UNVERIFIED` | Indirect hint or open detail requiring confirmation via live playtest or rules deep-read. |
| `NOT ACCESSIBLE` | Live UI/screen/asset could not be inspected due to missing browser access or requiring 2+ real players / auth. |
| `NOT APPLICABLE` | Feature does not apply to this project. |

## 4. Master Observation Registry (`OBS-001` – `OBS-040`)

| Obs ID | Screen / Area | Description | Evidence Source | Screenshot Ref | URL | Status | Follow-Up Question |
|---|---|---|---|---|---|---|---|
| **OBS-001** | Product Identity | Browser-based online multiplayer trick-taking card game named **Lisko** (Finnish for "lizard"). | Web search index (`playlisko.com`) | None (blocked) | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm live title/branding and current beta label. |
| **OBS-002** | Player Count | Supports 2 to 6 players. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm min/max enforced per mode (e.g., Battle Royale). |
| **OBS-003** | About / Credits | Created in Berlin (2018–2021) by Murat Kemaldar (design & development) and Salla Nevala (artwork). Labeled Beta. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm if Beta label or credit dates changed recently. |
| **OBS-004** | Core Objective | Goal is to win piles (tricks) the **exact** number of times predicted—no more, no less. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm phrasing in live tutorial. |
| **OBS-005** | Round Structure | Standard game consists of 10 rounds; Round *n* deals *n* cards (1 card in Round 1 up to 10 in Round 10). | Web search index (`playlisko.com` rules) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm adaptation for 2–6 players (`OBS-033`). |
| **OBS-006** | Base Deck | 60-card base deck: 4 colors (Red, Blue, Green, Yellow) × 13 numbered Lizard cards (1–13) + 4 Dragons + 4 Snakes. | Web search index (`playlisko.com` rules) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Verify exact card counts & whether special cards add to 60 or replace cards. |
| **OBS-007** | Following Suit | First colored card (numbered Lizard 1–13) played in a trick sets the suit color; followers must match if able. Dragons & Snakes may be played anytime even when holding suit color. | Web search index (`playlisko.com` rules) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm which optional special cards ignore following suit. |
| **OBS-008** | Trick Hierarchy | Standard resolution priority: First Dragon > Highest Trump > Highest First Color (led suit) > Snake (all Snakes → first Snake wins). | Web search index (`playlisko.com` rules) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm interaction with special cards (`OBS-038`). |
| **OBS-009** | **Trump Selection (`DEC-003` APPROVED)** | Trump color is chosen **randomly** each round (no flipped trump card). Outdated static `/rules` text describing a flipped card is discarded per `DEC-015`. | Owner directive (`DEC-003`, `DEC-015`) + `playlisko.com` index | None | `https://playlisko.com/` | APPROVED / PARTIALLY VERIFIED | Confirm live UI indicator & whether "No Trump" ever occurs randomly. |
| **OBS-010** | Guessing / Bid Restriction | Players submit guess before trick play. Classic restricts last guesser so `sum(guesses) != roundTricks` (at least one player must fail). Toggleable rule; exempt in Round 1 and absent in Beginner mode. | Web search index + owner directive (`DEC-015`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm exact UI message shown when a bid is blocked. |
| **OBS-011** | Scoring | Correct guess: `+20` base + `+10 × tricks won`. Incorrect guess: `−10 × \|predicted − actual\|`. Negative scores possible. | Web search index (`playlisko.com` rules) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm whether 0-bid correct = `+20` (yes by formula) & check special bonuses. |
| **OBS-012** | Only-Correct Bonus | Marketing copy notes earning more if you are the "only one" correct, and a "Saboteur" challenge references being the only correct player. No formula confirmed on rules snippet. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Verify if Classic awards bonus points or if this is only challenge/copy (`OBS-040`). |
| **OBS-013** | Trick Lead | Winner of a trick collects the pile and plays the first card of the next trick. | Web search index (`playlisko.com` rules) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm who leads after Salamander ("neither player wins pile"). |
| **OBS-014** | Special Animal Cards | **18** special cards (`card_inventory.xlsx`: 42 default copies / 102 total deck; all OFF by default with individual toggles & custom counts — `DEC-012`): Hedgehog (2), Crocodile (2), Iguana (2), Chameleon (2), Egg (8), Golden Egg (4), Raccoon (4), Copycat (1), Golden Retriever (2), Unicorn (3), Lizard Wizard (4), T-Rex (2), Komodo Dragon (1), Anaconda (1), Squirrel (1), Armadillo (1), Salamander (1), Blizzard (1). See [CARD_CATALOG.md](CARD_CATALOG.md). | Owner-supplied `card_inventory.xlsx` + Handbook text + `playlisko.com` index | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm if any new card exists live beyond these 18. |
| **OBS-015** | Game Modes & Special Rules | Modes indexed: Classic, Beginner, Battle Royale (lives lost on wrong guess, last standing wins), Candy Mountain (10 Unicorns only), Go Big Or Go Home (Komodo Dragon focus), **Paranoia / Random Mode** (randomized specials, no helper card), Custom. **Special rule toggles/options indexed:** **Queen of the Hill** (trump always Chameleon; winning color becomes next trump), **Secret Guessing** (guesses hidden until all submit), **Risk It!** (bonus-point risk option on predictions). | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Inspect live mode selector & Special Rules toggles to confirm exact current presets. |
| **OBS-016** | Practice / AI | Solo 5-round games against simple AI opponents to learn the rules. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm which special cards bots support. |
| **OBS-017** | Tutorial | Interactive step-by-step tutorial on homepage/rules page. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Inspect tutorial steps live. |
| **OBS-018** | Rooms & Lobby | Public/private rooms via shareable links; no manual "Ready" button. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Inspect live room creation, privacy toggle, and host controls. |
| **OBS-019** | Game Over Screen | Shows top 3 scores. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Inspect rematch button, full scoreboard, and stats display. |
| **OBS-020** | Card Reactions | Players can react to played cards. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Check exact reaction set & rate limiting. |
| **OBS-021** | Room Chat | Text room chat implemented over Socket.IO (`room:chat`). Video/audio chat explicitly excluded (`DEC-008`). | Complete | Owner directive | Local app | VERIFIED | Video/audio removed 2026-12-26. |
| **OBS-022** | Accounts & Meta | Accounts, quests, challenges, "Eggs" currency, cosmetic store, card skins, global leaderboard. | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm active live features; exclude public/monetized discovery per private-access policy. |
| **OBS-023** | Disconnect UX | Observed string: *"Disconnected. Please refresh to reconnect. It was probably a Raccoon."* | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Confirm if auto-reconnect exists today. |
| **OBS-024** | Newsletter Copy | Newsletter sign-up notes submitted emails "will not be used for any other purposes." | Web search index (`playlisko.com`) | None | `https://playlisko.com/` | PARTIALLY VERIFIED | Context only; private edition has no newsletter. |
| **OBS-025** | Original Tech Mention | Creator mentioned Vue, Node.js, and Socket.IO in public community discussion (Reddit/YouTube). | Secondary web search (Reddit/YouTube) | None | N/A | PARTIALLY VERIFIED | Informational only; our stack is independently evaluated in `TECH_STACK.md`. |
| **OBS-026** | Live Homepage UI | Exact headings, buttons, layout, nav links, modals, footer structure. | Blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Run live browser audit once Chrome remote debugging is active. |
| **OBS-027** | Visual Design Tokens | Exact colors, fonts, card sizes, table background, suit iconography, contrast. | Blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Capture screenshots & style notes during live audit. |
| **OBS-028** | Room Config UI | Exact toggles, sliders, min/max card counts, default values per card/mode. | Blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Inspect every config control live. |
| **OBS-029** | Live Lobby UI | Room code format, invite URL format, seat UI, kick/lock/host transfer controls. | Blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Requires 2-tab or 2-player live test. |
| **OBS-030** | Active Table & SFX | Card dealing, trick pile layout, special-card prompt modals, animations, sound effects. | Blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Record live 2–3 player match. |
| **OBS-031** | Responsive Layouts | Mobile (~390×844), tablet (~768×1024), desktop (~1280×800 / 1920×1080) behavior. | Blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Capture multi-viewport screenshots. |
| **OBS-032** | Reconnect Live Test | Mid-turn drop, mobile backgrounding, seat recovery, duplicate-play behavior. | Blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Execute controlled disconnect test. |
| **OBS-033** | Deck Capacity vs Rounds | Exact rule when `players × roundCards + Armadillo draws > deckSize` (e.g., 6 × 10 = 60 exact base cards). | Not documented in snippets | None | `https://playlisko.com/` | UNVERIFIED | Playtest 6-player Round 10 with specials. |
| **OBS-034** | Tiebreaker Rules | What happens when 2+ players finish Round 10 with identical highest scores. | Not documented in snippets | None | `https://playlisko.com/` | UNVERIFIED | Confirm live or decide house rule (`DEC-004`). |
| **OBS-035** | Timers / AFK / Host Drop | Turn timer length (if any), AFK auto-play, host disconnect handling. | Blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Test during multiplayer audit. |
| **OBS-036** | User Settings | Audio mute, volume, language, accessibility, card-back preferences. | Blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Inspect settings menu live. |
| **OBS-037** | Legal Pages | Full Privacy Policy / Terms of Service text on original site. | Not indexed / blocked | None | `https://playlisko.com/` | NOT ACCESSIBLE | Check footer links during live audit. |
| **OBS-038** | Special Card Precedence | Remaining pairwise interactions outside owner-locked Salamander Stage 0, Komodo counting, Anaconda tail removal, and Lizard Wizard → Komodo exclusion. | Owner rulings + pending live checks | None | `https://playlisko.com/` | UNVERIFIED | Verify remaining pairs in custom rooms as needed. |
| **OBS-039** | Turn Order & Rotation | Round 1 starter selection, turn direction (CW/CCW), round-to-round starter rotation. | Not documented in snippets | None | `https://playlisko.com/` | UNVERIFIED | Confirm during 3+ player match. |
| **OBS-040** | Solo-Correct Bonus Formula | Whether Classic grants extra points to sole correct player and exact amount. | Conflicting marketing snippet (`OBS-012`) | None | `https://playlisko.com/` | UNVERIFIED | Verify Round 1–2 scoring in live match. |

## 5. How to Unblock Live Reverse Engineering

1. Start Chrome with remote debugging enabled (`chrome://inspect/#remote-debugging`), verify `DevToolsActivePort` exists.
2. Run a focused live inspection (homepage, current mode selector/config UI, lobby, mobile viewport, and open edge cases only).
3. Run a 2–6 player private room session with friends to capture `OBS-028`–`OBS-040`.
4. Promote observations from `PARTIALLY VERIFIED` / `NOT ACCESSIBLE` to `VERIFIED` only with dated evidence + screenshot references.

## 6. Dependencies

- [GAME_RULEBOOK.md](GAME_RULEBOOK.md)
- [CARD_CATALOG.md](CARD_CATALOG.md)
- [SCREEN_INVENTORY.md](SCREEN_INVENTORY.md)
- [FEATURE_GAP_ANALYSIS.md](FEATURE_GAP_ANALYSIS.md)

## 7. Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| 0.1.0 | 2026-12-25 | Research | Initial 40-observation registry documenting public web-index evidence and Chrome access block. |
| 0.2.0 | 2026-12-26 | Research | Re-checked `playlisko.com` web index: added Blizzard (18th card), verified Jan 2022 random-trump removal quote, Komodo/Lizard Wizard update, and separated Queen of the Hill / Secret Guessing / Risk It! as special rule options alongside Paranoia / Random mode. All remain `PARTIALLY VERIFIED` pending live browser inspection. |
| 0.3.0 | 2026-12-26 | Research | Cleaned to present-day live PlayLisko only (`DEC-015`); removed all changelog references, legacy rebrand/version notes, and flipped-trump conflict; recorded approved `DEC-003` (random trump) and `DEC-012` (`card_inventory.xlsx` 60/102 deck). |
