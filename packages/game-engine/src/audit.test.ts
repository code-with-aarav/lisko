import { describe, expect, it } from 'vitest';
import type { Card, GameState, PlayedCard } from '@lisko/shared';
import {
  addPlayerToLobby,
  completeTrickHold,
  computeStandings,
  createDefaultRoomSettings,
  createLobbyState,
  createSeededRng,
  playCard,
  projectForSeat,
  resolvePrompt,
  submitBid,
  type EngineResult,
} from './index.js';

const unwrap = (r: EngineResult): GameState => {
  if (!r.ok) throw new Error(r.message);
  return r.state;
};

function table(count: number, rules: Partial<NonNullable<GameState['settings']['specialRules']>> = {}): GameState {
  const settings = createDefaultRoomSettings();
  settings.specialRules = { ...settings.specialRules!, ...rules };
  let s = createLobbyState('ABCDEF', { id: 'p1', name: 'P1' }, settings);
  for (let i = 2; i <= count; i++) s = unwrap(addPlayerToLobby(s, { id: `p${i}`, name: `P${i}` }, 0));
  s.roundNumber = 2;
  s.trumpColor = 'green';
  s.phase = 'PLAYING_TRICK';
  return s;
}

const special = (specialId: Card['specialId'], id = `sp-${specialId}-1`): Card => ({ id, kind: 'special', specialId });
const num = (color: Card['color'], value: number): Card => ({ id: `${color}-${value}`, kind: 'number', color, value });
const played = (playerId: string, card: Card): PlayedCard => ({
  playerId,
  card,
  destroyed: false,
  hiddenByAnaconda: false,
  countsAsSpecialForKomodo: card.kind !== 'number',
});

describe('Audit regressions', () => {
  it('ENG-011: Raccoon swaps slots, so the victim keeps a Raccoon and the thief holds only the stolen card', () => {
    let s = table(2);
    s.pile = [played('p1', { id: 'snake-1', kind: 'snake' })];
    s.turnIndex = 1;
    s.players[1]!.hand = [special('raccoon')];
    s = unwrap(playCard(s, 'p2', 'sp-raccoon-1', s.stateVersion, createSeededRng(1), 1));
    s = unwrap(resolvePrompt(s, 'p2', s.pendingPrompt!.promptId, 'snake-1', createSeededRng(1), 2));

    expect(s.pile.map((e) => [e.playerId, e.card.specialId ?? e.card.kind])).toEqual([
      ['p1', 'raccoon'],
      ['p2', 'snake'],
    ]);
    expect(new Set(s.pile.map((e) => e.card.id)).size).toBe(2);
    // All Snake-tier: the first card on the pile wins, and that seat still belongs to the victim.
    expect(s.lastTrickResult?.winnerId).toBe('p1');
  });

  it('ENG-012: Secret risking does not leak through riskUsed until scoring', () => {
    let s = table(2, { riskIt: true, secretRisking: true });
    s.phase = 'CALLING';
    s.players[0]!.hand = [num('red', 1)];
    s = unwrap(submitBid(s, 'p1', 0, s.stateVersion, 1, true));
    expect(projectForSeat(s, 'p1').players[0]!.riskUsed).toBe(true);
    expect(projectForSeat(s, 'p2').players[0]!.riskUsed).toBe(false);
    s.phase = 'ROUND_SCORING';
    expect(projectForSeat(s, 'p2').players[0]!.riskUsed).toBe(true);
  });

  it('ENG-013: Twister keeps the round-starter marker on the same player after reordering', () => {
    let s = table(3, { twister: true });
    s.phase = 'TRICK_RESOLUTION';
    s.pile = [played('p1', num('red', 2)), played('p2', num('red', 3)), played('p3', num('red', 9))];
    s.lastTrickResult = { winnerId: 'p3', winningCardId: 'red-9', tricksAwarded: 1, voided: false };
    for (const p of s.players) p.hand = [num('blue', p.seatIndex + 1)];
    s = unwrap(completeTrickHold(s, 1));
    expect(s.players[0]!.id).toBe('p3');
    expect(projectForSeat(s, 'p1').roundStarterPlayerId).toBe('p1');
  });

  it('ENG-014: Battle Royale ranks the last player standing first', () => {
    const s = table(2, { battleRoyale: true });
    Object.assign(s.players[0]!, { score: 200, eliminated: true });
    Object.assign(s.players[1]!, { score: 50, eliminated: false });
    expect(computeStandings(s.players).map((r) => [r.playerId, r.rank])).toEqual([['p2', 1], ['p1', 2]]);
  });

  it('ENG-015: a pile with every card destroyed is not blamed on Salamander', () => {
    let s = table(2);
    s.pile = [{ ...played('p1', num('red', 9)), destroyed: true, destroyedBy: 'crocodile' }];
    s.turnIndex = 1;
    s.players[1]!.hand = [num('red', 8)];
    s.snaredCardIds = { 'red-8': 'p1' };
    s = unwrap(playCard(s, 'p2', 'red-8', s.stateVersion, createSeededRng(1), 1));
    expect(s.lastTrickResult?.voided).toBe(true);
    expect(s.eventLog.find((l) => l.type === 'VOIDED')?.message).not.toContain('Salamander');
  });
});
