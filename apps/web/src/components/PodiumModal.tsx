import { useState } from 'react';
import { computeSuperlatives, normalizeTableOptions, type SanitizedGameState, type StandingEntry } from '@lisko/shared';
import { recapText, shareRecapImage, type PodiumRecap } from '../podiumShare';
import { Avatar } from './Avatar';
import { formatDuration } from './Stopwatch';

interface PodiumModalProps {
  game: SanitizedGameState;
  fallbackStandings: StandingEntry[];
  isHost: boolean;
  onLeave: () => void;
  onRematch: () => void;
  onToast?: (msg: string) => void;
}

const AWARD_ICONS = { sharpest_eye: '🎯', agent_of_chaos: '🌪️', risk_taker: '🎲', unluckiest: '🍀' } as const;

export function PodiumModal({ game, fallbackStandings, isHost, onLeave, onRematch, onToast }: PodiumModalProps) {
  const [sharing, setSharing] = useState(false);
  const awards = computeSuperlatives(game.players);
  const podiumRows = (game.standings ?? fallbackStandings).map((row) => ({
    ...row,
    avatarId: game.players.find((pl) => pl.id === row.playerId)?.avatarId,
  }));

  const showTime = normalizeTableOptions(game.settings.tableOptions).stopwatch && game.startedAt !== undefined && game.endedAt !== undefined;
  const recap: PodiumRecap = {
    heading: game.winningTeam
      ? game.winningTeam === 'TIE' ? 'Teams tied' : `Team ${game.winningTeam} wins`
      : `${podiumRows.filter((r) => r.rank === 1).map((r) => r.name).join(' & ')} won`,
    rows: podiumRows,
    rounds: game.roundNumber,
    duration: showTime ? formatDuration(game.endedAt! - game.startedAt!) : null,
    awards,
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(recapText(recap));
      onToast?.('Recap copied. Paste it into your group chat.');
    } catch {
      onToast?.('Could not copy the recap.');
    }
  };
  const shareImage = async () => {
    setSharing(true);
    const result = await shareRecapImage(recap).catch(() => 'failed' as const);
    setSharing(false);
    if (result === 'downloaded') onToast?.('Image saved to your downloads.');
    if (result === 'failed') onToast?.('Could not make the image.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
      <div className="w-full max-w-lg max-h-[94vh] overflow-y-auto rounded-[8px] border border-white/20 bg-[#151515] p-6 space-y-5 shadow-2xl">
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
            {recap.duration && ` · ⏱ ${recap.duration}`}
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

        {awards.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {awards.map((a) => (
              <div key={a.id} className="flex items-center gap-2.5 rounded-[5px] border border-[#ffdd00]/40 bg-[#ffdd00]/10 px-3 py-2">
                <span className="text-xl" aria-hidden="true">{AWARD_ICONS[a.id]}</span>
                <div className="min-w-0 text-[12px]">
                  <div className="font-bold uppercase text-[#ffe66d]">{a.title}</div>
                  <div className="text-white truncate">{a.names.join(' & ')}</div>
                  <div className="text-white/70">{a.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 text-[12.5px]">
          <button type="button" onClick={copyText} className="flex-1 rounded-[5px] bg-white/10 hover:bg-white/20 text-white font-bold py-2 cursor-pointer">
            Copy recap
          </button>
          <button type="button" onClick={shareImage} disabled={sharing} className="flex-1 rounded-[5px] bg-white/10 hover:bg-white/20 text-white font-bold py-2 cursor-pointer disabled:opacity-50">
            Share image
          </button>
        </div>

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
