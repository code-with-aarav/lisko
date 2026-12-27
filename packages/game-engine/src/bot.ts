import { SUITS, type Card, type PlayedCard, type PromptCardOption, type SanitizedGameState } from '@lisko/shared';
import { isSafeFromHedgehog, resolveTrick } from './resolver.js';

export type BotAction =
  | { kind: 'bid'; bid: number }
  | { kind: 'play'; cardId: string }
  | { kind: 'prompt'; promptId: string; optionId: string };

/** Rough chance (0..1) that a card wins a trick. */
function strength(card: Card, view: SanitizedGameState): number {
  if (card.kind === 'dragon') return view.swapMode === 'dragons_to_snakes' ? 0 : 0.9;
  if (card.kind === 'snake') return view.swapMode === 'snakes_to_dragons' ? 0.9 : 0;
  if (card.kind === 'special') return card.specialId === 'komodo_dragon' ? 1 : card.specialId === 't_rex' ? 0.8 : 0.02;
  const value = view.chaosTwist === 'upside_down' ? 14 - (card.value ?? 0) : (card.value ?? 0);
  if (card.color === view.trumpColor) return 0.3 + value * 0.04;
  return value * 0.025;
}

function winsNow(card: Card, view: SanitizedGameState): boolean {
  const pile: PlayedCard[] = view.pile.flatMap((e) =>
    e.card
      ? [{ playerId: e.playerId, card: e.card, destroyed: e.destroyed, hiddenByAnaconda: false, countsAsSpecialForKomodo: e.card.kind !== 'number' }]
      : []
  );
  pile.push({
    playerId: view.myId,
    card,
    destroyed: view.hedgehogActive && !isSafeFromHedgehog(card),
    hiddenByAnaconda: false,
    countsAsSpecialForKomodo: card.kind !== 'number',
  });
  return resolveTrick(pile, view.trumpColor, view.swapMode, view.chaosTwist === 'upside_down').winningCardId === card.id;
}

/**
 * Plays for a seat whose player is away. It takes the seat's own redacted view, never the full
 * GameState, so a bot cannot know more than the player it replaces. Returns null when that seat
 * has nothing to do.
 */
export function chooseBotAction(view: SanitizedGameState): BotAction | null {
  const me = view.players.find((p) => p.id === view.myId);
  if (!me) return null;
  const byStrength = [...view.myHand].sort((a, b) => strength(a, view) - strength(b, view));
  const needed = (me.bid ?? 0) - me.tricksWon;

  if (view.phase === 'AWAITING_PROMPT') {
    const prompt = view.pendingPrompt;
    const options = prompt?.options;
    if (!prompt || prompt.playerId !== view.myId || !options?.length) return null;
    return { kind: 'prompt', promptId: prompt.promptId, optionId: choosePromptOption(prompt.type, options, view, needed) };
  }
  if (view.turnPlayerId !== view.myId) return null;

  if (view.phase === 'CALLING') {
    const max = view.myHand.length;
    const guess = Math.min(max, Math.round(view.myHand.reduce((sum, c) => sum + strength(c, view), 0)));
    if (guess !== view.forbiddenBid) return { kind: 'bid', bid: guess };
    return { kind: 'bid', bid: guess > 0 ? guess - 1 : 1 };
  }

  if (view.phase === 'PLAYING_TRICK') {
    const legal = byStrength.filter((c) => view.legalCardIds.includes(c.id));
    if (legal.length === 0) return null;
    const winners = legal.filter((c) => winsNow(c, view));
    const losers = legal.filter((c) => !winners.includes(c));
    const alive = view.players.filter((p) => !p.eliminated).length;
    const lastToPlay = view.pile.length === alive - 1;
    let pick: Card | undefined;
    if (needed > 0) pick = (lastToPlay ? winners[0] : winners.at(-1)) ?? losers[0];
    else pick = losers.at(-1) ?? winners[0];
    return { kind: 'play', cardId: (pick ?? legal[0]!).id };
  }
  return null;
}

function choosePromptOption(
  type: NonNullable<SanitizedGameState['pendingPrompt']>['type'],
  options: PromptCardOption[],
  view: SanitizedGameState,
  needed: number
): string {
  const first = options[0]!.id;
  if (type === 'iguana') {
    const expected = view.myHand.reduce((sum, c) => sum + strength(c, view), 0);
    return needed > expected && options.some((o) => o.id === '-1') ? '-1' : first;
  }
  if (type === 'chameleon') {
    const count = (suit: string) => view.myHand.filter((c) => c.color === suit).length;
    const ranked = [...SUITS].sort((a, b) => count(b) - count(a));
    return needed > 0 ? ranked[0]! : ranked.at(-1)!;
  }
  if (type === 'lizard_wizard') return first;
  const ranked = options.filter((o) => o.card).sort((a, b) => strength(a.card!, view) - strength(b.card!, view));
  // Crocodile ambushes the opponent's best card; the others choose a card to play.
  const pick = type === 'crocodile' || needed > 0 ? ranked.at(-1) : ranked[0];
  return pick?.id ?? first;
}
