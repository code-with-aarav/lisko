import { CHALLENGE_META, type SanitizedGameState, type SanitizedPlayer } from '@lisko/shared';
import { Avatar } from './Avatar';

interface RoundScoringModalProps {
  game: SanitizedGameState;
  standings: Array<SanitizedPlayer & { exactBids: number; rank: number }>;
  me: SanitizedPlayer | null;
  isHost: boolean;
  onNextRound: () => void;
}

export function RoundScoringModal({ game, standings, me, isHost, onNextRound }: RoundScoringModalProps) {
  // Eliminated Battle Royale players have no entry for the current round.
  const roundOf = (p: SanitizedPlayer | null) => p?.roundScores.find((r) => r.roundNumber === game.roundNumber) ?? null;
  const myLastRound = roundOf(me);
  const sittingOut = Boolean(me && !myLastRound);
  const myHitLastRound = Boolean(myLastRound && myLastRound.delta > 0);
  const pointsEnabled = game.settings.specialRules?.pointsForChallenges ?? true;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        myHitLastRound ? 'bg-[#00a800]/90' : 'bg-[#f20601]/90'
      }`}
    >
      <div className="w-full max-w-md rounded-[8px] border border-white/25 bg-black/65 backdrop-blur-sm p-5 space-y-4 shadow-2xl">
        <div className="space-y-1 text-center">
          <h2 className="font-display text-xl text-white uppercase">
            Round {game.roundNumber} {sittingOut ? 'Results' : myHitLastRound ? 'Nailed!' : 'Missed!'}
          </h2>
          <p className="text-xs text-white/85 tabular">
            {sittingOut ? (
              'You are eliminated and watching.'
            ) : (
              <>
                You guessed {myLastRound?.bid ?? 0} and won {myLastRound?.tricksWon ?? 0} (
                {myLastRound ? (myLastRound.delta >= 0 ? `+${myLastRound.delta}` : myLastRound.delta) : 0} pts)
              </>
            )}
          </p>
        </div>

        <div className="space-y-2 text-sm tabular">
          {standings.map((p) => {
            const last = roundOf(p);
            const hit = last && last.delta > 0;
            return (
              <div key={p.id} className="flex items-center justify-between rounded-[6px] border border-white/15 bg-black/45 px-3 py-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar id={p.avatarId} size={28} />
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{p.name}</div>
                    <div className="text-[11px] text-white/70">
                      {last ? `Won ${last.tricksWon} / Guess ${last.bid}` : 'Eliminated'}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-bold ${hit ? 'text-[#8ef27b]' : 'text-rose-200'}`}>
                    {last ? (last.delta >= 0 ? `+${last.delta}` : last.delta) : 0}
                  </div>
                  <div className="text-[11px] text-white/80">Total: {p.score}</div>
                </div>
              </div>
            );
          })}
        </div>

        {game.lastChallengeAwards.length > 0 && (
          <div className="rounded-[5px] border border-[#ffdd00]/50 bg-[#ffdd00]/15 px-3 py-2 text-xs space-y-1">
            <div className="font-bold uppercase text-[#ffe66d]">Challenges Completed</div>
            {game.lastChallengeAwards.map((a, i) => {
              const who = game.players.find((pl) => pl.id === a.playerId)?.name ?? 'Player';
              return (
                <div key={`${a.playerId}-${a.challengeId}-${i}`} className="text-white/90">
                  <strong>{who}</strong> — {CHALLENGE_META[a.challengeId].name}{' '}
                  {pointsEnabled && a.points > 0 ? `(+${a.points} pts)` : '(no points)'}
                </div>
              );
            })}
          </div>
        )}

        {game.suddenDeath && (
          <div className="rounded-[5px] border border-[#f20601] bg-[#f20601]/30 px-3 py-1.5 text-center text-xs font-bold uppercase text-white">
            Sudden Death — eliminated players revived with 1 life!
          </div>
        )}

        {isHost ? (
          <button
            type="button"
            onClick={onNextRound}
            className="w-full rounded-[5px] bg-white text-black hover:bg-white/90 font-bold uppercase py-2.5 text-sm cursor-pointer"
          >
            Start Round {game.roundNumber + 1}
          </button>
        ) : (
          <p className="text-center text-xs text-white/85">Waiting for host to start Round {game.roundNumber + 1}…</p>
        )}
      </div>
    </div>
  );
}
