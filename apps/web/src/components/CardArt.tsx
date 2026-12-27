import type { SpecialCardId } from '@lisko/shared';

/** Stand-ins until a card gets full artwork in FULL_CARD_IMAGES (see CardView). */
const ART: Record<Exclude<SpecialCardId, 'armadillo'>, { emoji: string; badge?: string; filter?: string }> = {
  salamander: { emoji: '🦎', badge: '🌀' },
  komodo_dragon: { emoji: '🐲', badge: '👑' },
  anaconda: { emoji: '🐍', badge: '🙈' },
  hedgehog: { emoji: '🦔', badge: '💥' },
  crocodile: { emoji: '🐊', badge: '🎯' },
  iguana: { emoji: '🦎', badge: '±1' },
  chameleon: { emoji: '🦎', badge: '🎨', filter: 'hue-rotate(200deg) saturate(1.6)' },
  egg: { emoji: '🥚', badge: '❓' },
  golden_egg: { emoji: '🥚', badge: '✨', filter: 'sepia(1) saturate(6) hue-rotate(-8deg)' },
  lizard_wizard: { emoji: '🧙', badge: '🔄' },
  squirrel: { emoji: '🐿️', badge: '🌰' },
  raccoon: { emoji: '🦝', badge: '💰' },
  t_rex: { emoji: '🦖', badge: '🃏' },
  copycat: { emoji: '🐱', badge: '🪞' },
  golden_retriever: { emoji: '🐕', badge: '🦴' },
  unicorn: { emoji: '🦄', badge: '🌠' },
  blizzard: { emoji: '❄️', badge: '🌬️' },
};

function Armadillo() {
  return (
    <svg viewBox="0 0 100 70" className="w-full h-full" aria-hidden="true">
      <path d="M80 50 Q96 50 98 62 Q86 60 78 58Z" fill="#a9854a" stroke="#4a3410" strokeWidth="3" />
      <path d="M22 60 Q18 14 54 12 Q88 14 86 60Z" fill="#c9a05c" stroke="#4a3410" strokeWidth="3" />
      <path d="M40 15 Q34 38 38 60 M54 12 Q50 36 53 60 M68 16 Q68 38 69 60" fill="none" stroke="#4a3410" strokeWidth="3" />
      <path d="M24 58 Q2 60 4 46 Q12 32 27 38Z" fill="#dcb878" stroke="#4a3410" strokeWidth="3" />
      <path d="M20 36 Q18 24 26 26 L28 38Z" fill="#dcb878" stroke="#4a3410" strokeWidth="3" />
      <circle cx="15" cy="46" r="2.6" fill="#1d1303" />
      <path d="M32 60v7 M46 60v7 M64 60v7 M76 60v7" stroke="#4a3410" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function CardArt({ id, compact }: { id: SpecialCardId; compact: boolean }) {
  const art = id === 'armadillo' ? { emoji: '', badge: '+2' } : ART[id];
  const size = compact ? 'text-[30px]' : 'text-[42px] sm:text-[56px]';
  return (
    <span aria-hidden="true" className={`relative inline-flex items-center justify-center leading-none drop-shadow-[0_3px_3px_rgba(0,0,0,0.35)] ${size}`}>
      {id === 'armadillo' ? (
        <span className="w-[1.35em] h-[0.95em]">
          <Armadillo />
        </span>
      ) : (
        <span style={'filter' in art ? { filter: art.filter } : undefined}>{art.emoji}</span>
      )}
      <span className="absolute -right-[0.9em] -bottom-[0.7em] text-[0.32em] font-bold rounded-full bg-black/70 text-white px-[0.35em] py-[0.2em]">
        {art.badge}
      </span>
    </span>
  );
}
