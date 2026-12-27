# Multiplayer & State Specification

Authoritative contract matching `packages/shared/src/types.ts`, `packages/shared/src/schemas.ts`, `packages/game-engine/src/projector.ts`, `apps/server/src/app.ts`, `apps/server/src/rooms.ts`, and `apps/server/src/index.ts`.

## 1. Room Access & Rate Limits (`DEC-014`, `DEC-017`, `DEC-018`)

- **No public room listing endpoint:** `GET /api/v1/rooms` returns `404`.
- **Room codes:** **6 uppercase letters (`A–Z`)** generated with Node `crypto.randomInt(0, 26)`, unique among active rooms, case-insensitive on preview/join (`RoomCodeSchema`: `.trim().toUpperCase().regex(/^[A-Z]{6}$/)`).
- **No room passcode or invite token** required (`DEC-018`).
- **Failed join / lookup rate limit:** `POST /api/v1/rooms/:code/join` and `GET /api/v1/rooms/:code/preview` **share** `failedJoinLimiter` (**10 failed attempts per minute per IP**, returning `429 RATE_LIMITED`). Successful lookups/joins do not count.
- **Other HTTP limits & headers:** Create room (`20 / 10 min / IP` + max **5 active rooms/IP** cap), preview (`60 / min / IP`), register (`15 / 10 min / IP`), login (`20 / 10 min / IP`), JSON body cap `16kb`. Periodic `60s` eviction clears expired limiter buckets.
- **Client address for limits:** on Render (`RENDER=true`) limits use the first `X-Forwarded-For` address, because `req.ip` is a rotating Render address there. A direct caller can forge that header, so each limiter also allows at most **10×** its limit per connecting address (`CF-Connecting-IP`). Elsewhere limits use `req.ip`.
- **HTTP errors:** malformed JSON, unknown `/api/*` paths and server faults return JSON `{ code, message }`. Missing `/assets/*` files return `404`, never the SPA page. API responses are `no-store`.
- **Security headers & auth cookies:** `TRUST_PROXY` env configures `app.set('trust proxy', ...)`. Responses set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Content-Security-Policy` (`'self'`, Google Fonts, YouTube embeds, WS/API), and `Strict-Transport-Security` when `NODE_ENV === 'production'`. `lisko_auth` cookie carries `Max-Age=2592000` (30-day TTL enforced via `auth_sessions.expires_at` + periodic sweep) and matching `Secure` on clear; `Access-Control-Allow-Credentials: true` is sent for matching `CORS_ORIGIN`. Cookie-authenticated mutations (`PATCH /api/v1/auth/avatar`, `POST /api/v1/auth/logout`) validate `Origin` / `Referer` against CSRF.
- **Readiness probe:** `GET /api/v1/ready` returns `200 { ok: true, db: 'ok' }`, `200 { ok: true, db: 'memory' }` when `DATABASE_URL` is unset (nothing is saved), and `503 { ok: false, db: 'unavailable' }` if `SELECT 1` fails.

## 2. Lobby Settings Schema (`RoomSettings`)

```ts
export interface CardToggleConfig {
  enabled: boolean;
  count: number; // integer 0..maxCount per card_inventory_updated_ranges.xlsx
}

export interface DeckSettings {
  // Base deck = 60 fixed ON: 52 numbered (4x13) + 4 Dragons + 4 Snakes
  dragon: { enabled: true; count: 4 };
  snake: { enabled: true; count: 4 };
  specials: Record<SpecialCardId, CardToggleConfig>; // each 0..SPECIAL_CARD_META[id].defaultCount (max total 102)
}

export interface SpecialRulesSettings {
  guessRestriction: boolean;    // default true (mapped to mode: 'classic' | 'beginner') — IMPLEMENTED
  pointsForChallenges: boolean; // default true  — IMPLEMENTED
  battleRoyale: boolean;        // default false — IMPLEMENTED (disables teams, riskIt, secretRisking, twister, untilTheBitterEnd)
  secretGuessing: boolean;      // default false — IMPLEMENTED (disables guessRestriction)
  riskIt: boolean;              // default false — IMPLEMENTED (disabled in battleRoyale)
  riskItLimit?: number;         // default 1, 1..10 risks per player per game (FR-047)
  secretRisking: boolean;       // default false — IMPLEMENTED (requires riskIt; disabled in battleRoyale)
  teams: boolean;               // default false — IMPLEMENTED (4p 2v2 / 6p 3v3 only; disabled in battleRoyale)
  twister: boolean;             // default false — IMPLEMENTED (disabled in battleRoyale)
  untilTheBitterEnd: boolean;   // default false — IMPLEMENTED (disabled in battleRoyale)
  chaosRounds?: boolean;        // default false — IMPLEMENTED (DEC-020); `chaosTwist` is public, `trumpQueue` is server-only
}

export interface RoomSettings {
  mode: 'classic' | 'beginner';
  maxPlayers: number; // 2..6
  locked: boolean;
  deck: DeckSettings;
  specialRules?: SpecialRulesSettings;
  turnTimerSeconds?: 0 | 30 | 45 | 60; // default 0 (Off)
  tableOptions?: TableOptions;
}

export interface TableOptions { // DEC-019; missing values use these defaults
  history: 'off' | 'finished' | 'live'; // default 'finished' (FR-043)
  spectators: boolean;                  // default true (FR-044)
  botTakeover: boolean;                 // default true (FR-046)
  stopwatch: boolean;                   // default true (FR-053)
}
```

### Timers (Server Constants)

| Timer | Value | Behavior |
| --- | --- | --- |
| **Interactive prompt timeout** | `30_000 ms` (`30s`) | Auto-resolves via `resolvePromptTimeout()` so no player stalls the table. |
| **Trick resolution hold** | `1_500 ms` (`1.5s`) | Displays winner / Salamander void banner before clearing `pile`. |
| **Host failover grace** | `45_000 ms` (`45s`) | Transfers `isHost` to next connected player if host disconnects. |
| **Idle room cleanup** | `30 min` | Sweeps rooms with `0` connected sockets every `60s` and deletes persisted `room_snapshots` rows. |
| **Bot takeover** (`FR-046`) | `15_000 ms` away, at once after `room:leave`; `1_200 ms` per move | A bot acts for a disconnected player while at least one player is connected. It decides from that seat's own redacted view. It stops when the player returns. |
| **Snapshot debounce** | `250 ms` | Batches room snapshot writes; flushed immediately on `GAME_OVER` and graceful shutdown. |
| **General turn timer (bid/play)** | `0 | 30 | 45 | 60 s` (host setting, default `0`) | Exposes `turnExpiresAt: number | null`; on expiry auto-bids `0` (or `1` if `0 === forbiddenBid`) in `CALLING` or auto-plays `getLegalCardIds()[0]` in `PLAYING_TRICK`. |

## 3. Authoritative Server Actions & Validation

All mutations pass Zod validation, seat auth (`socket.data.playerId`), and pure engine checks before broadcasting. Clients never transmit card suits/values or scores.

| Transport / Event | Payload | Server Validation Rules |
| --- | --- | --- |
| `POST /api/v1/rooms` | `{ displayName?, avatarId? }` | Valid display name (1–20 chars, defaults to `'Host'`); enforces `MAX_ACTIVE_ROOMS = 50`; returns `{ roomCode, sessionToken, playerId }`. |
| `GET /api/v1/rooms/:code/preview` | — | Matches `/^[A-Z]{6}$/`; returns `{ roomCode, playerCount, maxPlayers, locked, phase, spectators }`. |
| `POST /api/v1/rooms/:code/spectate` | `{ displayName }` | Shares the failed-join limiter. Refused when the host turned spectators off or locked the room. Returns `{ roomCode, sessionToken, playerId }` for a watching session with no seat. |
| `GET /api/v1/config` | — | `{ googleSignIn, gifs }`: which optional integrations are set up. |
| `GET /api/v1/leaderboard` | — | Signed-in accounts only (`401` otherwise). Returns `{ players, clans, rivals }`. |
| `PATCH /api/v1/auth/clan` | `{ clan }` | Same-origin, signed in; 2–16 letters, digits or spaces, or `null` to leave. |
| `GET /api/v1/auth/google`, `/callback` | — | Google sign-in. `404` unless configured. Checks a one-time `state` cookie, then issuer, audience and expiry. Stores only Google's account id, never the email. |
| `GET /api/v1/gifs?q=` | — | GIPHY search proxy (`30/min/IP`), `404` unless configured. The API key never reaches the browser. |
| `POST /api/v1/rooms/:code/join` | `{ displayName, sessionToken?, avatarId? }` | Failed-attempt limiter (`10/min/IP`); valid 6-letter code; returning `sessionToken` reclaims seat bypassing lobby lock; otherwise rejects `ROOM_NOT_FOUND`, `ROOM_LOCKED`, `MATCH_IN_PROGRESS`, or `ROOM_FULL`. |
| `room:settings` *(mapped from `update_lobby`)* | `{ roomCode, settings }` | Host only (`FORBIDDEN_NOT_HOST`), `LOBBY` phase only (`INVALID_PHASE`), full `RoomSettingsSchema` Zod check. |
| `room:kick` | `{ roomCode, targetPlayerId }` | Host only, cannot kick self; revokes target session and emits `room:kicked`. Mid-match (`FR-045`) the current round is dealt again for the rest, undoing its challenge awards and risks; with one player left the room returns to the lobby. Refused mid-match in `Teams`. Also removes spectators. |
| `room:leave` | `{ roomCode }` | In `LOBBY` with 2+ players: frees the caller's seat, revokes their session, and passes host to a connected player. Otherwise the seat stays reserved for rejoining (`FR-041`) and, mid-match, a bot may take over at once. |
| `game:history` | `{}` | Answers `{ ok, rounds }` with what the host's `history` option allows (`20/10s`). |
| `room:rename` | `{ roomCode, displayName }` | `LOBBY` phase only (`INVALID_PHASE` after start); trimmed 1–20 chars; updates caller's seat name and increments `stateVersion`. |
| `room:set_team` | `{ roomCode, team, targetPlayerId? }` | `LOBBY` phase only, `teams` enabled; players switch their own team, host may assign any seated player's team (`FORBIDDEN_NOT_HOST` otherwise). |
| `room:avatar` | `{ roomCode, avatarId }` | Enum check against `AVATAR_IDS`; updates caller's avatar live. |
| `room:chat` | `{ roomCode, text, gifId? }` | Trimmed 1–300 chars, or empty with a GIPHY `gifId` (letters and digits only, never a URL). Players and spectators. |
| `game:start` | `{ roomCode }` | Host only, `LOBBY` or `GAME_OVER`, `players.length >= 2`, `teams` requires balanced `4` (`2v2`) or `6` (`3v3`) players, `totalDeckSize >= playerCount * 10` (or `>= playerCount` when `untilTheBitterEnd` is enabled). |
| `game:bid` *(mapped from `submit_bid`)* | `{ roomCode, bid, expectedVersion, riskIt? }` | Phase `CALLING`, `turnPlayerId === actor`, `expectedVersion === stateVersion`, integer `0..active.hand.length`, not equal to `forbiddenBid`. Optional `riskIt` works up to `riskItLimit` times per game when enabled outside `battleRoyale`. |
| `game:play` *(mapped from `play_card`)* | `{ roomCode, cardId, expectedVersion }` | Phase `PLAYING_TRICK`, `turnPlayerId === actor`, `expectedVersion === stateVersion`, `pendingPrompt === null`, `cardId` in player's hand AND in `getLegalCardIds`. |
| `game:prompt_reply` | `{ roomCode, promptId, optionId }` | Phase `AWAITING_PROMPT`, matches `pendingPrompt.promptId`, `pendingPrompt.playerId === actor`, `optionId` exists in `options`. |
| `game:next_round` | `{ roomCode }` | Host only, phase `ROUND_SCORING`. |
| `social:reaction` | `{ roomCode, emoji, cardId? }` | Must be one of `REACTION_EMOJIS` or `QUICK_PHRASES`. |

## 4. Private vs. Public State Payloads (`projectForSeat`)

Every outbound `game:state` frame is computed **individually per `socketId`** — the server never broadcasts raw `GameState`.

| Field | Visibility | Notes |
| --- | --- | --- |
| `myHand`, `legalCardIds`, `forbiddenBid` | **Private (viewer only)** | Never includes any opponent's cards or IDs. |
| `mySnaredCardIds` | **Private (Crocodile caster only)** | Hides which card was ambushed from opponents until played. |
| `pendingPrompt.options` | **Private (deciding player only)** | Other seats only see `{ promptId, playerId, type, title, expiresAt }`. |
| `pile[i].card` | **Masked under Anaconda** | `hidden: true, card: null, destroyed: false` until `TRICK_RESOLUTION`. Destroyed revealed cards include `destroyedBy: 'hedgehog' | 'crocodile'` (never exposes caster identity). |
| `standings`, `winningTeam` | **Public (`GAME_OVER` only)** | Server-computed `standings` via `computeStandings` and `winningTeam: 'A' | 'B' | 'TIE' | null` when `phase === 'GAME_OVER'`. |
| `leadingCardId` | **Public (visible cards only)** | Computed excluding hidden Anaconda cards so winners aren't leaked early. |
| `lastTrick` | **Public** | The previous trick of the current round, already seen by everyone. |
| History (`game:history`) | **Host-controlled** | Finished rounds only by default, so it does not help card counting. The Helper table and event log still show cards revealed this round. |
| Spectators (`isSpectator`) | **Public fields only** | `myHand` and `legalCardIds` are always empty. |
| `playedThisRound` | **Public (revealed only)** | `discardThisRound` + non-hidden `pile` cards — powers the Helper table without leaking hands or deck. |
| `deck` (order & contents) | **Server-only** | Clients receive only `deckCount` (integer). |
| `players[i]` | **Public summary** | `{ id, name, seatIndex, isHost, connected, avatarId, handCount, bid, tricksWon, score, roundScores }`. |

- **Database (`DEC-006`):** **Supabase PostgreSQL** (`pg.Pool` via `DATABASE_URL`, auto-SSL for `supabase.co` / `supabase.com` / `sslmode=require`, verified TLS certs by default with optional `DATABASE_CA_CERT`; opt out only via `DATABASE_SSL_REJECT_UNAUTHORIZED=false` for local dev). Versioned via lightweight `schema_migrations` table (`v1` base tables, `v2` `room_snapshots` + enriched `matches`, `v3` `auth_sessions.expires_at` + index, `v4` `match_players`, `users.clan`, `users.google_sub`, `room_snapshots.users_json`). In-memory fallback (with snapshot no-ops) runs when `DATABASE_URL` is unset.
- **Boot hydration & shutdown:** On boot, `room_snapshots` reload with every seat marked `connected: false`, auto-completing rooms stuck in `TRICK_RESOLUTION` and resolving expired (or re-arming unexpired) `AWAITING_PROMPT` timers. Completed matches retry persistence 3× with backoff. Graceful shutdown (`SIGINT`/`SIGTERM`) clears timers, flushes dirty snapshots, closes Socket.IO/HTTP, then closes the DB pool.
- **Per-socket rate limits & seated guards:** `room:chat` (`10/10s`), `social:reaction` (`15/10s`), `room:rename` (`5/30s`), `room:avatar` (`10/30s`), `room:settings` (`20/10s`), `room:set_team` (`15/10s`). Both `room:chat` and `social:reaction` verify the sender is still in the room and generate IDs with `crypto.randomUUID()`.
- **Video/Audio chat (`DEC-008`):** Explicitly **excluded and removed** from scope. Only text chat (`room:chat`, 50-message room ring buffer) and quick card reactions (`social:reaction`) are supported.

## 5. Server-to-Client Events, Error Codes & Action Log Catalog

### Outbound Socket.IO Events

| Event | Payload | Purpose |
| --- | --- | --- |
| `game:state` | `SanitizedGameState` (per-seat, incl. `turnExpiresAt`) | Authoritative snapshot pushed once on connect and on every state mutation. |
| `room:chat_history` | `RoomChatMessage[]` (last 50) | Sent once to joining/reconnecting socket on connect to hydrate room chat. |
| `room:chat` | `{ id, senderName, text, timestamp }` | Live room chat broadcast (`room:chat` ACK confirms send). |
| `social:reaction` | `{ id, senderName, emoji, cardId? }` | Ephemeral emoji reaction anchored under the latest pile card. |
| `session:replaced` | `{ reason }` | Sent to previous tab before disconnecting duplicate session. |
| `room:kicked` | `{ message? }` | Sent to kicked player before socket disconnect. |

Every inbound Socket.IO command returns ACK `{ ok: true }` or `{ ok: false, code, message }`.

### Error Codes (`ErrorCode` union in `packages/shared/src/types.ts`)

| Code | HTTP / WS Trigger |
| --- | --- |
| `INVALID_PAYLOAD` | Zod validation failure or malformed request body/payload. |
| `ROOM_NOT_FOUND` | Unknown/expired 6-letter room code or invalid code format. |
| `ROOM_FULL` | Room already holds `6` seated players. |
| `ROOM_LOCKED` | Host locked lobby (`settings.locked === true`) and no valid seat `sessionToken`. |
| `MATCH_IN_PROGRESS` | New join attempted after match left `LOBBY`. |
| `FORBIDDEN_NOT_HOST` | Non-host attempted host-only action (`room:settings`, `room:kick`, `game:start`, `game:next_round`). |
| `NOT_ENOUGH_PLAYERS` | `game:start` attempted with fewer than `2` players. |
| `DECK_TOO_SMALL` | `totalDeckSize < playerCount * 10` (or `< playerCount` when `untilTheBitterEnd` is enabled). |
| `INVALID_PHASE` | Action incompatible with current `GamePhase`. |
| `NOT_YOUR_TURN` | Actor does not match `turnPlayerId`. |
| `INVALID_BID` | Bid outside integer `0..active.hand.length`. |
| `BID_RESTRICTED` | Final bidder violated Classic Hook Rule (`sum(bids) === roundNumber`). |
| `ILLEGAL_CARD` | Card violates follow-suit or active `Squirrel` constraint. |
| `CARD_NOT_IN_HAND` | Played `cardId` not found in actor's hand. |
| `PROMPT_ACTIVE` | Play attempted while `pendingPrompt !== null`. |
| `INVALID_PROMPT_CHOICE` | Wrong `promptId`, wrong actor, or unknown `optionId`. |
| `STALE_STATE_VERSION` | `expectedVersion !== stateVersion` (out-of-date tab). |
| `RATE_LIMITED` | Exceeded HTTP rate limit or `10 failed joins/min/IP` limit. |
| `UNAUTHORIZED` | Missing/invalid auth cookie or socket session token. |

### Action Log Entries (`MatchEventLogEntry`)

```ts
interface MatchEventLogEntry {
  id: string;
  type:
    | 'ROUND_START' | 'BID' | 'CARD_PLAY' | 'SPECIAL'
    | 'DESTROYED' | 'VOIDED' | 'TRICK_WON'
    | 'ROUND_END' | 'GAME_OVER' | 'SYSTEM';
  fx?: TableFx;     // drives table moments and sounds (FR-050)
  fxCount?: number; // Komodo trick count
  message: string; // server-formatted human-readable event text
  timestamp: number;
}
```

Capped at last `100` entries server-side; `projectForSeat` sends the latest `40` entries to clients.

## 6. Prompt Timeout Auto-Play & Reconnect Hydration

- **Prompt timeout fallback (`resolvePromptTimeout`, `30s`):**
  - Deterministically selects the first safe valid option (`options[0]`) using the server RNG/clock so a disconnected or AFK player never freezes the match.
- **Multi-tab protection:** Opening a second socket with the same `sessionToken` emits `session:replaced` to the previous tab and disconnects it cleanly.
- **Disconnect / reconnect hydration:**
  - Client persists `{ roomCode, sessionToken, displayName }` in `localStorage` (`lisko_session_v1`).
  - **Leave & rejoin (`FR-041`, `AC-019`):** `Leave Room` in a lobby with other players frees the seat (`FR-042`, `AC-020`). Leaving mid-match, or as the only player, keeps the seat reserved and stores it for the home page banner (`lisko_rejoin_v1`). The room code screen and the `/room/CODE` link use the last 10 seats in `lisko_seat_tokens_v1`. All three reuse the seat's token, so the player returns to the same seat even if the room is full, locked, or mid-match. The seat is forgotten when the player is kicked, the room expires, or the match ends. Rejoining needs the same browser; a room code or name alone never grants an existing seat.
  - On socket disconnect: player is marked `connected: false`; seat, hand, bid, tricks, and score remain intact; host failover timer (`45s`) starts if the host disconnected. It also starts when a player returns to a room whose host is still away.
  - On reconnect: Socket.IO authenticates `{ roomCode, sessionToken }` inside `io.use`, cancels any host failover timer, marks `connected: true`, and immediately pushes a fresh per-seat `game:state` snapshot (`stateVersion`). Clients discard stale snapshots where `incoming.stateVersion < prev.stateVersion`.
