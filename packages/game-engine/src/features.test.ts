import { describe, expect, it } from 'vitest';
import {
  SPECIAL_CARD_IDS,
  computeSuperlatives,
  type Card,
  type ChaosTwist,
  type GameState,
  type RoomSettings,
} from '@lisko/shared';
import {
  addPlayerToLobby,
  assertStateInvariants,
  chooseBotAction,
  completeTrickHold,
  createDefaultRoomSettings,
  createLobbyState,
  createSeededRng,
  getVisibleHistory,
  playCard,
  projectForSeat,
  removePlayer,
  resolvePrompt,
  resolveTrick,
  startMatch,
  startNextRound,
  submitBid,
  type EngineResult,
  type Rng,
} from './index.js';

const unwrap = (r: EngineResult): GameState => {
  if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
  return r.state;
};

function start(count: number, configure: (s: RoomSettings) => void = () => {}, rng: Rng = createSeededRng(7)): GameState {
  const settings = createDefaultRoomSettings();
  configure(settings);
  let s = createLobbyState('ABCDEF', { id: 'p1', name: 'P1' }, settings);
  for (let i = 2; i <= count; i++) s = unwrap(addPlayerToLobby(s, { id: `p${i}`, name: `P${i}` }, 0));
  return unwrap(startMatch(s, 'p1', rng, 1000));
}

/** One bot decision, made only from the redacted view of whoever must act. */
function botStep(s: GameState, rng: Rng, now: number): GameState {
  if (s.phase === 'TRICK_RESOLUTION') return unwrap(completeTrickHold(s, now));
  if (s.phase === 'ROUND_SCORING') return unwrap(startNextRound(s, rng, now));
  const actor = s.phase === 'AWAITING_PROMPT' ? s.pendingPrompt!.playerId : s.players[s.turnIndex]!.id;
  const action = chooseBotAction(projectForSeat(s, actor));
  if (!action) throw new Error(`Bot had no move in ${s.phase}`);
  if (action.kind === 'bid') return unwrap(submitBid(s, actor, action.bid, s.stateVersion, now));
  if (action.kind === 'play') return unwrap(playCard(s, actor, action.cardId, s.stateVersion, rng, now));
  return unwrap(resolvePrompt(s, actor, action.promptId, action.optionId, rng, now));
}

const playUntil = (s: GameState, done: (s: GameState) => boolean, rng: Rng): GameState => {
  for (let i = 0; !done(s); i++) {
    if (i > 6000) throw new Error(`stuck in ${s.phase}`);
    s = botStep(s, rng, 2000 + i);
  }
  return s;
};

const allSpecials = (settings: RoomSettings) => {
  for (const id of SPECIAL_CARD_IDS) settings.deck.specials[id].enabled = true;
};

describe('Bot takeover (FR-046)', () => {
  it('finishes full matches with every special card, always choosing legal moves', () => {
    for (let seed = 1; seed <= 5; seed++) {
      const rng = createSeededRng(seed);
      const s = playUntil(start(2 + (seed % 5), allSpecials, rng), (x) => {
        assertStateInvariants(x);
        return x.phase === 'GAME_OVER';
      }, rng);
      expect(s.players.every((p) => p.roundScores.length === 10)).toBe(true);
      expect(s.endedAt).toBeGreaterThan(s.startedAt!);
    }
  }, 20_000);

  it('does nothing for a seat that is not up, or for a spectator', () => {
    const s = start(3);
    expect(chooseBotAction(projectForSeat(s, 'p2'))).toBeNull();
    expect(chooseBotAction(projectForSeat(s, 'watcher'))).toBeNull();
  });

  it('avoids the forbidden guess', () => {
    const s = start(2);
    const view = projectForSeat(s, 'p1');
    for (const forbiddenBid of [0, 1]) {
      const action = chooseBotAction({ ...view, forbiddenBid });
      expect(action?.kind === 'bid' && action.bid !== forbiddenBid && action.bid >= 0 && action.bid <= 1).toBe(true);
    }
  });
});

describe('Kick mid-match (FR-045)', () => {
  it('deals the same round again without the player and keeps earlier scores', () => {
    const rng = createSeededRng(3);
    const s = playUntil(start(4, allSpecials, rng), (x) => x.roundNumber === 4 && x.phase === 'PLAYING_TRICK', rng);
    const before = Object.fromEntries(s.players.map((p) => [p.id, p.roundScores.at(-1)!.cumulative]));
    const next = unwrap(removePlayer(s, 'p1', 'p3', rng, 9));
    expect(next.phase).toBe('CALLING');
    expect(next.roundNumber).toBe(4);
    expect(next.players.map((p) => [p.id, p.seatIndex, p.hand.length, p.bid])).toEqual([
      ['p1', 0, 4, null], ['p2', 1, 4, null], ['p4', 2, 4, null],
    ]);
    for (const p of next.players) expect(p.score).toBe(before[p.id]);
    expect(next.history!.map((r) => r.roundNumber)).toEqual([1, 2, 3, 4]);
    assertStateInvariants(next);
    expect(playUntil(next, (x) => x.phase === 'GAME_OVER', rng).players).toHaveLength(3);
  });

  it('gives back a Risk it! and a challenge award earned in the replayed round', () => {
    let s = start(3, (c) => { c.specialRules!.riskIt = true; });
    s = unwrap(submitBid(s, 'p1', 0, s.stateVersion, 1, true));
    s.players[0]!.score = 20;
    s.players[0]!.challengePoints = 20;
    s.players[0]!.completedChallenges = ['highlander'];
    s.lastChallengeAwards = [{ playerId: 'p1', challengeId: 'highlander', points: 20 }];
    const p1 = unwrap(removePlayer(s, 'p1', 'p3', createSeededRng(1), 2)).players[0]!;
    expect(p1).toMatchObject({ score: 0, challengePoints: 0, completedChallenges: [], risksUsed: 0, riskUsed: false, riskingThisRound: false });
  });

  it('only the host may kick, never themselves, and never out of a Teams match', () => {
    const s = start(3);
    expect(removePlayer(s, 'p2', 'p3', createSeededRng(1), 1)).toMatchObject({ code: 'FORBIDDEN_NOT_HOST' });
    expect(removePlayer(s, 'p1', 'p1', createSeededRng(1), 1)).toMatchObject({ code: 'INVALID_PAYLOAD' });
    const teams = start(4, (c) => { c.specialRules!.teams = true; });
    expect(removePlayer(teams, 'p1', 'p2', createSeededRng(1), 1)).toMatchObject({ code: 'INVALID_PHASE' });
  });

  it('returns to the lobby when one player is left, and ends Battle Royale on the last survivor', () => {
    const lobby = unwrap(removePlayer(start(2), 'p1', 'p2', createSeededRng(1), 1));
    expect(lobby).toMatchObject({ phase: 'LOBBY', roundNumber: 0, pendingPrompt: null });

    const br = start(3, (c) => { c.specialRules!.battleRoyale = true; });
    br.players[1]!.eliminated = true;
    br.players[1]!.hand = [];
    expect(unwrap(removePlayer(br, 'p1', 'p3', createSeededRng(1), 1)).phase).toBe('GAME_OVER');
    // Removing someone already out does not restart the round.
    const kept = unwrap(removePlayer(br, 'p1', 'p2', createSeededRng(1), 1));
    expect(kept.players.map((p) => p.hand)).toEqual([br.players[0]!.hand, br.players[2]!.hand]);
  });
});

describe('Risk it! limit (FR-047)', () => {
  it('allows as many risks as the host set and no more', () => {
    const rng = createSeededRng(5);
    let s = start(2, (c) => { Object.assign(c.specialRules!, { riskIt: true, riskItLimit: 2 }); }, rng);
    const used: number[] = [];
    for (let round = 1; round <= 3; round++) {
      s = playUntil(s, (x) => x.phase === 'CALLING' && x.roundNumber === round && x.players[x.turnIndex]!.id === 'p1', rng);
      const bid = chooseBotAction(projectForSeat(s, 'p1'));
      s = unwrap(submitBid(s, 'p1', bid?.kind === 'bid' ? bid.bid : 0, s.stateVersion, 1, true));
      used.push(s.players[0]!.risksUsed!);
      expect(s.players[0]!.riskingThisRound).toBe(round <= 2);
    }
    expect(used).toEqual([1, 2, 2]);
    s = playUntil(s, (x) => x.phase === 'GAME_OVER', rng);
    expect(s.players[0]!.roundScores.filter((r) => r.risked)).toHaveLength(2);
  });

  it('does not reveal a secret risk through the counter', () => {
    let s = start(2, (c) => { Object.assign(c.specialRules!, { riskIt: true, secretRisking: true, riskItLimit: 3 }); });
    s = unwrap(submitBid(s, 'p1', 0, s.stateVersion, 1, true));
    expect(projectForSeat(s, 'p1').players[0]!.risksUsed).toBe(1);
    expect(projectForSeat(s, 'p2').players[0]!.risksUsed).toBe(0);
  });
});

describe('Round history (FR-043)', () => {
  it('hides the round in play unless the host allows it, and hides everything when off', () => {
    const rng = createSeededRng(11);
    const s = playUntil(start(3, allSpecials, rng), (x) => x.roundNumber === 3 && x.history!.at(-1)!.tricks.length === 1 && x.phase === 'PLAYING_TRICK', rng);
    const rounds = (history: 'off' | 'finished' | 'live') => {
      s.settings.tableOptions = { history, spectators: true, botTakeover: true, stopwatch: true };
      return getVisibleHistory(s).map((r) => r.roundNumber);
    };
    expect(rounds('off')).toEqual([]);
    expect(projectForSeat(s, 'p1').lastTrick).toBeNull();
    expect(rounds('finished')).toEqual([1, 2]);
    expect(projectForSeat(s, 'p1').lastTrick!.plays).toHaveLength(3);
    expect(rounds('live')).toEqual([1, 2, 3]);
  });

  it('never sends other hands or a count of hidden specials to any viewer', () => {
    const rng = createSeededRng(11);
    const s = playUntil(start(3, allSpecials, rng), (x) => x.roundNumber === 5 && x.phase === 'PLAYING_TRICK', rng);
    const seen = JSON.stringify(projectForSeat(s, 'watcher'));
    for (const card of s.players.flatMap((p) => p.hand)) expect(seen).not.toContain(`"${card.id}"`);
    expect(projectForSeat(s, 'p1').players.some((p) => 'specialsPlayed' in p)).toBe(false);
  });
});

describe('Table moments and awards (FR-050, FR-051)', () => {
  it('tags the log with the moment to celebrate', () => {
    const card = (id: string, c: Partial<Card>): Card => ({ id, kind: 'number', ...c } as Card);
    let s = start(2);
    s.phase = 'PLAYING_TRICK';
    s.players[0]!.hand = [card('k', { kind: 'special', specialId: 'komodo_dragon' })];
    s.players[1]!.hand = [card('d', { kind: 'dragon' })];
    s = unwrap(playCard(s, 'p1', 'k', s.stateVersion, createSeededRng(1), 1));
    s = unwrap(playCard(s, 'p2', 'd', s.stateVersion, createSeededRng(1), 1));
    expect(s.eventLog.slice(-3).map((e) => [e.fx, e.fxCount])).toEqual([['special', undefined], ['dragon', undefined], ['komodo', 2]]);
  });

  it('awards superlatives, sharing ties and skipping empty ones', () => {
    const r = (bid: number, tricksWon: number, risked = false) => ({ roundNumber: 1, bid, tricksWon, delta: 0, cumulative: 0, risked });
    const awards = computeSuperlatives([
      { name: 'Ann', roundScores: [r(1, 1), r(2, 1)], specialsPlayed: 0 },
      { name: 'Bob', roundScores: [r(0, 0, true), r(2, 0)], specialsPlayed: 0 },
    ]);
    expect(awards.map((a) => [a.id, a.names])).toEqual([
      ['sharpest_eye', ['Ann', 'Bob']],
      ['risk_taker', ['Bob']],
      ['unluckiest', ['Ann']],
    ]);
  });
});

describe('Chaos Rounds (FR-059)', () => {
  const num = (id: string, color: 'red' | 'blue', value: number): Card => ({ id, kind: 'number', color, value });
  const chaos = (s: RoomSettings) => {
    s.specialRules = { ...s.specialRules!, chaosRounds: true };
  };
  /** Two players, given hands and guesses, playing under a chosen twist. */
  function rig(twist: ChaosTwist, h1: Card[], h2: Card[], bids: [number, number] = [0, 0]): GameState {
    const s = start(2);
    s.chaosTwist = twist;
    s.phase = 'PLAYING_TRICK';
    s.trumpColor = null;
    [h1, h2].forEach((hand, i) => Object.assign(s.players[i]!, { hand, bid: bids[i] }));
    return s;
  }
  const trick = (s: GameState, c1: string, c2: string): GameState => {
    const cards: Record<string, string> = { p1: c1, p2: c2 };
    for (let i = 0; i < 2; i++) {
      const id = s.players[s.turnIndex]!.id;
      s = unwrap(playCard(s, id, cards[id]!, s.stateVersion, createSeededRng(1), 0));
    }
    return s;
  };

  it('is off by default and never repeats a twist or draws one that does not fit the round', () => {
    expect(start(3).chaosTwist).toBeNull();
    const seen = new Set<string>();
    for (let seed = 1; seed <= 25; seed++) {
      const rng = createSeededRng(seed);
      let s = start(3, chaos, rng);
      for (let round = 1; round <= 6; round++) {
        const twist = s.chaosTwist!;
        seen.add(twist);
        if (round === 1) expect(['trump_storm', 'jackpot']).not.toContain(twist);
        if (round === 2) expect(twist).not.toBe('jackpot');
        expect(s.trumpColor === null).toBe(twist === 'no_trump');
        s.phase = 'ROUND_SCORING';
        s = unwrap(startNextRound(s, rng, 0));
        expect(s.chaosTwist).not.toBe(twist);
      }
    }
    expect([...seen].sort()).toEqual(['double_points', 'jackpot', 'no_trump', 'trump_storm', 'upside_down']);
    const br = start(3, (x) => {
      x.specialRules = { ...x.specialRules!, chaosRounds: true, battleRoyale: true };
    });
    expect(br.chaosTwist).not.toBe('double_points');
  });

  it('Upside Down: the lowest led or trump number wins, dragons still win, and a 1 earns no Highlander', () => {
    let s = trick(rig('upside_down', [num('a', 'red', 9)], [num('b', 'red', 1)]), 'a', 'b');
    expect(s.lastTrickResult).toMatchObject({ winnerId: 'p2', tricksAwarded: 1 });
    expect(s.players[1]!.completedChallenges ?? []).not.toContain('highlander');
    s = trick(rig('upside_down', [num('a', 'red', 1)], [{ id: 'd', kind: 'dragon' }]), 'a', 'd');
    expect(s.lastTrickResult!.winnerId).toBe('p2');
    const pile = [num('a', 'blue', 2), num('b', 'red', 12), num('c', 'red', 7)].map((card, i) => ({ playerId: `p${i}`, card, destroyed: false }));
    expect(resolveTrick(pile, 'red', null, true).winnerId).toBe('p2');
    expect(resolveTrick(pile, 'red', null).winnerId).toBe('p1');
  });

  it('Double Trouble doubles points and penalties', () => {
    let s = trick(rig('double_points', [num('a', 'red', 9)], [num('b', 'red', 1)], [1, 1]), 'a', 'b');
    s = unwrap(completeTrickHold(s, 0));
    expect(s.players.map((p) => p.roundScores.at(-1)!.delta)).toEqual([60, -20]);
  });

  it('Jackpot gives one extra trick for the last trick only', () => {
    let s = trick(rig('jackpot', [num('a', 'red', 9), num('c', 'red', 8)], [num('b', 'red', 1), num('d', 'red', 2)]), 'a', 'b');
    expect(s.lastTrickResult!.tricksAwarded).toBe(1);
    s = trick(unwrap(completeTrickHold(s, 0)), 'c', 'd');
    expect(s.lastTrickResult!.tricksAwarded).toBe(2);
    expect(s.players[0]!.tricksWon).toBe(3);
  });

  it('Trump Storm changes trump after each trick and never reveals what is next', () => {
    const s0 = rig('trump_storm', [num('a', 'red', 9), num('c', 'red', 8)], [num('b', 'red', 1), num('d', 'red', 2)]);
    s0.trumpColor = 'red';
    s0.trumpQueue = ['blue', 'green'];
    expect(JSON.stringify(projectForSeat(s0, 'p1'))).not.toContain('trumpQueue');
    const s = unwrap(completeTrickHold(trick(s0, 'a', 'b'), 0));
    expect(s.trumpColor).toBe('blue');
    expect(s.eventLog.at(-1)).toMatchObject({ fx: 'trump_storm' });
  });

  it('bots finish whole chaos matches with every special card', () => {
    for (let seed = 1; seed <= 2; seed++) {
      const rng = createSeededRng(seed);
      let s = start(4, (x) => {
        chaos(x);
        for (const id of SPECIAL_CARD_IDS) x.deck.specials[id] = { enabled: true, count: 1 };
      }, rng);
      for (let i = 0; s.phase !== 'GAME_OVER' && i < 3000; i++) {
        s = botStep(s, rng, i);
        assertStateInvariants(s);
      }
      expect(s.phase).toBe('GAME_OVER');
    }
  }, 20_000);
});
