import type { SanitizedGameState, StandingEntry } from '@lisko/shared';
import { Avatar } from './Avatar';

interface PodiumModalProps {
  game: SanitizedGameState;
  fallbackStandings: StandingEntry[];
  isHost: boolean;
  onLeave: () => void;
  onRematch: () => void;
}

export function PodiumModal({ game, fallbackStandings, isHost, onLeave, onRematch }: PodiumModalProps) {
  const podiumRows = (game.standings ?? fallbackStandings).map((row) => ({
    ...row,
    avatarId: game.players.find((pl) => pl.id === row.playerId)?.avatarId,
  }));

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-[8px] border border-white/20 bg-[#151515] p-6 space-y-5 shadow-2xl">
        <div className="text-center space-y-1">
          <div className="text-3xl">🏆</div>
          <h2 className="font-display text-2xl text-white uppercase">Match Complete</h2>
          {game.winningTeam && (
            <div
              className={`inline-block mt-1 px-3 py-1 rounded-[4px] font-display text-sm uppercase tracking-wide ${
                game.winningTeam === 'A'
                  ? 'bg-[#e99f00] text-black'
                  : game.winningTeam === 'B'
                    ? 'bg-purple-700 text-white'
                    : 'bg-white/15 text-white'
              }`}
            >
              {game.winningTeam === 'TIE' ? "It's a Tie!" : `Team ${game.winningTeam} Wins!`}
            </div>
          )}
          <p className="text-xs text-[#8a8a8a]">
            {game.teamScores
              ? `Team A: ${game.teamScores.A} pts · Team B: ${game.teamScores.B} pts`
              : 'Top 3 Podium & Final Standings'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center tabular items-end">
          {podiumRows.slice(0, 3).map((p, idx) => {
            const cls = idx === 0 ? 'podium-first py-5' : idx === 1 ? 'podium-second py-4' : 'podium-third py-3';
            return (
              <div key={p.playerId} className={`rounded-[6px] border px-2 flex flex-col items-center gap-1.5 ${cls}`}>
                <div className="text-xs font-bold text-white">#{p.rank}</div>
                <Avatar id={p.avatarId} size={idx === 0 ? 44 : 36} />
                <div className="font-bold text-sm text-white truncate max-w-full">{p.name}</div>
                <div className="text-lg font-extrabold text-white">{p.score}</div>
                <div className="text-[10px] text-white/75">{p.exactBids}/{game.roundNumber} exact</div>
              </div>
            );
          })}
        </div>

        {podiumRows.length > 3 && (
          <div className="space-y-1 text-xs tabular">
            {podiumRows.slice(3).map((p) => (
              <div key={p.playerId} className="flex justify-between items-center rounded bg-white/[0.04] px-3 py-1.5 text-[#d4d4d4]">
                <span className="flex items-center gap-2">
                  <Avatar id={p.avatarId} size={22} />#{p.rank} {p.name}
                </span>
                <span>
                  {p.score} pts ({p.exactBids}/{game.roundNumber} exact)
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onLeave}
            className="flex-1 rounded-[5px] border border-white/25 text-[#d4d4d4] hover:text-white py-2.5 text-sm font-bold uppercase cursor-pointer"
          >
            Leave
          </button>
          {isHost && (
            <button
              type="button"
              onClick={onRematch}
              className="flex-1 rounded-[5px] bg-[#00a800] hover:bg-[#00c400] text-white font-bold uppercase py-2.5 text-sm cursor-pointer"
            >
              Rematch
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
