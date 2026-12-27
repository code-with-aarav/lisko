import { normalizeSpecialRules, type GameState, type PlayerState, type StandingEntry } from '@lisko/shared';
import { getLedSuit, isSquirrel } from './resolver.js';

/** Classic last-bidder Hook Rule; exempt in Round 1 and disabled in Beginner or Secret Guessing mode. */
export function getForbiddenBid(state: GameState, playerId: string): number | null {
  if (state.phase !== 'CALLING') return null;
  const rules = normalizeSpecialRules(state.settings.specialRules, state.settings.mode);
  if (!rules.guessRestriction || rules.secretGuessing) return null;
  if (state.roundNumber <= 1) return null;

  const active = state.players[state.turnIndex];
  if (!active || active.id !== playerId || active.eliminated) return null;

  const alive = state.players.filter((p) => !p.eliminated);
  const submitted = alive.filter((p) => p.bid !== null);
  if (submitted.length !== alive.length - 1) return null;

  const sum = submitted.reduce((acc, p) => acc + (p.bid ?? 0), 0);
  const targetTotal = active.hand.length;
  const forbidden = targetTotal - sum;
  return forbidden >= 0 && forbidden <= targetTotal ? forbidden : null;
}

/** Rooms saved before the per-game limit existed only have the boolean `riskUsed`. */
export function getRisksUsed(player: Pick<PlayerState, 'risksUsed' | 'riskUsed'>): number {
  return player.risksUsed ?? (player.riskUsed ? 1 : 0);
}

export function isSquirrelActiveOnPile(state: GameState): boolean {
  return state.pile.some(
    (entry) => !entry.destroyed && !entry.hiddenByAnaconda && isSquirrel(entry.card)
  );
}

/**
 * Computes legal card IDs for the active player.
 * Owner-locked Squirrel rule: Dragons, Snakes, and all 18 special cards (any kind !== 'number') satisfy Squirrel.
 */
export function getLegalCardIds(state: GameState, playerId: string): string[] {
  if (state.phase !== 'PLAYING_TRICK') return [];
  const active = state.players[state.turnIndex];
  if (!active || active.id !== playerId || active.eliminated) return [];

  const hand = active.hand;

  // Squirrel constraint: must play any non-numbered card (Dragon, Snake, or Special) if holding one.
  if (isSquirrelActiveOnPile(state)) {
    const nonNumbered = hand.filter((c) => c.kind !== 'number');
    if (nonNumbered.length > 0) return nonNumbered.map((c) => c.id);
  }

  const ledSuit = getLedSuit(state.pile);
  if (!ledSuit) return hand.map((c) => c.id);

  const hasLedSuit = hand.some((c) => c.kind === 'number' && c.color === ledSuit);
  if (!hasLedSuit) return hand.map((c) => c.id);

  return hand
    .filter((c) => c.kind !== 'number' || c.color === ledSuit)
    .map((c) => c.id);
}

/** Base round delta only — Risk it! multiplies exact by 2x and miss by 4x (never multiplies Challenge bonuses). */
export function computeRoundDelta(bid: number, tricksWon: number, riskIt = false): number {
  const diff = Math.abs(bid - tricksWon);
  if (diff === 0) {
    return (20 + 10 * tricksWon) * (riskIt ? 2 : 1);
  }
  return -10 * diff * (riskIt ? 4 : 1);
}

/**
 * Shared rank on equal final score (DEC-004); display order sorts by exactBids desc, then name.
 * Battle Royale: the last player standing always ranks above eliminated players.
 */
export function computeStandings(players: readonly PlayerState[]): StandingEntry[] {
  const rows = players.map((p) => ({
    playerId: p.id,
    name: p.name,
    score: p.score,
    exactBids: p.roundScores.filter((r) => r.bid === r.tricksWon).length,
    rank: 1,
  }));
  const out = new Set(players.filter((p) => p.eliminated).map((p) => p.id));
  const isOut = (row: StandingEntry) => Number(out.has(row.playerId));
  rows.sort((a, b) => isOut(a) - isOut(b) || b.score - a.score || b.exactBids - a.exactBids || a.name.localeCompare(b.name));
  for (let i = 1; i < rows.length; i++) {
    const tied = rows[i]!.score === rows[i - 1]!.score && isOut(rows[i]!) === isOut(rows[i - 1]!);
    rows[i]!.rank = tied ? rows[i - 1]!.rank : i + 1;
  }
  return rows;
}
