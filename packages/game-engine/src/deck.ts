import {
  FIXED_DRAGON_COUNT,
  FIXED_SNAKE_COUNT,
  SPECIAL_CARD_IDS,
  SPECIAL_CARD_META,
  SUITS,
  type Card,
  type DeckSettings,
  type Suit,
} from '@lisko/shared';
import type { Rng } from './rng.js';

export function buildDeck(deckSettings: DeckSettings): Card[] {
  const deck: Card[] = [];

  // Fixed 52 numbered cards (4 suits x 1..13)
  for (const color of SUITS) {
    for (let value = 1; value <= 13; value++) {
      deck.push({ id: `${color}-${value}`, kind: 'number', color, value });
    }
  }

  // Fixed power cards: always 4 Dragons and 4 Snakes (card_inventory_updated_ranges.xlsx)
  for (let i = 1; i <= FIXED_DRAGON_COUNT; i++) {
    deck.push({ id: `dragon-${i}`, kind: 'dragon' });
  }
  for (let i = 1; i <= FIXED_SNAKE_COUNT; i++) {
    deck.push({ id: `snake-${i}`, kind: 'snake' });
  }

  // 18 optional special cards (strictly clamped 0..defaultCount)
  for (const specialId of SPECIAL_CARD_IDS) {
    const cfg = deckSettings.specials[specialId];
    if (!cfg.enabled) continue;
    const max = SPECIAL_CARD_META[specialId].defaultCount;
    const count = Math.min(max, Math.max(0, Math.floor(cfg.count)));
    for (let i = 1; i <= count; i++) {
      deck.push({ id: `sp-${specialId}-${i}`, kind: 'special', specialId });
    }
  }

  return deck;
}

/** DEC-003: Random trump color each round; consumes zero deck cards. */
export function pickRandomTrump(rng: Rng): Suit {
  return SUITS[rng.nextInt(SUITS.length)]!;
}
