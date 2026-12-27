import type { ChaosTwist } from './types.js';

export const SUITS = ['red', 'blue', 'green', 'yellow'] as const;
export type Suit = (typeof SUITS)[number];

export const SPECIAL_CARD_IDS = [
  'salamander',
  'armadillo',
  'komodo_dragon',
  'anaconda',
  'hedgehog',
  'crocodile',
  'iguana',
  'chameleon',
  'egg',
  'golden_egg',
  'lizard_wizard',
  'squirrel',
  'raccoon',
  't_rex',
  'copycat',
  'golden_retriever',
  'unicorn',
  'blizzard',
] as const;
export type SpecialCardId = (typeof SPECIAL_CARD_IDS)[number];

export type CardCategory = 'Animal' | 'Character' | 'Other';

export interface SpecialCardMeta {
  id: SpecialCardId;
  name: string;
  category: CardCategory;
  defaultCount: number;
  summary: string;
  shortTag: string;
}

/** Source of truth: card_inventory.xlsx (42 total default copies across 18 types) + Handbook text */
export const SPECIAL_CARD_META: Record<SpecialCardId, SpecialCardMeta> = {
  salamander: {
    id: 'salamander',
    name: 'Salamander',
    category: 'Animal',
    defaultCount: 1,
    shortTag: 'Void Pile',
    summary: 'Neither player wins the pile (Dragon, T-Rex and Komodo Dragon are ignored).',
  },
  armadillo: {
    id: 'armadillo',
    name: 'Armadillo',
    category: 'Animal',
    defaultCount: 1,
    shortTag: 'All Draw 2',
    summary: 'Every player draws 2 cards (if there are enough cards in the deck).',
  },
  komodo_dragon: {
    id: 'komodo_dragon',
    name: 'Komodo Dragon',
    category: 'Animal',
    defaultCount: 1,
    shortTag: 'Apex + Bonus',
    summary: 'Wins against everything, even Dragons. Counts itself, other non-numbered/special-origin cards, and destroyed cards.',
  },
  anaconda: {
    id: 'anaconda',
    name: 'Anaconda',
    category: 'Animal',
    defaultCount: 1,
    shortTag: 'Hide Pile',
    summary: 'Cards played onto the pile after this card are hidden, and revealed at the end of the pile.',
  },
  hedgehog: {
    id: 'hedgehog',
    name: 'Hedgehog',
    category: 'Animal',
    defaultCount: 2,
    shortTag: 'Destroy >5',
    summary: 'Cards played onto the pile after this card are destroyed, except numbered Lizards of value 5 or less.',
  },
  crocodile: {
    id: 'crocodile',
    name: 'Crocodile',
    category: 'Animal',
    defaultCount: 2,
    shortTag: 'Ambush',
    summary: "Secretly choose 1 of 3 cards from other players' hands. When played, it gets ambushed and becomes worthless.",
  },
  iguana: {
    id: 'iguana',
    name: 'Iguana',
    category: 'Animal',
    defaultCount: 2,
    shortTag: 'Guess ±1',
    summary: 'Increases or decreases your current guess by 1.',
  },
  chameleon: {
    id: 'chameleon',
    name: 'Chameleon',
    category: 'Animal',
    defaultCount: 2,
    shortTag: 'Set Trump',
    summary: 'Changes the trump color for this round.',
  },
  egg: {
    id: 'egg',
    name: 'Egg',
    category: 'Other',
    defaultCount: 8,
    shortTag: 'Random Card',
    summary: 'Plays a random card from the deck for you.',
  },
  golden_egg: {
    id: 'golden_egg',
    name: 'Golden Egg',
    category: 'Other',
    defaultCount: 4,
    shortTag: 'Random Spec',
    summary: 'Plays a random special card from the deck for you.',
  },
  lizard_wizard: {
    id: 'lizard_wizard',
    name: 'Lizard Wizard',
    category: 'Character',
    defaultCount: 4,
    shortTag: 'Flip D↔S',
    summary: 'Turns Dragons into Snakes OR vice-versa for this round. Does not transform Komodo Dragons.',
  },
  squirrel: {
    id: 'squirrel',
    name: 'Squirrel',
    category: 'Animal',
    defaultCount: 1,
    shortTag: 'Force Spec',
    summary: 'Forces following players to play special cards, if they can.',
  },
  raccoon: {
    id: 'raccoon',
    name: 'Raccoon',
    category: 'Animal',
    defaultCount: 4,
    shortTag: 'Steal Pile',
    summary: "Steals and plays another player's card from the pile and replaces theirs with a Raccoon.",
  },
  t_rex: {
    id: 't_rex',
    name: 'T-Rex',
    category: 'Animal',
    defaultCount: 2,
    shortTag: 'Redraw Hand',
    summary: 'Wins against everything except Dragons. Shuffle your hand into the deck and re-draw that many cards.',
  },
  copycat: {
    id: 'copycat',
    name: 'Copycat',
    category: 'Character',
    defaultCount: 1,
    shortTag: 'Copy Hand',
    summary: 'Choose 1 of 3 cards in your hand. Play a copy of it.',
  },
  golden_retriever: {
    id: 'golden_retriever',
    name: 'Golden Retriever',
    category: 'Animal',
    defaultCount: 2,
    shortTag: 'Copy Past',
    summary: 'Rescue 1 of 3 cards that have been played in previous piles. Play a copy of it.',
  },
  unicorn: {
    id: 'unicorn',
    name: 'Unicorn',
    category: 'Animal',
    defaultCount: 3,
    shortTag: 'Wish Spec',
    summary: "Wish for 3 special cards and play one of them. Those 3 don't even need to be enabled.",
  },
  blizzard: {
    id: 'blizzard',
    name: 'Blizzard',
    category: 'Other',
    defaultCount: 1,
    shortTag: 'Shuffle All',
    summary: 'Shuffles all player hands into a pile. Every player then re-draws from that pile.',
  },
};

export interface CardToggleConfig {
  enabled: boolean;
  count: number;
}

export interface DeckSettings {
  /** 4 colors x 1..13 = 52 numbered cards are always locked ON. */
  dragon: CardToggleConfig;
  snake: CardToggleConfig;
  specials: Record<SpecialCardId, CardToggleConfig>;
}

export const NUMBERED_DECK_COUNT = 52;
export const FIXED_DRAGON_COUNT = 4;
export const FIXED_SNAKE_COUNT = 4;
export const BASE_DECK_COUNT = NUMBERED_DECK_COUNT + FIXED_DRAGON_COUNT + FIXED_SNAKE_COUNT;
export const MAX_ROUNDS = 10;

export function createDefaultDeckSettings(): DeckSettings {
  const specials = {} as Record<SpecialCardId, CardToggleConfig>;
  for (const id of SPECIAL_CARD_IDS) {
    specials[id] = { enabled: false, count: SPECIAL_CARD_META[id].defaultCount };
  }
  return {
    dragon: { enabled: true, count: FIXED_DRAGON_COUNT },
    snake: { enabled: true, count: FIXED_SNAKE_COUNT },
    specials,
  };
}

/** Source of truth: card_inventory_updated_ranges.xlsx — base 60 fixed (52 + 4D + 4S), specials 0..defaultCount (max 102). */
export function getTotalDeckSize(deck: DeckSettings): number {
  let total = BASE_DECK_COUNT;
  for (const id of SPECIAL_CARD_IDS) {
    const cfg = deck.specials[id];
    const max = SPECIAL_CARD_META[id].defaultCount;
    if (cfg.enabled) total += Math.min(max, Math.max(0, Math.floor(cfg.count)));
  }
  return total;
}

export function getMinRequiredDeckSize(playerCount: number, untilTheBitterEnd = false): number {
  const count = Math.max(2, playerCount);
  return untilTheBitterEnd ? count : count * MAX_ROUNDS;
}

export const CHALLENGE_IDS = [
  'highlander',
  'saboteur',
  'kidnapper',
  'balls_of_steel',
  'relentless',
] as const;
export type ChallengeId = (typeof CHALLENGE_IDS)[number];

export const CHALLENGE_META: Record<ChallengeId, { name: string; points: number; desc: string }> = {
  highlander: {
    name: 'Highlander',
    points: 20,
    desc: 'Win a trick with a 1 (can be trump)',
  },
  saboteur: {
    name: 'Saboteur',
    points: 30,
    desc: 'Be the only winner in a single round (3+ players only)',
  },
  kidnapper: {
    name: 'Kidnapper',
    points: 20,
    desc: 'Using a Raccoon, steal a card that hatched from an Egg or Golden Egg and win the trick',
  },
  balls_of_steel: {
    name: 'Balls of Steel',
    points: 50,
    desc: 'Guess 5 or more tricks and be correct in a single round',
  },
  relentless: {
    name: 'Relentless',
    points: 50,
    desc: 'Guess correctly 5 times in a row',
  },
};

export const CHAOS_TWISTS: Record<ChaosTwist, { name: string; icon: string; desc: string }> = {
  double_points: { name: 'Double Trouble', icon: '💰', desc: 'All guess points and penalties count double this round.' },
  upside_down: { name: 'Upside Down', icon: '🙃', desc: 'The lowest number wins instead of the highest. Dragons still win.' },
  no_trump: { name: 'No Trump', icon: '🚫', desc: 'There is no trump color this round.' },
  trump_storm: { name: 'Trump Storm', icon: '🌪️', desc: 'The trump color changes after every trick.' },
  jackpot: { name: 'Jackpot', icon: '🎰', desc: 'Winning the last trick of the round gives 1 extra trick.' },
};

export const MAX_RISK_IT_LIMIT = 10;

export interface NormalizedSpecialRules {
  guessRestriction: boolean;
  pointsForChallenges: boolean;
  battleRoyale: boolean;
  secretGuessing: boolean;
  riskIt: boolean;
  secretRisking: boolean;
  /** Times each player may Risk it! per game (host setting, DEC-019). */
  riskItLimit: number;
  teams: boolean;
  twister: boolean;
  untilTheBitterEnd: boolean;
  /** Each round draws a random twist (DEC-020). */
  chaosRounds: boolean;
}

export function createDefaultSpecialRules(mode: 'classic' | 'beginner' = 'classic'): NormalizedSpecialRules {
  return {
    guessRestriction: mode === 'classic',
    pointsForChallenges: true,
    battleRoyale: false,
    secretGuessing: false,
    riskIt: false,
    secretRisking: false,
    riskItLimit: 1,
    teams: false,
    twister: false,
    untilTheBitterEnd: false,
    chaosRounds: false,
  };
}

/** Enforces owner-locked mutual exclusions in one place (used by server & UI). */
export function normalizeSpecialRules(
  input: Partial<NormalizedSpecialRules> | undefined,
  fallbackMode: 'classic' | 'beginner' = 'classic'
): NormalizedSpecialRules {
  const r: NormalizedSpecialRules = {
    ...createDefaultSpecialRules(fallbackMode),
    ...(input ?? {}),
  };
  if (r.battleRoyale) {
    r.teams = false;
    r.riskIt = false;
    r.secretRisking = false;
    r.twister = false;
    r.untilTheBitterEnd = false;
  }
  if (!r.riskIt) {
    r.secretRisking = false;
  }
  r.riskItLimit = Math.min(MAX_RISK_IT_LIMIT, Math.max(1, Math.floor(r.riskItLimit) || 1));
  if (r.secretGuessing) {
    r.guessRestriction = false;
  }
  return r;
}
