import {
  FIXED_DRAGON_COUNT,
  FIXED_SNAKE_COUNT,
  SPECIAL_CARD_IDS,
  SPECIAL_CARD_META,
  type Card,
  type DeckSettings,
  type Suit,
} from '@lisko/shared';
import { CardView, SuitEmblem, describeCard } from './CardView';

const STACK_SUIT_ORDER: Suit[] = ['blue', 'green', 'red', 'yellow'];
const STACK_SUIT_TEXT: Record<Suit, string> = {
  blue: 'text-[#1041cc]',
  green: 'text-[#28991c]',
  red: 'text-[#cc1b1b]',
  yellow: 'text-[#e5a900]',
};

interface UsedDeckPreviewProps {
  deck: DeckSettings;
  totalDeckSize: number;
}

/**
 * Overlapping vertical-stack visual preview of every card currently in the deck.
 * Pure display component — hovering any card shows its name/effect and lifts it forward.
 */
export function UsedDeckPreview({ deck, totalDeckSize }: UsedDeckPreviewProps) {
  const columns: Array<{ key: string; cards: Card[] }> = [
    {
      key: 'dragon',
      cards: Array.from({ length: FIXED_DRAGON_COUNT }, (_, i) => ({
        id: `ud-dragon-${i}`,
        kind: 'dragon',
      })),
    },
    {
      key: 'snake',
      cards: Array.from({ length: FIXED_SNAKE_COUNT }, (_, i) => ({
        id: `ud-snake-${i}`,
        kind: 'snake',
      })),
    },
  ];

  for (const id of SPECIAL_CARD_IDS) {
    const cfg = deck.specials[id];
    const max = SPECIAL_CARD_META[id].defaultCount;
    const count = cfg.enabled ? Math.min(max, Math.max(0, cfg.count)) : 0;
    if (count === 0) continue;
    columns.push({
      key: id,
      cards: Array.from({ length: count }, (_, i) => ({
        id: `ud-${id}-${i}`,
        kind: 'special',
        specialId: id,
      })),
    });
  }

  const totalCols = columns.length + STACK_SUIT_ORDER.length;

  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display text-[20px] uppercase text-white leading-tight tabular">
          Used Deck: {totalDeckSize} Cards
        </h3>
        <p className="text-[13.5px] text-[#c5c5c5] mt-1">
          You can always hover over cards to see their effects.
        </p>
      </div>

      <div className="pb-4 pt-1">
        <div
          className="grid w-full items-start"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, totalCols - 1)}, minmax(0, 52px)) 78px` }}
        >
          {/* Special / Power card stacks */}
          {columns.map((col, colIdx) => {
            const stepY = 24;
            const cardH = 122;
            const totalH = cardH + (col.cards.length - 1) * stepY;
            return (
              <div
                key={col.key}
                style={{ height: totalH, zIndex: colIdx + 1 }}
                className="relative min-w-0 isolate transition-all hover:!z-[100]"
              >
                {col.cards.map((card, i) => (
                  <div
                    key={card.id}
                    style={{ top: i * stepY, zIndex: i + 1 }}
                    title={describeCard(card)}
                    className="absolute left-0 w-[78px] h-[122px] transition-transform hover:-translate-y-1 hover:!z-50 [&>button]:!w-[78px] [&>button]:!h-[122px] [&>button]:!text-[10px]"
                  >
                    <CardView card={card} compact />
                  </div>
                ))}
              </div>
            );
          })}

          {/* 4 Numbered Suit white stacks (1..13 each) */}
          {STACK_SUIT_ORDER.map((suit, suitIdx) => {
            const stepY = 24;
            const cardH = 112;
            const totalH = cardH + 12 * stepY;
            return (
              <div
                key={suit}
                style={{ height: totalH, zIndex: columns.length + suitIdx + 1 }}
                className="relative min-w-0 isolate transition-all hover:!z-[100]"
              >
                {Array.from({ length: 13 }, (_, idx) => {
                  const value = idx + 1;
                  return (
                    <div
                      key={`${suit}-${value}`}
                      style={{ top: idx * stepY, zIndex: value }}
                      title={`${suit[0]!.toUpperCase() + suit.slice(1)} ${value}`}
                      className={`absolute left-0 w-[78px] h-[112px] rounded-[6px] border border-black/15 bg-white px-2 py-1 flex flex-col justify-between transition-transform hover:-translate-y-1 hover:!z-50 cursor-default ${STACK_SUIT_TEXT[suit]}`}
                    >
                      <span className="text-[12px] font-bold leading-none tabular">{value}</span>
                      <div className="flex-1 flex items-center justify-center">
                        <SuitEmblem suit={suit} className="w-8 h-8 opacity-90" />
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
