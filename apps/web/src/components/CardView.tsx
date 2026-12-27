import { SPECIAL_CARD_META, type Card, type SpecialCardId, type Suit } from '@lisko/shared';
import { CardArt } from './CardArt';

export const SUIT_STYLE: Record<Suit, { cardBg: string; cardText: string; cardBorder: string; badge: string; label: string }> = {
  red: { cardBg: 'bg-[#cc1b1b]', cardText: 'text-white', cardBorder: 'border-[#ff7b7b]', badge: 'bg-[#cc1b1b] text-white border-[#ff7b7b]/60', label: 'Red' },
  blue: { cardBg: 'bg-[#1041cc]', cardText: 'text-white', cardBorder: 'border-[#7aa4ff]', badge: 'bg-[#1041cc] text-white border-[#7aa4ff]/60', label: 'Blue' },
  green: { cardBg: 'bg-[#28991c]', cardText: 'text-white', cardBorder: 'border-[#7ee66a]', badge: 'bg-[#28991c] text-white border-[#7ee66a]/60', label: 'Green' },
  yellow: { cardBg: 'bg-[#f3ce00]', cardText: 'text-[#1c1600]', cardBorder: 'border-[#ffe970]', badge: 'bg-[#f3ce00] text-black border-[#c9a800]', label: 'Yellow' },
};

/**
 * Cards that have full-card artwork in apps/web/public/cards/<name>.webp.
 * The PNG next to it is the source: export it as WebP, about 600px wide.
 */
const FULL_CARD_IMAGES = new Set<string>(['salamander']);

/** Loads card artwork before it is first dealt, so it never pops in mid-trick. */
export function preloadCardImages(): void {
  for (const name of FULL_CARD_IMAGES) new Image().src = `/cards/${name}.webp`;
}

const SPECIAL_COLORS: Record<SpecialCardId, string> = {
  hedgehog: 'bg-[#f7bbbc] text-[#57141a] border-[#e29fa1]',
  crocodile: 'bg-[#c0d5bd] text-[#2c610e] border-[#8b9e4b]',
  iguana: 'bg-[#b6d93c] text-[#2c610e] border-[#78a311]',
  chameleon: 'bg-[#d877af] text-white border-[#b85396]',
  egg: 'bg-[#ffffff] text-[#daa100] border-[#e5dcc5]',
  golden_egg: 'bg-[#f7f4e6] text-[#daa100] border-[#e5b82e]',
  lizard_wizard: 'bg-[#6767ff] text-white border-[#9c9cff]',
  squirrel: 'bg-[#c58e60] text-white border-[#9e6b43]',
  raccoon: 'bg-[#c66230] text-white border-[#9c481f]',
  t_rex: 'bg-[#fedb48] text-[#86341e] border-[#c9a92a]',
  copycat: 'bg-[#111111] text-white border-[#444444]',
  golden_retriever: 'bg-[#00baba] text-white border-[#008e8e]',
  unicorn: 'bg-[#e13194] text-white border-[#f472b6]',
  blizzard: 'bg-[#00abff] text-white border-[#67ceff]',
  salamander: 'bg-[#eaebd0] text-black border-[#c2c4a2]',
  armadillo: 'bg-[#ffe3a0] text-[#8e7119] border-[#c9a84c]',
  komodo_dragon: 'bg-[#bba701] text-white border-[#e5d23a]',
  anaconda: 'bg-[#adcfcd] text-black border-[#79a8a5]',
};

/** Dual-encoded colorblind-safe geometric suit emblems. */
export function SuitEmblem({ suit, className = 'w-4 h-4' }: { suit: Suit; className?: string }) {
  switch (suit) {
    case 'red':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2L21 12L12 22L3 12Z" />
        </svg>
      );
    case 'blue':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2.5C12 2.5 5 10.2 5 15a7 7 0 0 0 14 0c0-4.8-7-12.5-7-12.5Z" />
        </svg>
      );
    case 'green':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2L20.5 7v10L12 22l-8.5-5V7Z" />
        </svg>
      );
    case 'yellow':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z" />
        </svg>
      );
  }
}

export function describeCard(card: Card): string {
  if (card.kind === 'number') return `${SUIT_STYLE[card.color!].label} ${card.value}`;
  if (card.kind === 'dragon') return 'Dragon — Highest base card. First Dragon wins.';
  if (card.kind === 'snake') return 'Snake — Lowest card. First Snake wins only if all are Snakes.';
  const meta = card.specialId ? SPECIAL_CARD_META[card.specialId] : null;
  return meta ? `${meta.name}: ${meta.summary}` : 'Special card';
}

interface CardViewProps {
  card: Card | null;
  hidden?: boolean;
  isLegal?: boolean;
  isDimmed?: boolean;
  isSelected?: boolean;
  isLeading?: boolean;
  isWinner?: boolean;
  isLost?: boolean;
  isDestroyed?: boolean;
  destroyedBy?: 'hedgehog' | 'crocodile';
  isCrocAmbush?: boolean;
  isTrump?: boolean;
  isReplacementRaccoon?: boolean;
  isStolen?: boolean;
  isMagic?: boolean;
  isAnacondaBurst?: boolean;
  isArmadilloBorder?: boolean;
  isShaking?: boolean;
  compact?: boolean;
  fluid?: boolean;
  colorblindMode?: boolean;
  onClick?: () => void;
  title?: string;
}

export function CardView({
  card,
  hidden = false,
  isLegal = true,
  isDimmed = false,
  isSelected = false,
  isLeading = false,
  isWinner = false,
  isLost = false,
  isDestroyed = false,
  destroyedBy,
  isCrocAmbush = false,
  isTrump = false,
  isReplacementRaccoon = false,
  isStolen = false,
  isMagic = false,
  isAnacondaBurst = false,
  isArmadilloBorder = false,
  isShaking = false,
  compact = false,
  fluid = false,
  colorblindMode = false,
  onClick,
  title,
}: CardViewProps) {
  const size = fluid
    ? 'w-full aspect-[105/170] text-xs'
    : compact
      ? 'w-[65px] h-[100px] text-[11px]'
      : 'w-[84px] h-[136px] sm:w-[105px] sm:h-[170px] text-xs sm:text-sm';

  if (hidden || !card) {
    return (
      <div
        className={`${size} rounded-[8px] border-2 border-[#79a8a5] bg-[#1f2c2b] flex flex-col items-center justify-center select-none`}
        aria-label="Hidden card"
      >
        <div className="w-4/5 h-4/5 rounded border border-dashed border-[#adcfcd]/60 flex flex-col items-center justify-center text-[#adcfcd]">
          <span className="text-[10px] font-bold tracking-wider uppercase">Hidden</span>
        </div>
      </div>
    );
  }

  let palette = 'bg-[#242424] border-[#404040] text-white';
  if (card.kind === 'number' && card.color) {
    const s = SUIT_STYLE[card.color];
    palette = `${s.cardBg} ${s.cardText} ${s.cardBorder}`;
  } else if (card.kind === 'dragon') {
    palette = 'bg-[#e59f01] text-[#ffd740] border-[#ffd740]';
  } else if (card.kind === 'snake') {
    palette = 'bg-[#632d78] text-white border-[#a870c2]';
  } else if (card.kind === 'special' && card.specialId) {
    palette = SPECIAL_COLORS[card.specialId];
  }

  const interactive = Boolean(onClick);
  const meta = card.kind === 'special' && card.specialId ? SPECIAL_CARD_META[card.specialId] : null;
  const fullCardSrc =
    card.kind === 'special' && card.specialId && FULL_CARD_IMAGES.has(card.specialId)
      ? `/cards/${card.specialId}.webp`
      : card.kind === 'dragon' && FULL_CARD_IMAGES.has('dragon')
        ? '/cards/dragon.webp'
        : card.kind === 'snake' && FULL_CARD_IMAGES.has('snake')
          ? '/cards/snake.webp'
          : null;
  const label = describeCard(card);
  const notPlayable = interactive && isDimmed && !isLegal;

  // Disabled buttons swallow pointer events, which would stop hover-to-read on cards in the pile.
  const Tag = interactive ? 'button' : 'div';

  return (
    <Tag
      {...(interactive ? { type: 'button' as const, onClick } : { role: 'img' })}
      {...(title ? { title } : {})}
      aria-label={label}
      data-card={JSON.stringify({ ...card, id: 'zoom' })}
      className={[
        size,
        fullCardSrc ? 'p-0' : 'p-1.5 sm:p-2',
        'lisko-card relative rounded-[10px] border-2 flex flex-col justify-between transition-all duration-150 select-none text-left focus-visible:outline-2 focus-visible:outline-[#00a800]',
        palette,
        interactive && isLegal ? 'cursor-pointer hover:-translate-y-2.5' : '',
        notPlayable ? 'lisko-card-not-playable' : isDimmed ? 'opacity-40' : '',
        isLost ? 'opacity-50' : '',
        isStolen ? 'lisko-card-stolen' : '',
        isSelected ? '-translate-y-3.5 ring-2 ring-[#00a800] shadow-[0_0_20px_rgba(0,168,0,0.45)]' : '',
        isLeading && !isWinner ? 'ring-2 ring-[#00a800] shadow-[0_0_18px_rgba(0,168,0,0.5)]' : '',
        isWinner ? 'ring-2 ring-[#ffdd00] shadow-[0_0_22px_rgba(255,221,0,0.55)]' : '',
        isArmadilloBorder ? 'lisko-card-armadillo-border' : '',
        isDestroyed ? (isCrocAmbush || destroyedBy === 'crocodile' ? 'lisko-card-croc-ambush' : 'lisko-card-hedgehog-ouch') : '',
        isAnacondaBurst ? 'lisko-card-anaconda-burst' : '',
        isMagic ? 'lisko-card-magic' : '',
        isShaking ? 'animate-shake border-[#f20601]' : '',
      ].join(' ')}
    >
      {isWinner && (
        <span className="lisko-pill-winner absolute z-10 -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#ffdd00] text-black text-[9px] font-bold tracking-wider uppercase shadow whitespace-nowrap">
          Winner
        </span>
      )}
      {isLeading && !isWinner && !isDestroyed && (
        <span className="lisko-pill-leading absolute z-10 -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#00a800] text-white text-[9px] font-bold tracking-wider uppercase shadow whitespace-nowrap">
          Leading
        </span>
      )}
      {isDestroyed && (
        <span className="absolute z-10 -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#f20601] text-white text-[9px] font-bold tracking-wider uppercase shadow whitespace-nowrap">
          {isCrocAmbush || destroyedBy === 'crocodile' ? 'Ambush' : 'Ouch!'}
        </span>
      )}
      {isTrump && !isLeading && !isWinner && !isDestroyed && (
        <span className="absolute z-10 -top-3.5 left-1 px-1.5 py-0.5 rounded bg-black/80 text-white text-[8px] font-bold tracking-wider uppercase whitespace-nowrap" aria-hidden="true">
          Trump
        </span>
      )}

      {fullCardSrc ? (
        <span className="absolute inset-0 rounded-[6px] overflow-hidden pointer-events-none">
          <img
            src={fullCardSrc}
            alt=""
            draggable={false}
            className="w-full h-full object-cover object-top select-none"
          />
        </span>
      ) : null}

      {isDestroyed && (
        <span aria-hidden="true" className="absolute inset-0 z-[5] rounded-[6px] bg-[#f20601]/30 flex items-center justify-center text-[44px] pointer-events-none">
          {isCrocAmbush || destroyedBy === 'crocodile' ? '🐊' : '💥'}
        </span>
      )}

      {!fullCardSrc && card.kind === 'number' && card.color && (
        <>
          <SuitEmblem suit={card.color} className="absolute inset-0 m-auto w-[82%] h-[60%] opacity-[0.17]" />
          <div className="relative self-start flex flex-col items-center gap-0.5 font-bold tabular text-base sm:text-lg leading-none">
            <span>{card.value}</span>
            <SuitEmblem suit={card.color} className="w-3.5 h-3.5" />
          </div>
          <div aria-hidden="true" className={`absolute inset-0 flex items-center justify-center font-display tabular ${compact ? 'text-[26px]' : 'text-[40px] sm:text-[52px]'}`}>
            {card.value}
          </div>
          <div className="relative self-end text-[10px] font-bold uppercase leading-none">
            {colorblindMode ? SUIT_STYLE[card.color].label : <SuitEmblem suit={card.color} className="w-3.5 h-3.5" />}
          </div>
        </>
      )}

      {!fullCardSrc && card.kind === 'dragon' && (
        <>
          <div className="font-bold text-xs tracking-tight text-[#fff1b5]">Dragon</div>
          <div className="flex items-center justify-center flex-1">
            <svg viewBox="0 0 140 165" className={compact ? 'w-11 h-12' : 'w-16 h-20'}>
              <path d="M68 74 L14 44 L18 108 L54 96 Z" fill="#a82610" stroke="#3b0c04" strokeWidth="3" />
              <path d="M84 74 L132 48 L124 112 L94 96 Z" fill="#a82610" stroke="#3b0c04" strokeWidth="3" />
              <path d="M74 22 C88 18, 102 26, 98 38 C94 48, 82 48, 80 64 C92 84, 96 118, 82 148 C64 156, 48 144, 52 118 C54 98, 62 82, 66 64 C66 48, 62 30, 74 22 Z" fill="#c94318" stroke="#3b0c04" strokeWidth="3" />
              <path d="M84 22 L96 8 M92 24 L106 14" stroke="#3b0c04" strokeWidth="4" strokeLinecap="round" />
              <circle cx="84" cy="32" r="3" fill="#ffd740" />
            </svg>
          </div>
          <div className="text-[9px] font-bold text-[#3b0c04]/85 text-center uppercase">Wins Trick</div>
        </>
      )}

      {!fullCardSrc && card.kind === 'snake' && (
        <>
          <div className="font-bold text-xs tracking-tight">Snake</div>
          <div className="flex items-center justify-center flex-1">
            <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="w-10 h-10" aria-hidden="true">
              <path d="M7 22c0-5 18-3 18-9 0-4-5-6-10-4" />
              <circle cx="14" cy="9" r="1.5" fill="currentColor" />
            </svg>
          </div>
          <div className="text-[9px] font-bold opacity-85 text-center uppercase">Lowest</div>
        </>
      )}

      {!fullCardSrc && card.kind === 'special' && meta && (
        <>
          <div className="font-bold leading-tight text-[10px] sm:text-xs tracking-tight">
            {meta.name}
          </div>
          <div className="flex flex-col items-center justify-center flex-1 text-center">
            <CardArt id={meta.id} compact={compact} />
          </div>
          <div className="text-[9px] font-semibold opacity-80 text-center uppercase truncate">
            {isReplacementRaccoon ? 'Left behind' : meta.shortTag}
          </div>
        </>
      )}
    </Tag>
  );
}
