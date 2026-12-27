# UI Rule Bindings

Bridges the 5 backend specs (`GAME_RULES.md`, `CARD_CATALOG.md`, `RESOLUTION_AND_EDGE_CASES.md`, `SCORING_SYSTEM.md`, `MULTIPLAYER_AND_STATE_SPEC.md`) to `apps/web` (`App.tsx`, `useGameSocket.ts`, `LobbyView.tsx`, `LobbySpecialRules.tsx`, `GameTableView.tsx`, `PreferencesModal.tsx`, `RoundScoringModal.tsx`, `PodiumModal.tsx`, `ErrorBoundary.tsx`, `CardView.tsx`, `DeckConfigurator.tsx`, `HelperTable.tsx`).

## 1. Phase-to-View Mapping

| `GamePhase` | Primary View | Allowed User Interactions | Disabled / Hidden |
| --- | --- | --- | --- |
| `LOBBY` | `LobbyView` (2-column split: `PRIVATE ROOM` sidebar + `GAME SETUP / TIPS / CHALLENGES` tabs) | Everyone: chat (`room:chat`), `≡` menu (`Change nickname`, `Preferences` w/ `AvatarPicker`, `Leave room` w/ confirm), one-click `Invite` copy link, `Copy Code`, Team switcher when `Teams` enabled, view cards/rules. Host only: mode cards, deck toggles/steppers, `Lock room`, `Max players` (`2–6`), Special Rules toggles, `Turn timer`, kick players, `START GAME` (`>= 2` players, balanced teams, valid deck). | Global icon sidebar hidden; no bidding/hand/pile. |
| `CALLING` | `GameTableView` (2-column: left sidebar w/ `ROUND X / Y`, players, `Room challenges`, integrated `ROOM CHAT`; right stage w/ `THE PILE`, `?`, `HELPER`, `Trump Color` pill, compact green guessing card, `YOUR HAND`) | Active player clicks bid `0..active.hand.length` (`forbiddenBid` disabled with strikethrough; optional `Risk it?` toggle; live `turnSeconds` pill when `turnTimerSeconds > 0`). Everyone: reactions, `HELPER`/`Scores`/`Room challenges`/`Rules` modals, `≡` menu (`Copy Room Code`, `Preferences`, `Leave room`), integrated `ROOM CHAT` w/ `Hide Logs`. | Homepage sidebar hidden; playing cards from hand is disabled. |
| `PLAYING_TRICK` | `GameTableView` | Active player clicks any card with `id ∈ legalCardIds` (touch devices stage + confirm; desktop plays on click). Illegal cards glow red (`not-playable`) and shake with toast reason if tapped. Everyone: reactions, `ROOM CHAT`, `HELPER`/`Scores`/`Room challenges`/`Rules` modals. | Homepage sidebar & bidding card hidden. |
| `AWAITING_PROMPT` | `GameTableView` + themed **Prompt Modal** (for `prompt.playerId === myId` only) | Deciding player clicks one option (`card` or text button) before `expiresAt` (clock-skew adjusted via `serverNow`). Other players see themed waiting bar (`Waiting for <name>… <seconds>s`). | Card plays locked (`PROMPT_ACTIVE`). |
| `TRICK_RESOLUTION` | `GameTableView` (`1.5s` hold) | Read-only banner (`Winner` / `Salamander voided the pile` / `Every card was destroyed`) + card states (`WINNER` gold pill & `jumpIn`, losing cards `opacity-50`, Hedgehog/Crocodile `destroyedBy` styling, scoped `Anaconda` reveal burst for previously hidden seats only). | Bidding & card play locked until server clears pile. |
| `ROUND_SCORING` | `RoundScoringModal` (full-screen `#00a800/90` if exact hit, `#f20601/90` if missed) | Displays every player's `Won / Bid`, delta, total score, and completed challenges (shows `no points` when `pointsForChallenges` is off). Host clicks `Start Round N+1`. | Table interactions covered by overlay. |
| `GAME_OVER` | `PodiumModal` (Top-3 Podium reading server `game.standings` & `game.winningTeam`) | Displays ranks, avatars, scores, exact-bid count (`/{game.roundNumber}` for all seats), and winning-team banner in `Teams` mode. `Leave` opens confirmation dialog. Host clicks `Rematch`. | Active table hidden underneath. |

**Shell & Theme:** Dark-mode-first UI only (Light theme toggle removed). Root `<App />` is wrapped in `ErrorBoundary` with a clean reload fallback. Reloading while a room session is stored shows a reconnecting card instead of flashing the home screen. URL links `/room/ABCDEF` are pre-validated via `/preview` before opening `HI!`. After leaving an unfinished room, the home page shows a `REJOIN GAME` banner (`AC-019`). Unimplemented controls (`Become Spectator`, no-op analytics toggle) are excluded.

## 2. Interactive Prompt Modal Contracts (All 8 Cards)

Server sets `expiresAt = now + 30_000`. Clients tick every `500ms` to display `promptSeconds = max(0, ceil((expiresAt - now) / 1000))`. On timeout, server runs `resolvePromptTimeout()` which automatically submits **`options[0]`**.

| `prompt.type` | Theme Class | Option Rendering | Exact `options[]` Shape | Timeout Auto-Resolve (`options[0]`) |
| --- | --- | --- | --- | --- |
| `iguana` | `.prompt-bar-iguana` | Text buttons | `[{ id: '+1', label: 'Increase guess (+1)' }]` + optional `'-1'` if `bid > 0` | `+1` |
| `chameleon` | `.prompt-bar-chameleon` | Text buttons | 4 suits: `red`, `blue`, `green`, `yellow` | `'red'` |
| `lizard_wizard` | `.prompt-bar-lizard_wizard` | Text buttons | `'dragons_to_snakes'`, `'snakes_to_dragons'` | `'dragons_to_snakes'` |
| `crocodile` | `.prompt-bar-crocodile` | `<CardView />` + `ownerName` | Up to 3 shuffled unsnared opponent hand cards | First sampled card |
| `raccoon` | `.prompt-bar-raccoon` | `<CardView />` + `ownerName` | All stealable non-hidden, non-own, non-replacement cards on pile | Earliest stealable card |
| `copycat` | `.prompt-bar-copycat` | `<CardView />` | Up to 3 shuffled cards from your remaining hand | First sampled card |
| `golden_retriever` | `.prompt-bar-golden_retriever` | `<CardView />` | Up to 3 shuffled cards from `discardThisRound` | First sampled card |
| `unicorn` | `.prompt-bar-unicorn` | `<CardView />` | 3 random special cards (excluding `unicorn`, even if disabled in room) | First wished special |

*Empty-target note:* For `crocodile`, `raccoon`, `copycat`, and `golden_retriever`, if zero valid targets exist, **no modal opens** — the engine logs a `SPECIAL` message and advances immediately.

## 3. Timing & Visual State Cues

| Trigger / State | Visual Binding | Source |
| --- | --- | --- |
| `TRICK_RESOLUTION` (`1.5s` hold) | Action bar turns `#00a800/25` (winner) or `#632d78/40` (Salamander void); winning card displays `WINNER` pill (`.lisko-pill-winner`, `jumpIn`); losing cards drop to `opacity-50`. | `App.tsx`, `CardView.tsx`, `index.css` |
| `entry.hidden === true` (`Anaconda`) | Masked slate/teal card back (`Hidden`, `card: null`); `leadingCardId` excludes hidden cards. `.lisko-card-anaconda-burst` (`popOut`) fires **only** on seats that played hidden cards. | `projector.ts`, `GameTableView.tsx`, `CardView.tsx`, `index.css` |
| `entry.destroyed === true` (`Hedgehog` / `Crocodile`) | `.lisko-card-hedgehog-ouch` (`Ouch!`) or `.lisko-card-croc-ambush` (`Ambush!` when `entry.destroyedBy === 'crocodile'` or `entry.card.id ∈ mySnaredCardIds`). | `CardView.tsx`, `index.css` |
| `card.id === leadingCardId` | Green ring + animated `LEADING` pill (`.lisko-pill-leading`, `fadeInLeading`). | `CardView.tsx` |
| `swapMode !== null` (`Lizard Wizard`) | Pile header badge (`Dragons → Snakes` / `Snakes → Dragons`); affected Dragon/Snake cards play `.lisko-card-magic` Y-axis spin. | `App.tsx`, `CardView.tsx` |
| `armadillo` on pile | Dashed card border (`.lisko-card-armadillo-border`). | `CardView.tsx` |
| Illegal card in `PLAYING_TRICK` | Red glow + `opacity-50` (`.lisko-card-not-playable`), shake animation + toast if tapped. | `CardView.tsx`, `App.tsx` |
| `trumpColor` | Solid top-right badge on pile (`Red #cc1b1b`, `Blue #1041cc`, `Green #28991c`, `Yellow #f3ce00` w/ black text); `TRUMP` top pill on trump-suit cards in hand. | `CardView.tsx`, `App.tsx` |
| `colorblindMode === true` | Shows text suit label next to rank value on every numbered card alongside geometric SVG suit emblem. | `CardView.tsx` |
| Host disconnect (`45s` grace) | Red dot on player card; after `45s` server reassigns `isHost` and pushes fresh `game:state` (`Host` badge moves automatically). | `rooms.ts`, `App.tsx` |
| Room link/code copied | Yellow `#ffe600` banner slides in flush from the **left** (`.animate-slide-in-left`, auto-dismisses `4s`, manual `×`). | `App.tsx`, `index.css` |
| Deselected special card in lobby | Pure black & white (`grayscale opacity-50`) + unchecked white checkbox + `0x` badge; selecting enables at `1x` with stepper strictly `1..maxCount` (`−` disabled at `1`). | `DeckConfigurator.tsx` |
| Integrated `ROOM CHAT` | Present in left sidebar for both `LOBBY` and active games with `HIDE` toggle, `Hide Logs` checkbox, emoji picker, and live `room:chat` / `room:chat_history`. | `LobbyView.tsx`, `GameTableView.tsx` |
| `AvatarPicker` | Inside `PreferencesModal`; calls `PATCH /api/v1/auth/avatar` (when signed in) and `room:avatar` (when seated). | `PreferencesModal.tsx`, `Avatar.tsx` |

### Table features (`DEC-019`)

| Trigger / State | Visual Binding | Source |
| --- | --- | --- |
| New `eventLog` entry with `fx` | Badge, colour tint and sound for Salamander, Komodo (`+N tricks`), Crocodile, Egg, Golden Egg, Blizzard, T-Rex and Armadillo. Dragon and Hedgehog have sound only. | `useTableFx.ts`, `FxOverlay.tsx`, `sfx.ts` |
| Trick won | Cards slide in when played; after `850 ms` the pile sweeps to the winner's seat. | `GameTableView.tsx`, `index.css` |
| Hover `350 ms` / long-press `450 ms` on any card | Large card with its effect text. | `CardZoomLayer.tsx` |
| `ROUND_SCORING` | Neutral dark overlay (the full-screen green/red was removed). | `RoundScoringModal.tsx` |
| `GAME_OVER` | Superlatives, *Copy recap* (text) and *Share image* (PNG made in the browser). | `PodiumModal.tsx`, `podiumShare.ts` |
| Keyboard | `0`–`9` guess (`1` waits `0.7s` for `10`), `←`/`→` choose a card, `Enter` plays it. Off while typing or in a dialog. | `GameTableView.tsx` |
| Hand sort | *Color*, *Trump first*, *Specials first*; remembered in `lisko_hand_sort_v1`. | `GameTableView.tsx` |
| My timer at `5s` or less | Tick each second. | `GameTableView.tsx`, `sfx.ts` |
| `prefers-reduced-motion` | Slide, sweep, badge motion and confetti are off. | `index.css`, `GameTableView.tsx` |

### Table look and Chaos Rounds (`DEC-020`)

| State | What the table shows | Component |
|---|---|---|
| `trumpColor` | Table lit in the trump color; *No trump* pill when `null` | `GameTableView.tsx` |
| `chaosTwist` | Spinning reveal at the start of the round, then a banner until the next one | `ChaosReveal.tsx`, `GameTableView.tsx` |
| `bid` against `tricksWon` | *On target*, *Needs N* or *Over by N*; 🔥N for a run of 2 or more exact guesses | `playerStatus.ts` |
| `fx` | Burst for each big moment; Dragon, Komodo, ambush, T-Rex and Blizzard shake the table | `FxOverlay.tsx` |
| Phone width | Players, pile and hand first; chat last | `GameTableView.tsx`, `LobbyView.tsx` |

Reduced-motion settings turn off the shaking, bursts and card movement.

## 4. Error-to-Toast & Action-Log Templates

### Client-Side & Rejection Toasts

| Condition / Code | User-Facing Message |
| --- | --- |
| Illegal card while `squirrelActive` | `"Squirrel active: play a Dragon, Snake, or special card if you have one."` |
| Illegal card failing follow-suit | `"Must follow {ledSuit} suit."` |
| `ROOM_NOT_FOUND` | `"Room not found or expired."` / `"Room code must be 6 letters (A–Z)."` |
| `ROOM_LOCKED` | `"Room is locked by the host."` |
| `ROOM_FULL` | `"Room is full."` |
| `RATE_LIMITED` (failed join) | `"Too many failed join attempts. Please wait a minute."` |
| `UNAUTHORIZED` on socket connect | `"Room expired or session invalid."` |
| `session:replaced` | `"Opened in another tab."` |
| `room:kicked` | `"Removed from room by host."` |
| Server ACK `{ ok: false, message }` | Displays `res.message` verbatim in bottom toast. |
| Disconnected banner | `"Connection lost — reconnecting to Room {roomCode}…"` |

### Action-Log Templates (Displayed in Lobby Chat when `Hide Logs` is off & Active Table `Log` tab)

- `ROUND_START`: round header (`Round N started — trump is {Color}`)
- `BID`: `"{name} guessed {bid}"`
- `CARD_PLAY`: `"{name} played {cardName}"`
- `SPECIAL`: `"{name}'s Egg hatched into {cardName}!"`, `"Armadillo! Every player drew {n} card(s)."`, `"T-Rex! {name} shuffled their hand..."`, `"Blizzard! All players shuffled hands and redrew."`, `"{name}'s Raccoon stole {cardName}!"`, etc.
- `VOIDED`: `"Salamander voided the pile — nobody wins this trick!"`
- `DESTROYED`: Hedgehog / Crocodile destruction events.
- `TRICK_WON` / `ROUND_END` / `GAME_OVER` / `SYSTEM`: winner summaries, exact/miss round deltas, join/leave notices.

## 5. Audio & Communication Policy (`DEC-008`)

- **No video or audio chat** (completely excluded per owner directive).
- Optional synthesised **Web Audio sound effects** (`apps/web/src/sfx.ts`), muted via Preferences.
- Live text **Room Chat** (`room:chat`) in Lobby sidebar; GIF search appears when the server has a `GIPHY_API_KEY` (`FR-052`).
