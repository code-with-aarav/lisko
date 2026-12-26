import type { SanitizedGameState, SpecialCardId } from '@lisko/shared';

const HELPER_SPECIAL_ORDER: Array<{ id: SpecialCardId; label: string; color: string }> = [
  { id: 'egg', label: 'Eggs', color: '#c49b00' },
  { id: 'golden_egg', label: 'Golden Eggs', color: '#e6a800' },
  { id: 'chameleon', label: 'Chameleons', color: '#d84fa0' },
  { id: 'squirrel', label: 'Squirrels', color: '#a8673a' },
  { id: 't_rex', label: 'T-Rexes', color: '#c9a600' },
  { id: 'lizard_wizard', label: 'Lizard Wizards', color: '#5856d6' },
  { id: 'raccoon', label: 'Raccoons', color: '#c66230' },
  { id: 'unicorn', label: 'Unicorns', color: '#e13194' },
  { id: 'copycat', label: 'Copycats', color: '#222222' },
  { id: 'golden_retriever', label: 'G. Retrievers', color: '#009999' },
  { id: 'blizzard', label: 'Blizzards', color: '#3b82f6' },
  { id: 'iguana', label: 'Iguanas', color: '#6ca300' },
  { id: 'crocodile', label: 'Crocodiles', color: '#4c7a38' },
  { id: 'hedgehog', label: 'Hedgehogs', color: '#d65d78' },
  { id: 'anaconda', label: 'Anacondas', color: '#1f6f54' },
  { id: 'komodo_dragon', label: 'Komodo Dragons', color: '#7a7a00' },
  { id: 'armadillo', label: 'Armadillos', color: '#b88644' },
  { id: 'salamander', label: 'Salamanders', color: '#d97706' },
];

/**
 * Public card-tracking helper table (white card popover).
 * Strictly reads already-revealed cards in `game.playedThisRound` (never hidden Anaconda/deck/hand data).
 */
export function HelperTable({
  game,
  onOpenRules,
}: {
  game: SanitizedGameState;
  onOpenRules?: () => void;
}) {
  const revealed = game.playedThisRound.filter((c) => !c.isVirtual);
  const countPlayed = (match: (c: (typeof revealed)[number]) => boolean) => revealed.filter(match).length;

  const rows: Array<{ key: string; label: string; color: string; played: number; total: number }> = [
    {
      key: 'dragon',
      label: 'Dragons',
      color: '#e59f01',
      played: countPlayed((c) => c.kind === 'dragon'),
      total: game.settings.deck.dragon.enabled ? game.settings.deck.dragon.count : 0,
    },
    {
      key: 'snake',
      label: 'Snakes',
      color: '#632d78',
      played: countPlayed((c) => c.kind === 'snake'),
      total: game.settings.deck.snake.enabled ? game.settings.deck.snake.count : 0,
    },
    {
      key: 'red',
      label: 'Reds',
      color: '#cc1b1b',
      played: countPlayed((c) => c.kind === 'number' && c.color === 'red'),
      total: 13,
    },
    {
      key: 'blue',
      label: 'Blues',
      color: '#1041cc',
      played: countPlayed((c) => c.kind === 'number' && c.color === 'blue'),
      total: 13,
    },
    {
      key: 'green',
      label: 'Greens',
      color: '#28991c',
      played: countPlayed((c) => c.kind === 'number' && c.color === 'green'),
      total: 13,
    },
    {
      key: 'yellow',
      label: 'Yellows',
      color: '#e5b800',
      played: countPlayed((c) => c.kind === 'number' && c.color === 'yellow'),
      total: 13,
    },
    ...HELPER_SPECIAL_ORDER.map(({ id, label, color }) => {
      const cfg = game.settings.deck.specials[id];
      return {
        key: id,
        label,
        color,
        played: countPlayed((c) => c.kind === 'special' && c.specialId === id),
        total: cfg.enabled ? Math.max(0, cfg.count) : 0,
      };
    }),
  ];

  return (
    <div className="space-y-3 text-[#222]">
      <div className="text-[13px] text-[#555] tabular">
        {game.deckCount} card(s) remaining in the deck.
      </div>

      <table className="w-full border-collapse text-[12.5px]">
        <thead>
          <tr className="text-[#666] border-b border-[#e5e5e5]">
            <th className="text-left py-1.5 pr-3 font-medium w-[132px]">Card</th>
            <th className="text-left py-1.5 font-medium">Played this round</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-[#efefef]">
              <td className="py-[5px] pr-3 text-[#222] whitespace-nowrap">{r.label}</td>
              <td className="py-[5px]">
                {r.total > 0 && (
                  <div
                    className="flex items-center gap-[3px] w-full"
                    title={`${r.label}: ${r.played}/${r.total} played`}
                  >
                    {Array.from({ length: r.total }, (_, i) => (
                      <span
                        key={i}
                        style={{ backgroundColor: i < r.played ? r.color : '#e2e2e2' }}
                        className="h-[5px] flex-1 rounded-[1px]"
                      />
                    ))}
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="space-y-2 pt-1">
        {onOpenRules && (
          <button
            type="button"
            onClick={onOpenRules}
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#111] hover:text-[#00a800] bg-transparent border-0 p-0 cursor-pointer"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <polygon points="10 8 16 12 10 16 10 8" />
            </svg>
            Rules of Lisko
          </button>
        )}
        <p className="text-[11.5px] leading-snug text-[#444]">
          <strong className="font-bold text-[#111]">Tip:</strong> Use CTRL (or ⌘) and{' '}
          <span className="inline-flex items-center justify-center px-1 border border-[#999] rounded-[2px] text-[10px] leading-tight">
            −
          </span>{' '}
          to Zoom Out, if you need more space for cards and players.
        </p>
      </div>
    </div>
  );
}
