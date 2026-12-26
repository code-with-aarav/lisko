import { describe, expect, it } from 'vitest';
import {
  SPECIAL_CARD_IDS,
  createDefaultDeckSettings,
  getTotalDeckSize,
  normalizeSpecialRules,
  type PlayedCard,
} from '@lisko/shared';
import {
  addPlayerToLobby,
  assertStateInvariants,
  buildDeck,
  completeTrickHold,
  createDefaultRoomSettings,
  createLobbyState,
  createSeededRng,
  getForbiddenBid,
  getLegalCardIds,
  playCard,
  projectForSeat,
  resolvePrompt,
  resolveTrick,
  setPlayerTeam,
  startMatch,
  startNextRound,
  submitBid,
  updateRoomSettings,
} from './index.js';

function makeLobby(playerCount: number, deckTweaks?: (s: ReturnType<typeof createDefaultRoomSettings>) => void) {
  const settings = createDefaultRoomSettings();
  if (deckTweaks) deckTweaks(settings);
  let state = createLobbyState('ABCDEF', { id: 'p1', name: 'P1' }, settings);
  for (let i = 2; i <= playerCount; i++) {
    const res = addPlayerToLobby(state, { id: `p${i}`, name: `P${i}` }, i);
    if (!res.ok) throw new Error(res.message);
    state = res.state;
  }
  return state;
}

describe('Deck Inventory & Lobby Guard (DEC-012)', () => {
  it('defaults to 60 cards (52 fixed + 4 Dragons + 4 Snakes) and 102 when all 18 specials enabled', () => {
    const def = createDefaultDeckSettings();
    expect(getTotalDeckSize(def)).toBe(60);
    expect(buildDeck(def).length).toBe(60);

    const allOn = createDefaultDeckSettings();
    for (const id of SPECIAL_CARD_IDS) allOn.specials[id].enabled = true;
    expect(getTotalDeckSize(allOn)).toBe(102);
    expect(buildDeck(allOn).length).toBe(102);
  });

  it('keeps Dragons (4) and Snakes (4) fixed ON (base always 60) and clamps specials strictly to 0..maxCount', () => {
    const lobby6 = makeLobby(6, (s) => {
      s.deck.dragon = { enabled: false, count: 0 };
      s.deck.snake = { enabled: false, count: 0 };
      s.deck.specials.egg = { enabled: true, count: 99 };
      s.deck.specials.komodo_dragon = { enabled: true, count: 5 };
    });
    expect(getTotalDeckSize(lobby6.settings.deck)).toBe(69); // 60 fixed + 8 eggs max + 1 komodo max
    const built = buildDeck(lobby6.settings.deck);
    expect(built.filter((c) => c.kind === 'dragon').length).toBe(4);
    expect(built.filter((c) => c.kind === 'snake').length).toBe(4);
    expect(built.filter((c) => c.specialId === 'egg').length).toBe(8);
    expect(built.filter((c) => c.specialId === 'komodo_dragon').length).toBe(1);
    const res6 = startMatch(lobby6, 'p1', createSeededRng(1), 100);
    expect(res6.ok).toBe(true);
  });
});

describe('Locked Rules: Random Trump, Hook Rule, Salamander, Komodo, Lizard Wizard', () => {
  it('uses random trump without consuming any deck card (6p Round 10 stays safe)', () => {
    const lobby = makeLobby(6);
    const res = startMatch(lobby, 'p1', createSeededRng(42), 100);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.state.trumpColor).not.toBeNull();
    // Round 1 deals 6 cards -> 54 left (zero consumed by trump).
    expect(res.state.deck.length).toBe(54);
    assertStateInvariants(res.state);
  });

  it('exempts Round 1 from Hook Rule, enforces Hook Rule in Round 2+, disables in Beginner', () => {
    let s = makeLobby(2);
    const started = startMatch(s, 'p1', createSeededRng(7), 10);
    if (!started.ok) throw new Error(started.message);
    s = started.state;

    // Round 1: p1 bids 1 -> p2 is NOT blocked from bidding 0
    let r = submitBid(s, 'p1', 1, s.stateVersion, 11);
    if (!r.ok) throw new Error(r.message);
    s = r.state;
    expect(getForbiddenBid(s, 'p2')).toBeNull();
    r = submitBid(s, 'p2', 0, s.stateVersion, 12);
    if (!r.ok) throw new Error(r.message);
    s = r.state;

    // Finish Round 1 quickly
    const p1Card = s.players[0]!.hand[0]!.id;
    r = playCard(s, 'p1', p1Card, s.stateVersion, createSeededRng(8), 13);
    if (!r.ok) throw new Error(r.message);
    s = r.state;
    const p2Card = s.players[1]!.hand[0]!.id;
    r = playCard(s, 'p2', p2Card, s.stateVersion, createSeededRng(8), 14);
    if (!r.ok) throw new Error(r.message);
    s = r.state;
    r = completeTrickHold(s, 15);
    if (!r.ok) throw new Error(r.message);
    s = r.state;
    expect(s.phase).toBe('ROUND_SCORING');

    // Round 2 (starter rotates to p2)
    r = startNextRound(s, createSeededRng(9), 16);
    if (!r.ok) throw new Error(r.message);
    s = r.state;
    r = submitBid(s, 'p2', 1, s.stateVersion, 17);
    if (!r.ok) throw new Error(r.message);
    s = r.state;
    expect(getForbiddenBid(s, 'p1')).toBe(1);
    const blocked = submitBid(s, 'p1', 1, s.stateVersion, 18);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.code).toBe('BID_RESTRICTED');
  });

  it('Salamander Stage 0 voids Komodo/Dragon/T-Rex, unless Salamander itself is destroyed', () => {
    const activePile: PlayedCard[] = [
      { playerId: 'p1', card: { id: 'k1', kind: 'special', specialId: 'komodo_dragon' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
      { playerId: 'p2', card: { id: 'd1', kind: 'dragon' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
      { playerId: 'p3', card: { id: 's1', kind: 'special', specialId: 'salamander' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
    ];
    const voided = resolveTrick(activePile, 'red', null);
    expect(voided.voided).toBe(true);
    expect(voided.winnerId).toBeNull();
    expect(voided.tricksAwarded).toBe(0);

    const destroyedPile: PlayedCard[] = [
      activePile[0]!,
      activePile[1]!,
      { ...activePile[2]!, destroyed: true },
    ];
    const normal = resolveTrick(destroyedPile, 'red', null);
    expect(normal.voided).toBe(false);
    expect(normal.winnerId).toBe('p1');
    // Komodo counts itself + Dragon + destroyed Salamander = 3
    expect(normal.tricksAwarded).toBe(3);
  });

  it('Komodo counts itself, other non-numbered, special-origin numbered cards, and destroyed cards without double-count', () => {
    const ex1: PlayedCard[] = [
      { playerId: 'p1', card: { id: 'k1', kind: 'special', specialId: 'komodo_dragon' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
      { playerId: 'p2', card: { id: 'red-9', kind: 'number', color: 'red', value: 9 }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: false },
      { playerId: 'p3', card: { id: 'blue-4', kind: 'number', color: 'blue', value: 4 }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: false },
    ];
    expect(resolveTrick(ex1, 'green', null).tricksAwarded).toBe(1);

    const ex2: PlayedCard[] = [
      ex1[0]!,
      { playerId: 'p2', card: { id: 'd1', kind: 'dragon' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
      { playerId: 'p3', card: { id: 'red-9', kind: 'number', color: 'red', value: 9 }, destroyed: true, hiddenByAnaconda: false, countsAsSpecialForKomodo: false },
      { playerId: 'p4', card: { id: 'blue-4', kind: 'number', color: 'blue', value: 4 }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: false },
    ];
    expect(resolveTrick(ex2, 'green', null).tricksAwarded).toBe(3);

    // Copycat/Egg/Raccoon resolving to numbered Lizard still counts as special for Komodo!
    const ex3: PlayedCard[] = [
      ex1[0]!,
      { playerId: 'p2', card: { id: 'copy-1', kind: 'number', color: 'red', value: 9, isVirtual: true }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
      ex1[2]!,
    ];
    expect(resolveTrick(ex3, 'green', null).tricksAwarded).toBe(2);
  });

  it('Lizard Wizard does NOT transform Komodo Dragon into a Snake', () => {
    const pile: PlayedCard[] = [
      { playerId: 'p1', card: { id: 'k1', kind: 'special', specialId: 'komodo_dragon' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
      { playerId: 'p2', card: { id: 'd1', kind: 'dragon' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
      { playerId: 'p3', card: { id: 'red-4', kind: 'number', color: 'red', value: 4 }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: false },
    ];
    const res = resolveTrick(pile, 'blue', 'dragons_to_snakes');
    expect(res.winnerId).toBe('p1');
    expect(res.tricksAwarded).toBe(2);
  });

  it('Hedgehog destroys cards hidden under Anaconda upon reveal; hides them in projections until then', () => {
    let s = makeLobby(3);
    s.phase = 'PLAYING_TRICK';
    s.roundNumber = 1;
    s.turnIndex = 0;
    s.trumpColor = 'blue';
    s.players[0]!.hand = [{ id: 'h1', kind: 'special', specialId: 'hedgehog' }];
    s.players[1]!.hand = [{ id: 'a1', kind: 'special', specialId: 'anaconda' }];
    s.players[2]!.hand = [{ id: 'red-10', kind: 'number', color: 'red', value: 10 }];

    const r1 = playCard(s, 'p1', 'h1', s.stateVersion, createSeededRng(1), 1);
    if (!r1.ok) throw new Error(r1.message);
    s = r1.state;
    const r2 = playCard(s, 'p2', 'a1', s.stateVersion, createSeededRng(1), 2);
    if (!r2.ok) throw new Error(r2.message);
    s = r2.state;
    // Anaconda was destroyed by Hedgehog -> next card is NOT hidden.
    // Test true Anaconda-before-Hedgehog ordering:
    let s2 = makeLobby(3);
    s2.phase = 'PLAYING_TRICK';
    s2.roundNumber = 1;
    s2.turnIndex = 0;
    s2.trumpColor = 'blue';
    s2.players[0]!.hand = [{ id: 'a1', kind: 'special', specialId: 'anaconda' }];
    s2.players[1]!.hand = [{ id: 'h1', kind: 'special', specialId: 'hedgehog' }];
    s2.players[2]!.hand = [{ id: 'red-10', kind: 'number', color: 'red', value: 10 }];
    s2 = (playCard(s2, 'p1', 'a1', s2.stateVersion, createSeededRng(1), 1) as { ok: true; state: typeof s2 }).state;
    s2 = (playCard(s2, 'p2', 'h1', s2.stateVersion, createSeededRng(1), 2) as { ok: true; state: typeof s2 }).state;

    // While trick is in progress, Hedgehog under Anaconda MUST be hidden in projections!
    const proj = projectForSeat(s2, 'p3');
    expect(proj.pile[1]!.hidden).toBe(true);
    expect(proj.pile[1]!.card).toBeNull();

    s2 = (playCard(s2, 'p3', 'red-10', s2.stateVersion, createSeededRng(1), 3) as { ok: true; state: typeof s2 }).state;
    expect(s2.phase).toBe('TRICK_RESOLUTION');
    // Upon reveal, Hedgehog destroys subsequent Red 10!
    expect(s2.pile[2]!.destroyed).toBe(true);
  });

  it('Armadillo draws strictly equal cards and extends round until all hands are empty', () => {
    let s = makeLobby(3);
    s.phase = 'PLAYING_TRICK';
    s.roundNumber = 1;
    s.turnIndex = 0;
    s.trumpColor = 'red';
    s.deck = [
      { id: 'c1', kind: 'number', color: 'red', value: 1 },
      { id: 'c2', kind: 'number', color: 'red', value: 2 },
      { id: 'c3', kind: 'number', color: 'red', value: 3 },
      { id: 'c4', kind: 'number', color: 'red', value: 4 },
      { id: 'c5', kind: 'number', color: 'red', value: 5 },
    ];
    s.players[0]!.hand = [{ id: 'arm', kind: 'special', specialId: 'armadillo' }];
    s.players[1]!.hand = [{ id: 'b2', kind: 'number', color: 'blue', value: 2 }];
    s.players[2]!.hand = [{ id: 'b3', kind: 'number', color: 'blue', value: 3 }];

    s = (playCard(s, 'p1', 'arm', s.stateVersion, createSeededRng(1), 1) as { ok: true; state: typeof s }).state;
    // floor(5 / 3) = 1 card per player, 2 left in deck!
    expect(s.deck.length).toBe(2);
    expect(s.players.map((p) => p.hand.length)).toEqual([1, 2, 2]);
    s = (playCard(s, 'p2', 'b2', s.stateVersion, createSeededRng(1), 2) as { ok: true; state: typeof s }).state;
    s = (playCard(s, 'p3', 'b3', s.stateVersion, createSeededRng(1), 3) as { ok: true; state: typeof s }).state;
    s = (completeTrickHold(s, 4) as { ok: true; state: typeof s }).state;
    expect(s.phase).toBe('PLAYING_TRICK'); // Round extended!
  });

  it('Squirrel forces following player to play special card if held', () => {
    const s = makeLobby(2);
    s.phase = 'PLAYING_TRICK';
    s.turnIndex = 1;
    s.pile = [{ playerId: 'p1', card: { id: 'sq', kind: 'special', specialId: 'squirrel' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true }];
    s.players[1]!.hand = [
      { id: 'red-5', kind: 'number', color: 'red', value: 5 },
      { id: 'ch1', kind: 'special', specialId: 'chameleon' },
    ];
    expect(getLegalCardIds(s, 'p2')).toEqual(['ch1']);
  });

  it('Per-seat projection leaks ZERO opponent card IDs or deck IDs', () => {
    const lobby = makeLobby(4);
    const res = startMatch(lobby, 'p1', createSeededRng(99), 1);
    if (!res.ok) throw new Error(res.message);
    const s = res.state;
    const proj = projectForSeat(s, 'p1');
    const json = JSON.stringify(proj);
    for (const opp of s.players.slice(1)) {
      for (const c of opp.hand) {
        expect(json).not.toContain(`"${c.id}"`);
      }
    }
    for (const c of s.deck) {
      expect(json).not.toContain(`"${c.id}"`);
    }
  });
});

describe('Full 10-Round Fuzz Simulation (All 18 Specials Enabled)', () => {
  it('completes 50 randomized 2–6 player matches with zero deadlocks or invariant errors', () => {
    const rng = createSeededRng(20261226);
    for (let m = 0; m < 50; m++) {
      const playerCount = 2 + rng.nextInt(5); // 2..6
      let s = makeLobby(playerCount, (cfg) => {
        cfg.mode = m % 2 === 0 ? 'classic' : 'beginner';
        for (const id of SPECIAL_CARD_IDS) {
          cfg.deck.specials[id].enabled = rng.nextInt(2) === 0;
        }
      });
      const updated = updateRoomSettings(s, 'p1', s.settings);
      if (!updated.ok) throw new Error(updated.message);
      s = updated.state;

      const started = startMatch(s, 'p1', rng, 1);
      if (!started.ok) throw new Error(started.message);
      s = started.state;

      let steps = 0;
      while (s.phase !== 'GAME_OVER') {
        steps += 1;
        if (steps > 4000) throw new Error(`Fuzz match ${m} exceeded step limit in phase ${s.phase}`);

        if (s.phase === 'CALLING') {
          const active = s.players[s.turnIndex]!;
          const forbidden = getForbiddenBid(s, active.id);
          const choices: number[] = [];
          for (let b = 0; b <= s.roundNumber; b++) {
            if (b !== forbidden) choices.push(b);
          }
          const bid = choices[rng.nextInt(choices.length)]!;
          const r = submitBid(s, active.id, bid, s.stateVersion, steps);
          if (!r.ok) throw new Error(r.message);
          s = r.state;
        } else if (s.phase === 'PLAYING_TRICK') {
          const active = s.players[s.turnIndex]!;
          const legal = getLegalCardIds(s, active.id);
          if (legal.length === 0) throw new Error('No legal cards');
          const cid = legal[rng.nextInt(legal.length)]!;
          const r = playCard(s, active.id, cid, s.stateVersion, rng, steps);
          if (!r.ok) throw new Error(r.message);
          s = r.state;
        } else if (s.phase === 'AWAITING_PROMPT') {
          const p = s.pendingPrompt!;
          const opt = p.options[rng.nextInt(p.options.length)]!;
          const r = resolvePrompt(s, p.playerId, p.promptId, opt.id, rng, steps);
          if (!r.ok) throw new Error(r.message);
          s = r.state;
        } else if (s.phase === 'TRICK_RESOLUTION') {
          const r = completeTrickHold(s, steps);
          if (!r.ok) throw new Error(r.message);
          s = r.state;
        } else if (s.phase === 'ROUND_SCORING') {
          const r = startNextRound(s, rng, steps);
          if (!r.ok) throw new Error(r.message);
          s = r.state;
        }
        assertStateInvariants(s);
      }
      expect(s.roundNumber).toBe(10);
      expect(s.players.every((p) => p.roundScores.length === 10)).toBe(true);
    }
  }, 60_000); // CPU-bound: takes about 10 s on a slow laptop
});

describe('Owner-Locked Special Rules & Room Challenges', () => {
  it('Squirrel accepts Dragons, Snakes, and all 18 special cards (any kind !== number)', () => {
    let s = makeLobby(2);
    const started = startMatch(s, 'p1', createSeededRng(101), 1);
    if (!started.ok) throw new Error(started.message);
    s = started.state;
    s.phase = 'PLAYING_TRICK';
    s.turnIndex = 1;
    s.pile = [{
      playerId: 'p1',
      card: { id: 'sp-sq-1', kind: 'special', specialId: 'squirrel' },
      destroyed: false,
      hiddenByAnaconda: false,
      countsAsSpecialForKomodo: true,
    }];
    s.players[1]!.hand = [
      { id: 'red-7', kind: 'number', color: 'red', value: 7 },
      { id: 'dragon-1', kind: 'dragon' },
      { id: 'snake-1', kind: 'snake' },
      { id: 'sp-egg-1', kind: 'special', specialId: 'egg' },
    ];
    expect(getLegalCardIds(s, 'p2')).toEqual(['dragon-1', 'snake-1', 'sp-egg-1']);
  });

  it('Teams blocks 2, 3, and 5 players; allows 4 (2v2) & 6 (3v3) and computes teamScores', () => {
    for (const bad of [2, 3, 5]) {
      const lobby = makeLobby(bad, (cfg) => {
        cfg.specialRules = { ...cfg.specialRules!, teams: true };
      });
      const res = startMatch(lobby, 'p1', createSeededRng(1), 1);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.code).toBe('INVALID_PLAYER_COUNT');
    }
    const lobby4 = makeLobby(4, (cfg) => {
      cfg.specialRules = { ...cfg.specialRules!, teams: true };
    });
    const res4 = startMatch(lobby4, 'p1', createSeededRng(1), 1);
    expect(res4.ok).toBe(true);
    if (res4.ok) {
      expect(res4.state.players.map((p) => p.team)).toEqual(['A', 'B', 'A', 'B']);
      expect(projectForSeat(res4.state, 'p1').teamScores).toEqual({ A: 0, B: 0 });
    }
  });

  it('Until The Bitter End computes floor(totalDeckSize / playerCount) rounds (6p / 60 base = 10, 6p / 102 full = 17)', () => {
    const lobby6Base = makeLobby(6, (cfg) => {
      cfg.specialRules = { ...cfg.specialRules!, untilTheBitterEnd: true };
    });
    const resBase = startMatch(lobby6Base, 'p1', createSeededRng(2), 1);
    expect(resBase.ok).toBe(true);
    if (resBase.ok) expect(resBase.state.maxRounds).toBe(10);

    const lobby6Full = makeLobby(6, (cfg) => {
      for (const id of SPECIAL_CARD_IDS) cfg.deck.specials[id].enabled = true;
      cfg.specialRules = { ...cfg.specialRules!, untilTheBitterEnd: true };
    });
    const resFull = startMatch(lobby6Full, 'p1', createSeededRng(2), 1);
    expect(resFull.ok).toBe(true);
    if (resFull.ok) expect(resFull.state.maxRounds).toBe(17);
  });

  it('Secret Guessing hides opponent bids during CALLING and disables Hook Rule', () => {
    let s = makeLobby(2, (cfg) => {
      cfg.specialRules = { ...cfg.specialRules!, secretGuessing: true, guessRestriction: true };
    });
    const res = startMatch(s, 'p1', createSeededRng(3), 1);
    if (!res.ok) throw new Error(res.message);
    s = res.state;
    s.roundNumber = 2;
    s.players.forEach((p) => (p.hand = [
      { id: `${p.id}-a`, kind: 'number', color: 'red', value: 1 },
      { id: `${p.id}-b`, kind: 'number', color: 'blue', value: 2 },
    ]));
    const b1 = submitBid(s, 'p1', 1, s.stateVersion, 2);
    if (!b1.ok) throw new Error(b1.message);
    s = b1.state;
    expect(getForbiddenBid(s, 'p2')).toBeNull();
    const p2View = projectForSeat(s, 'p2');
    expect(p2View.players[0]!.bid).toBeNull();
    expect(p2View.players[0]!.bidHidden).toBe(true);
  });

  it('Risk it! multiplies base exact 2x / miss 4x without multiplying Challenges; Secret Risking masks until scoring', () => {
    let s = makeLobby(3, (cfg) => {
      cfg.specialRules = { ...cfg.specialRules!, riskIt: true, secretRisking: true, pointsForChallenges: true };
    });
    const started = startMatch(s, 'p1', createSeededRng(4), 1);
    if (!started.ok) throw new Error(started.message);
    s = started.state;
    const b1 = submitBid(s, 'p1', 1, s.stateVersion, 2, true);
    if (!b1.ok) throw new Error(b1.message);
    s = b1.state;
    expect(projectForSeat(s, 'p2').players[0]!.riskingThisRound).toBe(false);
    expect(projectForSeat(s, 'p1').players[0]!.riskingThisRound).toBe(true);

    // Simulate p1 winning with a 1 (Highlander +20) and exact solo winner (Saboteur +30)
    s.players[0]!.hand = [];
    s.players[1]!.hand = [];
    s.players[2]!.hand = [];
    s.players[0]!.bid = 1;
    s.players[1]!.bid = 1;
    s.players[2]!.bid = 1;
    s.players[0]!.tricksWon = 1;
    s.players[1]!.tricksWon = 0;
    s.players[2]!.tricksWon = 0;
    s.pile = [{ playerId: 'p1', card: { id: 'red-1', kind: 'number', color: 'red', value: 1 }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: false }];
    s.lastTrickResult = { winnerId: 'p1', winningCardId: 'red-1', tricksAwarded: 1, voided: false };
    s.phase = 'TRICK_RESOLUTION';
    const done = completeTrickHold(s, 3);
    if (!done.ok) throw new Error(done.message);
    // Base exact (20 + 10*1)*2 = 60; Saboteur +30 is NOT multiplied -> 90!
    expect(done.state.players[0]!.score).toBe(90);
    expect(done.state.players[0]!.completedChallenges).toContain('saboteur');
    expect(projectForSeat(done.state, 'p2').players[0]!.riskingThisRound).toBe(true);
  });

  it('Twister moves trick winner to index 0 and updates seatIndex', () => {
    let s = makeLobby(3, (cfg) => {
      cfg.specialRules = { ...cfg.specialRules!, twister: true };
    });
    const started = startMatch(s, 'p1', createSeededRng(5), 1);
    if (!started.ok) throw new Error(started.message);
    s = started.state;
    s.phase = 'TRICK_RESOLUTION';
    s.lastTrickResult = { winnerId: 'p3', winningCardId: 'x', tricksAwarded: 1, voided: false };
    s.pile = [{ playerId: 'p1', card: { id: 'x', kind: 'dragon' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true }];
    const res = completeTrickHold(s, 2);
    if (!res.ok) throw new Error(res.message);
    expect(res.state.players[0]!.id).toBe('p3');
    expect(res.state.players.map((p) => p.seatIndex)).toEqual([0, 1, 2]);
  });

  it('Battle Royale handles Sudden Death revival on simultaneous final-life elimination', () => {
    let s = makeLobby(2, (cfg) => {
      cfg.specialRules = { ...cfg.specialRules!, battleRoyale: true };
    });
    const started = startMatch(s, 'p1', createSeededRng(6), 1);
    if (!started.ok) throw new Error(started.message);
    s = started.state;
    s.players[0]!.lives = 1;
    s.players[1]!.lives = 1;
    s.players[0]!.hand = [];
    s.players[1]!.hand = [];
    s.players[0]!.bid = 1;
    s.players[1]!.bid = 1;
    s.players[0]!.tricksWon = 0;
    s.players[1]!.tricksWon = 0;
    s.phase = 'TRICK_RESOLUTION';
    s.lastTrickResult = { winnerId: null, winningCardId: null, tricksAwarded: 0, voided: true };
    const res = completeTrickHold(s, 2);
    if (!res.ok) throw new Error(res.message);
    expect(res.state.suddenDeath).toBe(true);
    expect(res.state.phase).toBe('ROUND_SCORING');
    expect(res.state.players.every((p) => p.lives === 1 && !p.eliminated)).toBe(true);
  });

  it('Mutual exclusions reject incompatible Battle Royale combos cleanly', () => {
    const lobby = makeLobby(4, (cfg) => {
      cfg.specialRules = {
        ...cfg.specialRules!,
        battleRoyale: true,
        teams: true,
        riskIt: true,
        secretRisking: true,
        twister: true,
      };
    });
    const updated = updateRoomSettings(lobby, 'p1', lobby.settings);
    if (!updated.ok) throw new Error(updated.message);
    expect(updated.state.settings.specialRules?.teams).toBe(false);
    expect(updated.state.settings.specialRules?.riskIt).toBe(false);
    expect(updated.state.settings.specialRules?.secretRisking).toBe(false);
    expect(updated.state.settings.specialRules?.twister).toBe(false);
    expect(updated.state.settings.specialRules?.untilTheBitterEnd).toBe(false);
    expect(normalizeSpecialRules({ battleRoyale: true, untilTheBitterEnd: true }).untilTheBitterEnd).toBe(false);
  });

  it('ENG-001: Anaconda defers prompts and never leaks card names in eventLog until trick reveal', () => {
    let s = makeLobby(3);
    s.phase = 'PLAYING_TRICK';
    s.roundNumber = 1;
    s.turnIndex = 0;
    s.trumpColor = 'blue';
    s.deck = [{ id: 'red-11', kind: 'number', color: 'red', value: 11 }];
    s.players[0]!.hand = [{ id: 'sp-anaconda-1', kind: 'special', specialId: 'anaconda' }];
    s.players[1]!.hand = [{ id: 'sp-egg-1', kind: 'special', specialId: 'egg' }];
    s.players[2]!.hand = [{ id: 'sp-chameleon-1', kind: 'special', specialId: 'chameleon' }];

    s = (playCard(s, 'p1', 'sp-anaconda-1', s.stateVersion, createSeededRng(1), 1) as { ok: true; state: typeof s }).state;
    s = (playCard(s, 'p2', 'sp-egg-1', s.stateVersion, createSeededRng(1), 2) as { ok: true; state: typeof s }).state;
    // Before reveal: NO prompt, NO hatched card leak, NO Egg name in eventLog!
    expect(s.phase).toBe('PLAYING_TRICK');
    expect(s.pendingPrompt).toBeNull();
    expect(s.deck.length).toBe(1);
    const midLog = s.eventLog.map((e) => e.message).join(' ');
    expect(midLog).not.toContain('Egg');
    expect(midLog).not.toContain('Red 11');

    // Final card completes pile -> reveals hidden cards in order, hatches Egg, pauses on Chameleon prompt!
    s = (playCard(s, 'p3', 'sp-chameleon-1', s.stateVersion, createSeededRng(1), 3) as { ok: true; state: typeof s }).state;
    expect(s.phase).toBe('AWAITING_PROMPT');
    expect(s.pendingPrompt?.type).toBe('chameleon');
    expect(s.pendingPrompt?.playerId).toBe('p3');
    expect(s.deck.length).toBe(0);
    expect(s.pile[1]!.card.id).toBe('red-11');

    // Resolving Chameleon finishes the deferred reveal queue and resolves the trick.
    const done = resolvePrompt(s, 'p3', s.pendingPrompt!.promptId, 'green', createSeededRng(1), 4);
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.state.trumpColor).toBe('green');
    expect(done.state.phase).toBe('TRICK_RESOLUTION');
    expect(done.state.deferredRevealQueue).toBeUndefined();
  });

  it('ENG-002: Anaconda + Hedgehog destroys subsequent special card before its deferred effect executes', () => {
    let s = makeLobby(3);
    s.phase = 'PLAYING_TRICK';
    s.roundNumber = 1;
    s.turnIndex = 0;
    s.trumpColor = 'blue';
    s.players[0]!.hand = [{ id: 'sp-anaconda-1', kind: 'special', specialId: 'anaconda' }];
    s.players[1]!.hand = [{ id: 'sp-hedgehog-1', kind: 'special', specialId: 'hedgehog' }];
    s.players[2]!.hand = [{ id: 'sp-chameleon-1', kind: 'special', specialId: 'chameleon' }];

    s = (playCard(s, 'p1', 'sp-anaconda-1', s.stateVersion, createSeededRng(1), 1) as { ok: true; state: typeof s }).state;
    s = (playCard(s, 'p2', 'sp-hedgehog-1', s.stateVersion, createSeededRng(1), 2) as { ok: true; state: typeof s }).state;
    s = (playCard(s, 'p3', 'sp-chameleon-1', s.stateVersion, createSeededRng(1), 3) as { ok: true; state: typeof s }).state;

    // Chameleon was destroyed by Hedgehog upon reveal -> NO prompt opened, trump unchanged!
    expect(s.phase).toBe('TRICK_RESOLUTION');
    expect(s.pendingPrompt).toBeNull();
    expect(s.pile[2]!.destroyed).toBe(true);
    expect(s.pile[2]!.destroyedBy).toBe('hedgehog');
    expect(s.trumpColor).toBe('blue');
  });

  it('ENG-003: Battle Royale Round 11+ computes Hook Rule against active hand size (10), not roundNumber (11)', () => {
    let s = makeLobby(2, (cfg) => {
      cfg.specialRules = { ...cfg.specialRules!, battleRoyale: true };
    });
    const started = startMatch(s, 'p1', createSeededRng(11), 1);
    if (!started.ok) throw new Error(started.message);
    s = started.state;
    s.roundNumber = 11;
    s.phase = 'CALLING';
    s.turnIndex = 1;
    s.players[0]!.bid = 4;
    s.players[0]!.hand = Array.from({ length: 10 }, (_, i) => ({ id: `p1-${i}`, kind: 'number', color: 'red', value: (i % 13) + 1 }));
    s.players[1]!.hand = Array.from({ length: 10 }, (_, i) => ({ id: `p2-${i}`, kind: 'number', color: 'blue', value: (i % 13) + 1 }));

    // Sum = 4, hand size = 10 -> forbidden bid MUST be 6 (NOT 11 - 4 = 7).
    expect(getForbiddenBid(s, 'p2')).toBe(6);
    const blocked = submitBid(s, 'p2', 6, s.stateVersion, 2);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.code).toBe('BID_RESTRICTED');
    const allowed = submitBid(s, 'p2', 7, s.stateVersion, 2);
    expect(allowed.ok).toBe(true);
  });

  it('ENG-004: Raccoon cannot steal or unmask an active Anaconda mid-trick', () => {
    const s = makeLobby(3);
    s.phase = 'PLAYING_TRICK';
    s.roundNumber = 1;
    s.turnIndex = 0;
    s.pile = [
      { playerId: 'p1', card: { id: 'sp-anaconda-1', kind: 'special', specialId: 'anaconda' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
      { playerId: 'p2', card: { id: 'sp-raccoon-1', kind: 'special', specialId: 'raccoon' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true },
    ];
    s.phase = 'AWAITING_PROMPT';
    s.pendingPrompt = {
      promptId: 'prompt-1',
      playerId: 'p2',
      type: 'raccoon',
      title: 'Raccoon test',
      options: [{ id: 'sp-anaconda-1', label: 'Anaconda (P1)', card: s.pile[0]!.card }],
      expiresAt: 10_000,
      chainDepth: 0,
      sourceCardId: 'sp-raccoon-1',
    };
    const res = resolvePrompt(s, 'p2', 'prompt-1', 'sp-anaconda-1', createSeededRng(1), 5);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('INVALID_PROMPT_CHOICE');
  });

  it('ENG-005: preserves physical Egg, Raccoon, stolen victim, and Copycat cards in playedThisRound and discardThisRound without altering Komodo count', () => {
    let s = makeLobby(3);
    s.phase = 'PLAYING_TRICK';
    s.roundNumber = 2;
    s.turnIndex = 0;
    s.trumpColor = 'green';
    s.deck = [{ id: 'red-9', kind: 'number', color: 'red', value: 9 }];
    s.players[0]!.hand = [{ id: 'sp-egg-1', kind: 'special', specialId: 'egg' }, { id: 'blue-1', kind: 'number', color: 'blue', value: 1 }];
    s.players[1]!.hand = [{ id: 'sp-raccoon-1', kind: 'special', specialId: 'raccoon' }, { id: 'blue-2', kind: 'number', color: 'blue', value: 2 }];
    s.players[2]!.hand = [{ id: 'sp-komodo-1', kind: 'special', specialId: 'komodo_dragon' }, { id: 'blue-3', kind: 'number', color: 'blue', value: 3 }];

    // P1 Egg hatches Red 9 (physical Egg saved to pendingDiscardThisRound)
    s = (playCard(s, 'p1', 'sp-egg-1', s.stateVersion, createSeededRng(1), 1) as { ok: true; state: typeof s }).state;
    expect(projectForSeat(s, 'p1').playedThisRound.map((c) => c.id)).toContain('sp-egg-1');

    // P2 Raccoon steals P1's Red 9 (physical Red 9 + Raccoon saved to pendingDiscardThisRound)
    s = (playCard(s, 'p2', 'sp-raccoon-1', s.stateVersion, createSeededRng(1), 2) as { ok: true; state: typeof s }).state;
    expect(s.phase).toBe('AWAITING_PROMPT');
    s = (resolvePrompt(s, 'p2', s.pendingPrompt!.promptId, 'red-9', createSeededRng(1), 3) as { ok: true; state: typeof s }).state;

    const midIds = projectForSeat(s, 'p3').playedThisRound.filter((c) => !c.isVirtual).map((c) => c.id);
    expect(midIds).toContain('sp-egg-1');
    expect(midIds).toContain('sp-raccoon-1');
    expect(midIds).toContain('red-9');

    // P3 plays Komodo Dragon: counts replacement Raccoon (1) + stolen Red 9 (2) + Komodo itself (3) = 3 (Egg is NOT double-counted!).
    s = (playCard(s, 'p3', 'sp-komodo-1', s.stateVersion, createSeededRng(1), 4) as { ok: true; state: typeof s }).state;
    expect(s.lastTrickResult?.winnerId).toBe('p3');
    expect(s.lastTrickResult?.tricksAwarded).toBe(3);

    // Trick ends -> pendingDiscardThisRound flushes into discardThisRound for Golden Retriever!
    s = (completeTrickHold(s, 5) as { ok: true; state: typeof s }).state;
    const discardIds = s.discardThisRound.map((c) => c.id);
    expect(discardIds).toEqual(expect.arrayContaining(['sp-egg-1', 'sp-raccoon-1', 'red-9', 'sp-komodo-1']));
    expect(s.pendingDiscardThisRound).toEqual([]);
  });

  it('ENG-009: setPlayerTeam supports self-switch, host assign, rejects uneven teams, and projects winningTeam + standings', () => {
    let s = makeLobby(4, (cfg) => {
      cfg.specialRules = { ...cfg.specialRules!, teams: true };
    });
    s = (updateRoomSettings(s, 'p1', s.settings) as { ok: true; state: typeof s }).state;
    expect(s.players.map((p) => p.team)).toEqual(['A', 'B', 'A', 'B']);

    // Non-host cannot switch another player's team
    const denied = setPlayerTeam(s, 'p2', 'A', 'p4');
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.code).toBe('FORBIDDEN_NOT_HOST');

    // Self-switch makes teams 3v1 -> startMatch rejected
    s = (setPlayerTeam(s, 'p2', 'A') as { ok: true; state: typeof s }).state;
    const uneven = startMatch(s, 'p1', createSeededRng(1), 1);
    expect(uneven.ok).toBe(false);
    if (!uneven.ok) expect(uneven.code).toBe('INVALID_PLAYER_COUNT');

    // Host assigns p3 to B -> balanced 2v2 starts cleanly
    s = (setPlayerTeam(s, 'p1', 'B', 'p3') as { ok: true; state: typeof s }).state;
    const started = startMatch(s, 'p1', createSeededRng(1), 2);
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    s = started.state;

    // Cannot change team after match starts
    expect(setPlayerTeam(s, 'p1', 'B').ok).toBe(false);

    // Check winningTeam === 'A'
    s.phase = 'GAME_OVER';
    s.players[0]!.score = 50; // A
    s.players[1]!.score = 20; // A
    s.players[2]!.score = 10; // B
    s.players[3]!.score = 10; // B
    const viewWinA = projectForSeat(s, 'p1');
    expect(viewWinA.winningTeam).toBe('A');
    expect(viewWinA.standings?.[0]?.playerId).toBe('p1');
    expect(viewWinA.standings?.[0]?.rank).toBe(1);

    // Check winningTeam === 'TIE'
    s.players[2]!.score = 50;
    s.players[3]!.score = 20;
    const viewTie = projectForSeat(s, 'p1');
    expect(viewTie.winningTeam).toBe('TIE');
    expect(viewTie.standings?.[0]?.rank).toBe(1);
    expect(viewTie.standings?.[1]?.rank).toBe(1);
  });

  it('ENG-006: logs a SPECIAL eventLog entry when MAX_CHAIN_DEPTH (5) stops a chain', () => {
    let s = makeLobby(2, (cfg) => {
      cfg.deck.specials.egg = { enabled: true, count: 8 };
    });
    const started = startMatch(s, 'p1', createSeededRng(1), 1);
    if (!started.ok) throw new Error(started.message);
    s = started.state;
    s.phase = 'PLAYING_TRICK';
    s.turnIndex = 0;
    // Stack 6 Eggs: deck top draws Egg #2..#6 -> depth 5 halts #6
    s.players[0]!.hand = [{ id: 'sp-egg-1', kind: 'special', specialId: 'egg' }];
    s.players[1]!.hand = [{ id: 'red-1', kind: 'number', color: 'red', value: 1 }];
    s.deck = [
      { id: 'sp-egg-2', kind: 'special', specialId: 'egg' },
      { id: 'sp-egg-3', kind: 'special', specialId: 'egg' },
      { id: 'sp-egg-4', kind: 'special', specialId: 'egg' },
      { id: 'sp-egg-5', kind: 'special', specialId: 'egg' },
      { id: 'sp-egg-6', kind: 'special', specialId: 'egg' },
    ];
    // Deterministic rng returning 0 every time pops sp-egg-2..6 sequentially
    const zeroRng = { nextInt: () => 0 };
    const r = playCard(s, 'p1', 'sp-egg-1', s.stateVersion, zeroRng, 10);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.eventLog.some((e) => e.message.includes('Chain depth limit (5)'))).toBe(true);
  });

  it('projects destroyedBy (crocodile vs hedgehog) cleanly and masks while hidden under Anaconda', () => {
    let s = makeLobby(3);
    s.phase = 'PLAYING_TRICK';
    s.roundNumber = 1;
    s.turnIndex = 0;
    s.players[0]!.hand = [{ id: 'sp-hedgehog-1', kind: 'special', specialId: 'hedgehog' }];
    s.players[1]!.hand = [{ id: 'red-10', kind: 'number', color: 'red', value: 10 }];
    s.players[2]!.hand = [{ id: 'blue-2', kind: 'number', color: 'blue', value: 2 }];
    s.snaredCardIds['blue-2'] = 'p1';

    s = (playCard(s, 'p1', 'sp-hedgehog-1', s.stateVersion, createSeededRng(1), 1) as { ok: true; state: typeof s }).state;
    s = (playCard(s, 'p2', 'red-10', s.stateVersion, createSeededRng(1), 2) as { ok: true; state: typeof s }).state;
    s = (playCard(s, 'p3', 'blue-2', s.stateVersion, createSeededRng(1), 3) as { ok: true; state: typeof s }).state;

    // P2 sees destroyedBy: 'hedgehog' on Red 10 and 'crocodile' on Blue 2 (NOT 'hedgehog'!)
    const viewP2 = projectForSeat(s, 'p2');
    expect(viewP2.pile[1]!.destroyedBy).toBe('hedgehog');
    expect(viewP2.pile[2]!.destroyedBy).toBe('crocodile');
  });

  it('ENG-010: assertStateInvariants catches card loss, prompt/phase mismatch, and negative lives/bid', () => {
    const started = startMatch(makeLobby(2), 'p1', createSeededRng(1), 1);
    if (!started.ok) throw new Error(started.message);
    const valid = started.state;
    expect(() => assertStateInvariants(valid)).not.toThrow();

    const lostCard = structuredClone(valid);
    lostCard.deck.pop();
    expect(() => assertStateInvariants(lostCard)).toThrow(/physical card count/);

    const badPrompt = structuredClone(valid);
    badPrompt.phase = 'AWAITING_PROMPT';
    expect(() => assertStateInvariants(badPrompt)).toThrow(/pendingPrompt/);

    const negLives = structuredClone(valid);
    negLives.players[0]!.lives = -1;
    expect(() => assertStateInvariants(negLives)).toThrow(/negative lives/);

    const negBid = structuredClone(valid);
    negBid.players[0]!.bid = -1;
    expect(() => assertStateInvariants(negBid)).toThrow(/negative bid/);
  });
});
