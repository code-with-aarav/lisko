import type {
  Card,
  PlayedCard,
  Suit,
  SwapMode,
  TrickResult,
} from '@lisko/shared';

export function isHedgehog(card: Card): boolean {
  return card.kind === 'special' && card.specialId === 'hedgehog';
}

export function isSafeFromHedgehog(card: Card): boolean {
  return card.kind === 'number' && (card.value ?? 99) <= 5;
}

export function isSquirrel(card: Card): boolean {
  return card.kind === 'special' && card.specialId === 'squirrel';
}

export function isSalamander(card: Card): boolean {
  return card.kind === 'special' && card.specialId === 'salamander';
}

/** First non-destroyed, non-hidden numbered Lizard sets the led suit. */
export function getLedSuit(pile: readonly PlayedCard[], includeHidden = false): Suit | null {
  const first = pile.find(
    (entry) =>
      !entry.destroyed &&
      (includeHidden || !entry.hiddenByAnaconda) &&
      entry.card.kind === 'number' &&
      entry.card.color !== undefined
  );
  return first?.card.color ?? null;
}

/** Apply Hedgehog destruction sequentially across the pile (catches cards revealed from Anaconda). */
export function applyHedgehogPass(pile: PlayedCard[]): PlayedCard[] {
  let hedgehogActive = false;
  return pile.map((entry) => {
    let destroyed = entry.destroyed;
    let destroyedBy = entry.destroyedBy;
    if (hedgehogActive && !isSafeFromHedgehog(entry.card) && !destroyed) {
      destroyed = true;
      destroyedBy = 'hedgehog';
    }
    // Owner-locked: 2nd Hedgehog after an active Hedgehog is destroyed (only numbered Lizards <= 5 are safe).
    if (!destroyed && isHedgehog(entry.card)) {
      hedgehogActive = true;
    }
    return destroyed === entry.destroyed && destroyedBy === entry.destroyedBy
      ? entry
      : { ...entry, destroyed, ...(destroyedBy ? { destroyedBy } : {}) };
  });
}

type EffectiveTier =
  | 'komodo'
  | 'dragon'
  | 't_rex'
  | 'trump'
  | 'lead'
  | 'snake'
  | 'off_suit';

function getTier(
  card: Card,
  trumpColor: Suit | null,
  ledSuit: Suit | null,
  swapMode: SwapMode
): EffectiveTier {
  if (card.kind === 'special' && card.specialId === 'komodo_dragon') {
    // Locked current rule: Lizard Wizard does NOT transform Komodo Dragon.
    return 'komodo';
  }
  if (card.kind === 'dragon') {
    return swapMode === 'dragons_to_snakes' ? 'snake' : 'dragon';
  }
  if (card.kind === 'snake') {
    return swapMode === 'snakes_to_dragons' ? 'dragon' : 'snake';
  }
  if (card.kind === 'special' && card.specialId === 't_rex') {
    return 't_rex';
  }
  if (card.kind === 'number') {
    if (trumpColor && card.color === trumpColor) return 'trump';
    if (ledSuit && card.color === ledSuit) return 'lead';
    return 'off_suit';
  }
  // Handbook: non-winning special cards share Snake tier.
  return 'snake';
}

/**
 * Deterministic trick resolver enforcing owner-locked rules:
 * - Stage 0: Active (non-destroyed) Salamander voids entire pile.
 * - Stage 1: Ignore destroyed cards.
 * - Stage 2: Apply Lizard Wizard swap (never affects Komodo Dragon).
 * - Stage 3: Komodo > First Dragon > First T-Rex > Highest Trump > Highest Lead > First Snake-tier.
 * - Stage 4: Komodo counts itself + other non-numbered/special-origin + all destroyed cards (no double-count).
 */
export function resolveTrick(
  rawPile: readonly PlayedCard[],
  trumpColor: Suit | null,
  swapMode: SwapMode,
  lowWins = false
): TrickResult {
  if (rawPile.length === 0) {
    return { winnerId: null, winningCardId: null, tricksAwarded: 0, voided: false };
  }

  // Stage 0: Active Salamander override (skipped if destroyed).
  const activeSalamander = rawPile.find((e) => !e.destroyed && isSalamander(e.card));
  if (activeSalamander) {
    return { winnerId: null, winningCardId: null, tricksAwarded: 0, voided: true };
  }

  // Stage 1: Filter destroyed cards.
  const active = rawPile.filter((e) => !e.destroyed);
  if (active.length === 0) {
    return { winnerId: null, winningCardId: null, tricksAwarded: 0, voided: true };
  }

  const ledSuit = getLedSuit(rawPile, true);
  const classified = active.map((entry) => ({
    entry,
    tier: getTier(entry.card, trumpColor, ledSuit, swapMode),
  }));

  // Komodo Dragon (Apex)
  const komodo = classified.find((c) => c.tier === 'komodo');
  if (komodo) {
    // Anaconda tail is never pushed into rawPile, so it cannot be counted here.
    const komodoCount = rawPile.filter(
      (e) => e.card.kind !== 'number' || e.countsAsSpecialForKomodo || e.destroyed
    ).length;
    return {
      winnerId: komodo.entry.playerId,
      winningCardId: komodo.entry.card.id,
      tricksAwarded: komodoCount,
      voided: false,
      komodoCount,
    };
  }

  // First Dragon
  const dragon = classified.find((c) => c.tier === 'dragon');
  if (dragon) {
    return { winnerId: dragon.entry.playerId, winningCardId: dragon.entry.card.id, tricksAwarded: 1, voided: false };
  }

  // First T-Rex
  const tRex = classified.find((c) => c.tier === 't_rex');
  if (tRex) {
    return { winnerId: tRex.entry.playerId, winningCardId: tRex.entry.card.id, tricksAwarded: 1, voided: false };
  }

  // Upside Down (DEC-020) flips which number is best; ties still go to the first card.
  const beats = (b: Card, a: Card) => (lowWins ? (b.value ?? 0) < (a.value ?? 0) : (b.value ?? 0) > (a.value ?? 0));

  // Highest Trump numbered Lizard
  const trumps = classified.filter((c) => c.tier === 'trump');
  if (trumps.length > 0) {
    const best = trumps.reduce((a, b) =>
      beats(b.entry.card, a.entry.card) ? b : a
    );
    return { winnerId: best.entry.playerId, winningCardId: best.entry.card.id, tricksAwarded: 1, voided: false };
  }

  // Highest Led-Suit numbered Lizard
  const leads = classified.filter((c) => c.tier === 'lead');
  if (leads.length > 0) {
    const best = leads.reduce((a, b) =>
      beats(b.entry.card, a.entry.card) ? b : a
    );
    return { winnerId: best.entry.playerId, winningCardId: best.entry.card.id, tricksAwarded: 1, voided: false };
  }

  // First active Snake-tier card
  const snake = classified.find((c) => c.tier === 'snake');
  if (snake) {
    return { winnerId: snake.entry.playerId, winningCardId: snake.entry.card.id, tricksAwarded: 1, voided: false };
  }

  return {
    winnerId: active[0]!.playerId,
    winningCardId: active[0]!.card.id,
    tricksAwarded: 1,
    voided: false,
  };
}
