import {
  FIXED_DRAGON_COUNT,
  FIXED_SNAKE_COUNT,
  NUMBERED_DECK_COUNT,
  SPECIAL_CARD_IDS,
  SPECIAL_CARD_META,
  type CardToggleConfig,
  type DeckSettings,
  type SpecialCardId,
} from '@lisko/shared';
import { CardView } from './CardView';

interface Props {
  deck: DeckSettings;
  isHost: boolean;
  onChange: (next: DeckSettings) => void;
}

export function DeckConfigurator({ deck, isHost, onChange }: Props) {
  const setSpecial = (id: SpecialCardId, next: CardToggleConfig) => {
    const max = SPECIAL_CARD_META[id].defaultCount;
    const clampedCount = next.enabled ? Math.min(max, Math.max(1, next.count)) : 0;
    onChange({
      ...deck,
      specials: {
        ...deck.specials,
        [id]: { enabled: next.enabled, count: clampedCount },
      },
    });
  };

  const toggleSpecial = (id: SpecialCardId) => {
    if (!isHost) return;
    const cfg = deck.specials[id];
    setSpecial(id, cfg.enabled ? { enabled: false, count: 0 } : { enabled: true, count: 1 });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h3 className="font-display text-[20px] uppercase text-white leading-tight">
          Special Cards
        </h3>
        <p className="text-[13.5px] text-[#c5c5c5] mt-1">
          {isHost
            ? 'Click on the ones you want to enable for this game.'
            : 'Only the host can toggle special cards for this game.'}
        </p>
      </div>

      {/* Fixed base cards strip (52 numbered + 4 Dragons + 4 Snakes = 60 always locked ON) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="flex items-center justify-between rounded-[5px] border border-white/15 bg-white/[0.03] px-3 py-2 text-xs">
          <div>
            <div className="font-bold text-white">4 Suits (1–13)</div>
            <div className="text-[11px] text-[#9a9a9a]">Red · Blue · Green · Yellow</div>
          </div>
          <span className="px-2 py-1 rounded-[3px] bg-white/10 text-[#d4d4d4] text-[10px] font-bold uppercase tabular">
            {NUMBERED_DECK_COUNT} Fixed
          </span>
        </div>

        <div className="flex items-center justify-between rounded-[5px] border border-white/15 bg-white/[0.03] px-3 py-2 text-xs">
          <div>
            <div className="font-bold text-white">Dragons</div>
            <div className="text-[11px] text-[#9a9a9a]">Highest base card</div>
          </div>
          <span className="px-2 py-1 rounded-[3px] bg-white/10 text-[#d4d4d4] text-[10px] font-bold uppercase tabular">
            {FIXED_DRAGON_COUNT} Fixed
          </span>
        </div>

        <div className="flex items-center justify-between rounded-[5px] border border-white/15 bg-white/[0.03] px-3 py-2 text-xs">
          <div>
            <div className="font-bold text-white">Snakes</div>
            <div className="text-[11px] text-[#9a9a9a]">Lowest base card</div>
          </div>
          <span className="px-2 py-1 rounded-[3px] bg-white/10 text-[#d4d4d4] text-[10px] font-bold uppercase tabular">
            {FIXED_SNAKE_COUNT} Fixed
          </span>
        </div>
      </div>

      {/* Visual Special Cards Selection Grid (18 cards, each 0..maxCount) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-x-3.5 gap-y-6">
        {SPECIAL_CARD_IDS.map((id) => {
          const meta = SPECIAL_CARD_META[id];
          const maxCount = meta.defaultCount;
          const cfg = deck.specials[id];
          const displayCount = cfg.enabled ? Math.min(maxCount, Math.max(1, cfg.count)) : 0;

          return (
            <div key={id} className="flex flex-col gap-2">
              {/* Card + top-right count badge */}
              <div
                className={`relative transition-all ${
                  cfg.enabled ? 'opacity-100' : 'saturate-50 brightness-[0.55] hover:brightness-90'
                }`}
              >
                <span
                  className={`absolute -top-2 right-0 z-10 px-1.5 py-0.5 rounded-[3px] text-[10.5px] font-bold tabular leading-none shadow ${
                    cfg.enabled
                      ? 'bg-[#00a800] text-white'
                      : 'bg-black/85 border border-white/25 text-[#d4d4d4]'
                  }`}
                >
                  {displayCount}x
                </span>
                <CardView
                  card={{ id: `preview-${id}`, kind: 'special', specialId: id }}
                  fluid
                  isLegal={cfg.enabled}
                  onClick={isHost ? () => toggleSpecial(id) : undefined}
                  title={`${meta.name} (1–${maxCount} when enabled): ${meta.summary}`}
                />
              </div>

              {/* Checkbox + Name */}
              <button
                type="button"
                disabled={!isHost}
                onClick={() => toggleSpecial(id)}
                className={`flex items-center gap-1.5 text-left bg-transparent border-0 p-0 ${
                  isHost ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                <span className={`pref-check ${cfg.enabled ? 'bg-[#00a800]' : 'bg-white'}`}>
                  {cfg.enabled && (
                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="2 6.5 4.8 9.2 10 3" />
                    </svg>
                  )}
                </span>
                <span className={`text-[12.5px] font-bold leading-tight truncate ${cfg.enabled ? 'text-white' : 'text-[#9e9e9e]'}`}>
                  {meta.name}
                </span>
              </button>

              {/* Host count stepper capped strictly to 1..maxCount (hidden when max is 1) */}
              {isHost && cfg.enabled && maxCount > 1 && (
                <div className="inline-flex items-center self-start rounded-[3px] border border-white/20 bg-black/50 text-[11px] tabular">
                  <button
                    type="button"
                    disabled={displayCount <= 1}
                    onClick={() => setSpecial(id, { enabled: true, count: Math.max(1, displayCount - 1) })}
                    className="px-1.5 py-0.5 text-[#d4d4d4] hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    aria-label={`Decrease ${meta.name} count`}
                  >
                    −
                  </button>
                  <span className="px-1.5 font-bold text-white min-w-[18px] text-center">{displayCount}</span>
                  <button
                    type="button"
                    disabled={displayCount >= maxCount}
                    onClick={() => setSpecial(id, { enabled: true, count: Math.min(maxCount, displayCount + 1) })}
                    className="px-1.5 py-0.5 text-[#d4d4d4] hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    aria-label={`Increase ${meta.name} count`}
                  >
                    +
                  </button>
                </div>
              )}

              {/* Summary description */}
              <p className="text-[11px] leading-snug text-[#b5b5b5]">
                {meta.summary}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
