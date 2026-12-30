import type { CSSProperties } from 'react';
import type { TableFx } from '@lisko/shared';
import type { TableMoment } from '../hooks/useTableFx';

const LOOK: Partial<Record<TableFx, { icon: string; title: string; note?: string; bits: string }>> = {
  dragon: { icon: '🐉', title: 'Dragon!', bits: '🔥' },
  salamander: { icon: '🌀', title: 'Pile voided!', note: 'Nobody wins this trick', bits: '💨' },
  komodo: { icon: '🐲', title: 'Komodo!', bits: '⭐' },
  ambush: { icon: '🐊', title: 'Ambushed!', bits: '💥' },
  hedgehog: { icon: '🦔', title: 'Ouch!', bits: '📌' },
  egg: { icon: '🐣', title: 'Egg hatched!', bits: '🥚' },
  golden_egg: { icon: '🌟', title: 'Golden Egg!', bits: '✨' },
  blizzard: { icon: '❄️', title: 'Blizzard!', note: 'All hands reshuffled', bits: '❄️' },
  t_rex: { icon: '🦖', title: 'T-Rex!', note: 'New hand drawn', bits: '🦴' },
  armadillo: { icon: '🃏', title: 'Armadillo!', note: 'Everyone draws', bits: '🃏' },
  trump_storm: { icon: '🌪️', title: 'Trump Storm!', note: 'New trump color', bits: '🎨' },
};

const BITS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const reach = 150 + (i % 3) * 55;
  return { '--x': `${Math.cos(angle) * reach}px`, '--y': `${Math.sin(angle) * reach * 0.7}px`, '--r': `${i * 53 - 300}deg` } as CSSProperties;
});

/** The big hits also shake the table. */
export const SHAKES: ReadonlySet<TableFx> = new Set(['dragon', 'komodo', 'ambush', 't_rex', 'blizzard']);

export function FxOverlay({ moment }: { moment: TableMoment | null }) {
  const look = moment && LOOK[moment.fx];
  if (!moment || !look) return null;
  return (
    <div key={moment.id} className={`lisko-fx lisko-fx-${moment.fx}`} role="status">
      {BITS.map((style, i) => (
        <span key={i} className="lisko-fx-bit" style={style} aria-hidden="true">{look.bits}</span>
      ))}
      <div className="lisko-fx-badge">
        <span className="lisko-fx-icon" aria-hidden="true">{look.icon}</span>
        <span className="font-display text-[22px] sm:text-[30px] uppercase leading-none">{look.title}</span>
        {moment.fx === 'komodo' && moment.count ? (
          <span className="font-display text-[26px] sm:text-[36px] leading-none text-[#ffdd00]">
            +{moment.count} trick{moment.count === 1 ? '' : 's'}
          </span>
        ) : (
          look.note && <span className="text-[12.5px] text-white/85">{look.note}</span>
        )}
      </div>
    </div>
  );
}
