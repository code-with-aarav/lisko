export function LobbyTabsContent({
  tab,
  onOpenRules,
}: {
  tab: 'tips' | 'challenges';
  onOpenRules: () => void;
}) {
  if (tab === 'tips') {
    return (
      <div className="max-w-[680px] space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-display text-[22px] sm:text-[26px] uppercase text-white flex items-center gap-2 leading-none">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            Tips
          </h2>
          <p className="text-[13.5px] text-[#9e9e9e]">Tips and tricks to help you become a better player.</p>
        </div>

        <div className="rounded-[5px] border border-white/15 bg-white/[0.02] p-4 space-y-1 text-[13.5px] text-[#b8b8b8] leading-relaxed">
          <div className="font-bold text-[#e5e5e5]">New to the game?</div>
          <p>
            Then you might also wanna check out the{' '}
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center gap-1 text-white font-bold underline underline-offset-4 hover:text-[#00c400] bg-transparent border-0 p-0 cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <circle cx="12" cy="12" r="10" />
                <polygon points="10 8 16 12 10 16 10 8" />
              </svg>
              Rules of Lisko
            </button>{' '}
            – learn the essentials in 2 minutes.
          </p>
        </div>

        <ul className="list-[square] pl-6 space-y-5 text-[14px] text-[#e5e5e5] marker:text-white leading-relaxed">
          <li>
            <div className="font-bold text-white">Knowledge is power</div>
            <p className="text-[#c5c5c5]">
              Pay attention to the colors your opponents are playing as &ldquo;following&rdquo; players. Example: If a pile starts with yellow – which forces other players to play yellow too, if they can – and following players play red, this means they don&rsquo;t have yellow.
            </p>
          </li>
          <li>
            <div className="font-bold text-white">Baiting out cards</div>
            <p className="text-[#c5c5c5]">
              If you have low trump color cards, you might wanna use them to bait other players&rsquo; trump color cards to increase your own chances of winning with other cards. High trump color cards on the other hand are likely to provoke Dragons.
            </p>
          </li>
          <li>
            <div className="font-bold text-white">Win early or late?</div>
            <p className="text-[#c5c5c5]">
              If you have guessed to win less than other players, it is best to try win piles (tricks) as early as possible. This will pressure other players (with higher guesses) to win.
            </p>
          </li>
          <li>
            <div className="font-bold text-white">Eliminate minority colors</div>
            <p className="text-[#c5c5c5]">
              Example: If the trump color is yellow, try playing colors which you have the least of so you can play trump cards or specials freely later.
            </p>
          </li>
          <li>
            <div className="font-bold text-white">Win tricks as the last player</div>
            <p className="text-[#c5c5c5]">
              In games with 3+ players, try winning a pile as the last player when possible so nobody can steal it with a Dragon or Raccoon.
            </p>
          </li>
        </ul>
      </div>
    );
  }

  return (
    <div className="max-w-[680px] space-y-5">
      <div className="space-y-1.5">
        <h2 className="font-display text-[22px] sm:text-[26px] uppercase text-white flex items-center gap-2 leading-none">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          Room Challenges
        </h2>
        <p className="text-[13.5px] text-[#9e9e9e]">All challenges can be completed once per player, per game.</p>
      </div>

      <div className="rounded-[5px] border border-white/15 divide-y divide-white/12 overflow-hidden bg-white/[0.02]">
        {[
          { name: 'Highlander', points: '+20 points', desc: 'Win a trick with a 1 (can be trump)' },
          { name: 'Saboteur', points: '+30 points', desc: 'Be the only winner in a single round (3+ players only)' },
          { name: 'Kidnapper', points: '+20 points', desc: 'Using a Raccoon, steal a card that hatched from an Egg or Golden Egg and win the trick' },
          { name: 'Balls of Steel', points: '+50 points', desc: 'Guess 5 or more tricks and be correct in a single round' },
          { name: 'Relentless', points: '+50 points', desc: 'Guess correctly 5 times in a row' },
        ].map((c) => (
          <div key={c.name} className="px-5 py-4 space-y-1">
            <div className="flex flex-wrap items-baseline gap-2 text-[14.5px]">
              <span className="font-bold text-white">{c.name}</span>
              <span className="text-[#8a8a8a] text-[13.5px]">{c.points}</span>
            </div>
            <p className="text-[13.5px] text-[#c5c5c5] leading-snug">{c.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
