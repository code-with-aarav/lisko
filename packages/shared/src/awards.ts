import type { SanitizedPlayer } from './types.js';

export interface Superlative {
  id: 'sharpest_eye' | 'agent_of_chaos' | 'risk_taker' | 'unluckiest';
  title: string;
  names: string[];
  detail: string;
}

type AwardPlayer = Pick<SanitizedPlayer, 'name' | 'roundScores' | 'specialsPlayed'>;

/** Fun end-of-game awards. They never affect score or rank; ties share the award. */
export function computeSuperlatives(players: readonly AwardPlayer[]): Superlative[] {
  const defs: Array<Pick<Superlative, 'id' | 'title'> & { count: (p: AwardPlayer) => number; detail: (n: number) => string }> = [
    {
      id: 'sharpest_eye',
      title: 'Sharpest Eye',
      count: (p) => p.roundScores.filter((r) => r.bid === r.tricksWon).length,
      detail: (n) => `${n} exact guess${n === 1 ? '' : 'es'}`,
    },
    {
      id: 'agent_of_chaos',
      title: 'Agent of Chaos',
      count: (p) => p.specialsPlayed ?? 0,
      detail: (n) => `${n} special card${n === 1 ? '' : 's'} played`,
    },
    {
      id: 'risk_taker',
      title: 'Risk Taker',
      count: (p) => p.roundScores.filter((r) => r.risked && r.bid === r.tricksWon).length,
      detail: (n) => `landed Risk it! ${n}×`,
    },
    {
      id: 'unluckiest',
      title: 'Unluckiest',
      count: (p) => p.roundScores.filter((r) => Math.abs(r.bid - r.tricksWon) === 1).length,
      detail: (n) => `missed by one ${n}×`,
    },
  ];
  return defs.flatMap(({ id, title, count, detail }) => {
    const best = Math.max(0, ...players.map(count));
    if (best === 0) return [];
    return [{ id, title, names: players.filter((p) => count(p) === best).map((p) => p.name), detail: detail(best) }];
  });
}
