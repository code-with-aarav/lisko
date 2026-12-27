import { CHALLENGE_META, CHAOS_TWISTS, type SanitizedGameState, type SanitizedPlayer } from '@lisko/shared';
import { Avatar } from './Avatar';
import { exactStreak } from './playerStatus';

interface RoundScoringModalProps {
  game: SanitizedGameState;
  standings: Array<SanitizedPlayer & { exactBids: number; rank: number }>;
  me: SanitizedPlayer | null;
  isHost: boolean;
  onNextRound: () => void;
}

const QUIPS = {
  exact: ['Read them like a book.', 'All according to plan.', 'Are you counting cards?', 'Too easy.', 'The lizards bow to you.'],
  close: ['One trick away. Ouch.', 'So close it hurts.', 'Blame the last card.', 'Nearly a genius.'],
  far: ['That was a guess, technically.', 'The lizards are laughing.', 'Bold. Wrong, but bold.', 'We do not talk about this round.'],
};

/** Places gained (+) or lost (-) this round. */
function rankChange(p: SanitizedPlayer, players: SanitizedPlayer[]): number {
  const before = (x: SanitizedPlayer) => x.roundScores.at(-2)?.cumulative ?? 0;
  const place = (score: (x: SanitizedPlayer) => number) => players.filter((x) => score(x) > score(p)).length;
  return place(before) - place((x) => x.score);
}

export function RoundScoringModal({ game, standings, me, isHost, onNextRound }: RoundScoringModalProps) {
  // Eliminated Battle Royale players have no entry for the current round.
  const roundOf = (p: SanitizedPlayer | null) => p?.roundScores.find((r) => r.roundNumber === game.roundNumber) ?? null;
  const mine = roundOf(me);
  const exact = Boolean(mine && mine.delta > 0);
  const pointsEnabled = game.settings.specialRules?.pointsForChallenges ?? true;
  const battleRoyale = game.settings.specialRules?.battleRoyale ?? false;
  const quips = exact ? QUIPS.exact : Math.abs((mine?.bid ?? 0) - (mine?.tricksWon ?? 0)) === 1 ? QUIPS.close : QUIPS.far;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-ink/70">
      <div className={`lisko-results w-full max-w-md max-h-[94vh] overflow-y-auto  border-2 bg-white shadow-2xl ${
        !mine ? 'border-ink' : exact ? 'border-ink' : 'border-ink'
      }`}>
        <div className={`px-5 pt-5 pb-4 text-center space-y-1.5 ${!mine ? '' : exact ? 'lisko-results-hit' : 'lisko-results-miss'}`}>
          <h2 className="font-display text-[22px] leading-none text-ink ">
            Round {game.roundNumber} {!mine ? 'Results' : exact ? 'Nailed!' : 'Missed!'}
          </h2>
          {mine ? (
            <>
              <div className={`lisko-results-delta font-display text-[54px] leading-none tabular ${exact ? 'text-ink' : 'text-ink'}`}>
                {mine.delta > 0 ? `+${mine.delta}` : mine.delta}
              </div>
              <p className="text-[12.5px] text-ink/90 tabular">
                You guessed {mine.bid} and won {mine.tricksWon}. <em>{quips[game.roundNumber % quips.length]}</em>
              </p>
            </>
          ) : (
            <p className="text-xs text-ink/85">{me ? 'You are eliminated and watching.' : 'You are watching this game.'}</p>
          )}
          {game.chaosTwist && (
            <p className="inline-block rounded-full bg-ink/70 px-2.5 py-1 text-[11px] font-bold text-ink">
              {CHAOS_TWISTS[game.chaosTwist].icon} {CHAOS_TWISTS[game.chaosTwist].name}
            </p>
          )}
        </div>

        <div className="p-4 space-y-3">
          <div className="space-y-1.5 text-sm tabular">
            {standings.map((p, i) => {
              const last = roundOf(p);
              const change = battleRoyale ? 0 : rankChange(p, game.players);
              const streak = exactStreak(p.roundScores);
              return (
                <div
                  key={p.id}
                  style={{ animationDelay: `${150 + i * 110}ms` }}
                  className={`lisko-results-row flex items-center gap-2.5  border px-3 py-2 ${
                    p.id === me?.id ? 'border-ink bg-ink/5' : 'border-ink bg-ink/5'
                  }`}
                >
                  <span className="w-5 text-center font-display text-[15px] text-ink/80">{p.rank}</span>
                  <Avatar id={p.avatarId} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-bold text-ink">
                      <span className="truncate">{p.name}</span>
                      {streak >= 2 && <span className="text-[11px] shrink-0" title={`${streak} exact guesses in a row`}>🔥{streak}</span>}
                      {change !== 0 && (
                        <span className={`text-[11px] shrink-0 ${change > 0 ? 'text-ink' : 'text-ink'}`}>
                          {change > 0 ? '▲' : '▼'}
                          {Math.abs(change)}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-ink/70">{last ? `Won ${last.tricksWon} / Guess ${last.bid}` : 'Eliminated'}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-[17px] leading-tight text-ink">{p.score}</div>
                    <div className={`text-[11.5px] font-bold ${last && last.delta > 0 ? 'text-ink' : 'text-ink'}`}>
                      {last ? (last.delta >= 0 ? `+${last.delta}` : last.delta) : 0}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {game.lastChallengeAwards.length > 0 && (
            <div className=" border border-ink bg-[#ffdd00]/15 px-3 py-2 text-xs space-y-1">
              <div className="font-bold text-ink">🏅 Challenges Completed</div>
              {game.lastChallengeAwards.map((a, i) => (
                <div key={`${a.playerId}-${a.challengeId}-${i}`} className="text-ink/90">
                  <strong>{game.players.find((pl) => pl.id === a.playerId)?.name ?? 'Player'}</strong> — {CHALLENGE_META[a.challengeId].name}{' '}
                  {pointsEnabled && a.points > 0 ? `(+${a.points} pts)` : '(no points)'}
                </div>
              ))}
            </div>
          )}

          {game.suddenDeath && (
            <div className=" border border-ink bg-hot/20 px-3 py-1.5 text-center text-xs font-bold text-ink">
              Sudden Death — eliminated players revived with 1 life!
            </div>
          )}

          {isHost ? (
            <button
              type="button"
              onClick={onNextRound}
              className="w-full bg-hot text-ink hover:bg-hot font-display py-3 text-[15px] cursor-pointer transition-transform active:scale-[0.98]"
            >
              Start Round {game.roundNumber + 1}
            </button>
          ) : (
            <p className="text-center text-xs text-ink/85">Waiting for host to start Round {game.roundNumber + 1}…</p>
          )}
        </div>
      </div>
    </div>
  );
}
