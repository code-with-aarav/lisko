import { useEffect, useState } from 'react';
import type { AuthUser, LeaderboardResponse } from '@lisko/shared';
import { readApiJson } from '../api';
import { Avatar } from './Avatar';

type Tab = 'players' | 'rivals' | 'clans';

interface LeaderboardModalProps {
  user: AuthUser | null;
  onUserChange: (user: AuthUser) => void;
  onSignIn: () => void;
  onClose: () => void;
}

const TH = 'px-2 py-1.5 text-right font-bold';
const TD = 'px-2 py-2 text-right tabular';

export function LeaderboardModal({ user, onUserChange, onSignIn, onClose }: LeaderboardModalProps) {
  const [tab, setTab] = useState<Tab>('players');
  const [board, setBoard] = useState<LeaderboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clan, setClan] = useState(user?.clan ?? '');
  const userId = user?.id;
  const userClan = user?.clan;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/v1/leaderboard');
        const data = await readApiJson<LeaderboardResponse & { message?: string }>(res);
        if (!res.ok) throw new Error(data.message ?? 'Could not load the leaderboard.');
        if (!cancelled) setBoard(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load the leaderboard.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, userClan]);

  const saveClan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch('/api/v1/auth/clan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clan: clan.trim() || null }),
      });
      const data = await readApiJson<{ user?: AuthUser; message?: string }>(res);
      if (!res.ok || !data.user) throw new Error(data.message ?? 'Could not save your clan.');
      onUserChange(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your clan.');
    }
  };

  const empty = <p className="text-[13px] text-[#b8b8b8]">No ranked games yet.</p>;

  return (
    <div className="fixed inset-0 z-90 bg-black/80 flex items-center justify-center p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Leaderboard"
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-[8px] border border-white/20 bg-[#151515] p-5 sm:p-6 space-y-4 shadow-2xl text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/12 pb-3">
          <h2 className="font-display text-xl uppercase">Leaderboard</h2>
          <button type="button" onClick={onClose} className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer">
            Close
          </button>
        </div>
        <p className="text-[12.5px] text-[#b8b8b8]">Finished games count when at least two players are signed in to different accounts.</p>

        {!user ? (
          <button type="button" onClick={onSignIn} className="rounded-[4px] bg-[#00a800] hover:bg-[#00c400] px-5 py-3 text-[13px] font-bold uppercase cursor-pointer">
            Sign in to see it
          </button>
        ) : (
          <>
            <div role="tablist" className="inline-flex rounded-[4px] bg-white/10 p-0.5 gap-0.5">
              {([['players', 'Players'], ['rivals', 'My rivals'], ['clans', 'Clans']] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`px-3 py-1.5 rounded-[3px] text-[12px] font-bold uppercase cursor-pointer ${tab === id ? 'bg-[#00a800] text-white' : 'text-[#c5c5c5] hover:text-white'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {error && <p role="alert" className="text-[12.5px] text-rose-300">{error}</p>}
            {!board && !error && <p className="text-[13px] text-[#b8b8b8]">Loading…</p>}

            {tab === 'clans' && (
              <form onSubmit={saveClan} className="flex flex-wrap items-center gap-2">
                <label htmlFor="clan-name" className="text-[13px] font-bold">Your clan</label>
                <input
                  id="clan-name"
                  value={clan}
                  onChange={(e) => setClan(e.target.value)}
                  maxLength={16}
                  placeholder="None"
                  className="flex-1 min-w-[140px] rounded-[4px] border border-white/30 bg-white/[0.06] px-3 py-2 text-[13px] focus:outline-none focus:border-[#00a800]"
                />
                <button type="submit" className="rounded-[4px] bg-white/10 hover:bg-[#00a800] px-3.5 py-2 text-[12px] font-bold uppercase cursor-pointer">Save</button>
                <p className="w-full text-[11.5px] text-[#9a9a9a]">Use the same clan name as your friends to add up your results.</p>
              </form>
            )}

            {board && (
              <div className="overflow-x-auto">
                {tab === 'players' &&
                  (board.players.length === 0 ? empty : (
                    <table className="w-full text-[13px]">
                      <thead className="text-[11px] uppercase text-[#9a9a9a]">
                        <tr><th className={TH}>#</th><th className={`${TH} text-left`}>Player</th><th className={TH}>Wins</th><th className={TH}>Games</th><th className={TH}>Points</th><th className={TH}>Best</th><th className={TH}>Exact</th></tr>
                      </thead>
                      <tbody>
                        {board.players.map((p, i) => (
                          <tr key={p.userId} className={`border-t border-white/10 ${p.userId === user.id ? 'bg-[#00a800]/15' : ''}`}>
                            <td className={TD}>{i + 1}</td>
                            <td className="px-2 py-2">
                              <span className="flex items-center gap-2">
                                <Avatar id={p.avatarId} size={24} />
                                <strong>{p.username}</strong>
                                {p.clan && <span className="text-[11px] text-[#ffe66d]">[{p.clan}]</span>}
                              </span>
                            </td>
                            <td className={`${TD} font-bold`}>{p.wins}</td><td className={TD}>{p.games}</td><td className={TD}>{p.totalScore}</td><td className={TD}>{p.bestScore}</td><td className={TD}>{p.exactPct}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ))}
                {tab === 'rivals' &&
                  (board.rivals.length === 0 ? empty : (
                    <table className="w-full text-[13px]">
                      <thead className="text-[11px] uppercase text-[#9a9a9a]">
                        <tr><th className={`${TH} text-left`}>Rival</th><th className={TH}>Games</th><th className={TH}>You ahead</th><th className={TH}>They ahead</th></tr>
                      </thead>
                      <tbody>
                        {board.rivals.map((r) => (
                          <tr key={r.userId} className="border-t border-white/10">
                            <td className="px-2 py-2"><span className="flex items-center gap-2"><Avatar id={r.avatarId} size={24} /><strong>{r.username}</strong></span></td>
                            <td className={TD}>{r.games}</td><td className={`${TD} text-[#8ef27b]`}>{r.ahead}</td><td className={`${TD} text-rose-300`}>{r.behind}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ))}
                {tab === 'clans' &&
                  (board.clans.length === 0 ? empty : (
                    <table className="w-full text-[13px]">
                      <thead className="text-[11px] uppercase text-[#9a9a9a]">
                        <tr><th className={TH}>#</th><th className={`${TH} text-left`}>Clan</th><th className={TH}>Players</th><th className={TH}>Wins</th><th className={TH}>Points</th></tr>
                      </thead>
                      <tbody>
                        {board.clans.map((c, i) => (
                          <tr key={c.clan} className="border-t border-white/10">
                            <td className={TD}>{i + 1}</td><td className="px-2 py-2 font-bold">{c.clan}</td><td className={TD}>{c.members}</td><td className={`${TD} font-bold`}>{c.wins}</td><td className={TD}>{c.totalScore}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
