# Game Rules

Authoritative summary of present-day Lisko gameplay rules as implemented in `@lisko/game-engine` (baseline: `DEC-015`, live rules only; no legacy/changelog variants).

## 1. Player Count, Seating Order & Rotation

- **Player count:** **2 to 6 players** (`ROOM_FULL` above 6; minimum 2 players to start).
- **Seating order:** Fixed clockwise array `players[0..N-1]` assigned in join order (`seatIndex`). Turn order advances `(turnIndex + 1) % players.length`.
- **Round starter (dealer/lead rotation):**
  - Round 1 starts at seat `0` (creator / host).
  - Each subsequent round rotates the starting player clockwise by 1 seat (`roundStarterIndex = (roundNumber - 1) % players.length`).
  - The round starter bids first and leads Trick 1 of that round.
- **Next-trick leader:**
  - Normal trick: the trick winner leads the next trick.
  - Voided trick (undestroyed Salamander): **original trick leader** (`pile[0].playerId`) leads the next trick (*owner-locked 2026-12-26*).
  - Optional lobby rule **`Twister`** (`settings.specialRules.twister`, **IMPLEMENTED**): moves each trick winner to index `0` of `players`, changing guessing/playing order.

## 2. The 10-Round Dealing Structure

- Standard match length: **10 rounds** (`MAX_ROUNDS = 10`).
- In Round `N` (`N = 1..10`):
  - Deck is rebuilt from `settings.deck` and shuffled server-side with injected RNG (`crypto.randomInt` in production, seeded PRNG in tests).
  - Every player is dealt **`N` cards** (`1` in Round 1, `2` in Round 2, ..., `10` in Round 10).
  - **Trump color (`DEC-003`):** Chosen **randomly** from `red | blue | green | yellow` every round. Zero deck cards are consumed, preventing 6p × 10r deck exhaustion on the 60-card base deck.
- **Round termination:** A round ends strictly when **all players' hands are empty** (handles mid-round `Armadillo` hand extensions cleanly).
- Optional lobby rule **`Until The Bitter End`** (`settings.specialRules.untilTheBitterEnd`, **IMPLEMENTED**): relaxes start guard to `totalDeckSize >= playerCount` and plays `floor(totalDeckSize / playerCount)` rounds.

## 3. Bidding Phase Rules (`CALLING`)

- **Turn order:** **Sequential** clockwise starting at `roundStarterIndex`. Every player submits exactly one integer bid before Trick 1 begins.
- **Valid range:** `0 <= bid <= active.hand.length` (integer; equals `roundNumber` in standard rounds, or `cardsPerPlayer` in `Battle Royale` Round 11+).
- **Last-bidder Hook Rule (`Guess restriction`):**
  - Enabled in **Classic** mode (`settings.mode === 'classic'`).
  - **Exempt in Round 1** (`roundNumber <= 1`).
  - Disabled in **Beginner** mode (`settings.mode === 'beginner'`).
  - When `alive.length - 1` players have bid, the final bidder **cannot** pick `active.hand.length - sum(previousBids)` (if within `0..active.hand.length`), ensuring at least one player cannot match their bid.
- Optional lobby rule **`Secret guessing`** (**IMPLEMENTED**): hides opponent bids (`bid: null, bidHidden: true`) until everyone has guessed and automatically disables `Guess restriction`.

## 4. Trick-Taking Flow & Follow-Suit Rules (`PLAYING_TRICK`)

1. Starting from the trick leader, each player plays **1 legal card** clockwise onto `pile`.
2. **Led suit (`getLedSuit`):** Defined as the color of the **first non-destroyed, non-hidden numbered Lizard** played onto the pile.
   - Dragons, Snakes, and special cards do **not** set the led suit.
   - Hidden cards under an `Anaconda` do **not** reveal/set the led suit until trick resolution.
3. **Follow-suit legality (`getLegalCardIds`):**
   - If an active (non-destroyed, non-hidden) **`Squirrel`** is on the pile and you hold at least one non-numbered card (`kind !== 'number'`, i.e., **Dragons, Snakes, or any of the 18 special cards**), you **must** play one of them (*owner-locked 2026-12-26*).
   - Otherwise, if a led suit exists and you hold at least one numbered card of that suit, you **must** play either a numbered card of the led suit **or** any non-numbered card (`dragon`, `snake`, or `special`).
   - If you hold no numbered cards of the led suit (or no led suit exists yet), **any card in hand** is legal.
4. Once all players have played (and no interactive `AWAITING_PROMPT` is open), the trick resolves deterministically (see [RESOLUTION_AND_EDGE_CASES.md](RESOLUTION_AND_EDGE_CASES.md)), holds for `1.5s` (`TRICK_RESOLUTION`), clears `pile` into `discardThisRound`, and either starts the next trick or scores the round.

### Chaos Rounds (`DEC-020`, `PROPOSED`, off by default)

With `settings.specialRules.chaosRounds` on, `setupRound` draws one twist per round, never the same one twice in a row. It is public before guessing starts.

| Twist | Effect | Not drawn when |
|---|---|---|
| **Double Trouble** (`double_points`) | Guess points and penalties are doubled, on top of *Risk it!*. Challenge points are not. | `Battle Royale` |
| **Upside Down** (`upside_down`) | The lowest trump, then the lowest first color, wins. Komodo, Dragon and T-Rex are unchanged. `Highlander` cannot be earned. | — |
| **No Trump** (`no_trump`) | The round starts without a trump color. `Chameleon` can still set one. | — |
| **Trump Storm** (`trump_storm`) | The trump color changes after every trick. | Fewer than 2 cards each |
| **Jackpot** (`jackpot`) | The winner of the round's last trick gets 1 extra trick. | Fewer than 3 cards each |

## 5. Game-End Conditions & Final Leaderboard

- **Standard end condition:** After Round 10 finishes `ROUND_SCORING`, the match enters `GAME_OVER` (`DEC-012` ensures `totalDeckSize >= playerCount * 10` before starting).
- **Leaderboard ranking (`computeStandings`):**
  1. Highest cumulative `score` wins.
  2. Equal scores **share the same `rank`** (`DEC-004`, *owner-locked 2026-12-26*); display order sorts by `exactBids` desc, then `name`.
- **Optional lobby rule `Battle Royale`** (**IMPLEMENTED**): 3 lives per player; loses 1 life on each wrong guess; deals only to alive players; after Round 10 continues with `min(10, floor(totalDeckSize / alivePlayers.length))` cards; simultaneous final-life elimination triggers **Sudden Death** (revives those players to `1` life). Incompatible with `Teams`, `Risk it!`, `Secret risking`, `Twister`, and `Until The Bitter End`.
- **Optional lobby rule `Teams`** (**IMPLEMENTED**): restricted to balanced **4 players (`2v2`) or 6 players (`3v3`)** (`INVALID_PLAYER_COUNT` on 2, 3, 5, or uneven splits). Defaults alternate `A`/`B`; in `LOBBY`, players switch their own team and the host may assign any player via `room:set_team`. Combined team scores (`teamScores.A` / `teamScores.B`) determine `winningTeam: 'A' | 'B' | 'TIE' | null` on `GAME_OVER`.
- **Leaderboard over time (`FR-048`):** a finished match counts when at least two different signed-in accounts played it. Players rank by wins, then points. Clans add up their members' results.
- **Completed matches:** Persisted to **Supabase PostgreSQL** (`matches` table, `DEC-006`) when `DATABASE_URL` is configured (no-op in memory when unset).
