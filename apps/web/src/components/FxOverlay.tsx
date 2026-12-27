import type { TableFx } from '@lisko/shared';
import type { TableMoment } from '../hooks/useTableFx';

const LOOK: Partial<Record<TableFx, { icon: string; title: string; note?: string }>> = {
  salamander: { icon: '🌀', title: 'Pile voided!', note: 'Nobody wins this trick' },
  komodo: { icon: '🐉', title: 'Komodo!' },
  ambush: { icon: '🐊', title: 'Ambushed!' },
  egg: { icon: '🐣', title: 'Egg hatched!' },
  golden_egg: { icon: '🌟', title: 'Golden Egg!' },
  blizzard: { icon: '❄️', title: 'Blizzard!', note: 'All hands reshuffled' },
  t_rex: { icon: '🦖', title: 'T-Rex!', note: 'New hand drawn' },
  armadillo: { icon: '🃏', title: 'Armadillo!', note: 'Everyone draws' },
};

export function FxOverlay({ moment }: { moment: TableMoment | null }) {
  const look = moment && LOOK[moment.fx];
  if (!moment || !look) return null;
  return (
    <div key={moment.id} className={`lisko-fx lisko-fx-${moment.fx}`} role="status">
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
