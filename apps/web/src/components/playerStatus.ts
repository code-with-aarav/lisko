import type { SanitizedPlayer } from '@lisko/shared';

export type TargetState = { kind: 'on' } | { kind: 'over'; by: number } | { kind: 'need'; count: number };

/** Where a player stands against their guess; null while there is no visible guess. */
export function targetState(p: Pick<SanitizedPlayer, 'bid' | 'bidHidden' | 'tricksWon'>): TargetState | null {
  if (p.bid === null || p.bidHidden) return null;
  const gap = p.bid - p.tricksWon;
  return gap === 0 ? { kind: 'on' } : gap < 0 ? { kind: 'over', by: -gap } : { kind: 'need', count: gap };
}

/** Exact guesses in a row, counting back from the latest finished round. */
export function exactStreak(rounds: SanitizedPlayer['roundScores']): number {
  let n = 0;
  while (n < rounds.length && rounds[rounds.length - 1 - n]!.bid === rounds[rounds.length - 1 - n]!.tricksWon) n++;
  return n;
}
