import { SPECIAL_CARD_META, type SpecialCardId } from '@lisko/shared';
import { CardView } from './CardView';

/** Display order matching the site showcase + remaining 4 locked special cards. */
const SHOWCASE_ORDER: SpecialCardId[] = [
  'hedgehog',
  'crocodile',
  'iguana',
  'chameleon',
  'egg',
  'golden_egg',
  'lizard_wizard',
  'squirrel',
  'raccoon',
  't_rex',
  'copycat',
  'golden_retriever',
  'unicorn',
  'blizzard',
  'salamander',
  'armadillo',
  'komodo_dragon',
  'anaconda',
];

const FEATURES = [
  {
    title: 'PLAY WITH FRIENDS',
    body: 'Play with 2 to 6 players in private rooms using a 6-letter room code.',
    icon: (
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 .01M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    ),
  },
  {
    title: 'CARD REACTIONS',
    body: 'React to wild plays right on the pile during matches with quick emoji bursts.',
    icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
  },
  {
    title: 'SPECIAL CARDS',
    body: 'Bring chaos and betrayal with 18 optional special cards, from Raccoon steals to Salamander voids.',
    icon: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />,
  },
  {
    title: 'CUSTOM DECKS',
    body: '52 numbered cards stay locked ON. Toggle Dragons, Snakes, and every special card with custom counts.',
    icon: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="13" x2="16" y2="13" />
        <line x1="8" y1="17" x2="13" y2="17" />
      </>
    ),
  },
  {
    title: 'EXACT SCORING',
    body: 'Hit your exact guess for +20 plus 10 per trick won. Miss and lose 10 per trick you were off.',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <polyline points="9 12 11 14 15 10" />
      </>
    ),
  },
  {
    title: 'RECONNECT',
    body: 'Bad connection? Refresh or rejoin seamlessly right back into your seat, hand, and active turn.',
    icon: (
      <>
        <polyline points="23 4 23 10 17 10" />
        <polyline points="1 20 1 14 7 14" />
        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
      </>
    ),
  },
  {
    title: 'RANDOM TRUMP',
    body: 'Fresh random trump color every round with Classic Hook Rule guessing (exempt in Round 1).',
    icon: (
      <>
        <circle cx="12" cy="8" r="6" />
        <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
      </>
    ),
  },
  {
    title: 'PRIVATE BY DESIGN',
    body: '6-letter room codes only — zero public room listing and server-hidden opponent hands.',
    icon: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="8.5" cy="7" r="4" />
        <line x1="20" y1="8" x2="20" y2="14" />
        <line x1="23" y1="11" x2="17" y2="11" />
      </>
    ),
  },
  {
    title: 'DARK MODE UI',
    body: 'High-contrast dark interface with colorblind-friendly suit shapes and optional text labels.',
    icon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
  },
];

interface HomeSectionsProps {
  colorblindMode: boolean;
  onCreateRoom: () => void;
}

export function HomeSections({ colorblindMode, onCreateRoom }: HomeSectionsProps) {
  return (
    <div className="space-y-24 sm:space-y-28 pb-24">
      {/* SECTION 2: Game preview + pitch */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] items-center gap-10 lg:gap-14">
        {/* Original UI preview card (no external screenshot copied) */}
        <div className="rounded-[12px] overflow-hidden bg-white text-[#1a1a1a] shadow-[0_20px_50px_rgba(0,0,0,0.55)] border border-[#2a2a2a] aspect-[16/10] grid grid-cols-[31%_69%] select-none text-[9px] sm:text-[10px]">
          {/* Left mock sidebar */}
          <div className="border-r border-[#e5e5e5] flex flex-col justify-between p-2.5 bg-[#fafafa]">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[8px] sm:text-[9px] font-bold tracking-wide text-[#555]">
                <span>ROUND 2 / 10</span>
                <span className="text-[#00a800]">LIVE</span>
              </div>
              {[
                { name: 'You', sub: 'Guessed 2 · Won 0', score: '+30', active: true },
                { name: 'Aarav', sub: 'Guessed 1 · Won 1', score: '-10', active: false },
                { name: 'Maya', sub: 'Guessed 0 · Won 0', score: '+20', active: false },
              ].map((pl) => (
                <div
                  key={pl.name}
                  className={`rounded border px-1.5 py-1 flex items-center justify-between gap-1 ${
                    pl.active ? 'border-[#00a800] bg-[#f1fde9]' : 'border-[#e0e0e0] bg-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">{pl.name}</div>
                    <div className="text-[7px] sm:text-[8px] text-[#666] truncate">{pl.sub}</div>
                  </div>
                  <div className="text-[8px] font-bold tabular shrink-0">{pl.score}</div>
                </div>
              ))}
            </div>
            <div className="space-y-1">
              <div className="h-1.5 w-3/4 bg-[#e4e4e4] rounded" />
              <div className="h-1.5 w-2/3 bg-[#e4e4e4] rounded" />
              <div className="mt-1.5 rounded bg-[#1a1a1a] text-white text-[7px] font-bold text-center py-0.5">
                PRIVATE ROOM
              </div>
            </div>
          </div>

          {/* Right mock table */}
          <div className="p-3 flex flex-col justify-between bg-white">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <div className="text-[8px] font-bold tracking-wider uppercase text-[#666]">The Pile</div>
                <div className="flex gap-2">
                  <div className="w-11 h-16 sm:w-14 sm:h-20 rounded border border-[#f1a0a0] bg-[#d93d3d] text-white p-1 flex flex-col justify-between shadow-sm">
                    <span className="font-bold text-[10px]">6</span>
                    <span className="self-center text-sm">♦</span>
                  </div>
                  <div className="w-11 h-16 sm:w-14 sm:h-20 rounded border border-[#c4b5fd] bg-[#2b2038] text-[#e9d5ff] p-1 flex flex-col justify-between shadow-sm">
                    <span className="font-bold text-[7px]">Snake</span>
                    <span className="self-center text-sm">〜</span>
                  </div>
                </div>
              </div>
              <div className="text-right space-y-1.5">
                <div className="text-[8px] font-bold tracking-wider uppercase text-[#666]">Trump</div>
                <div className="w-11 h-16 sm:w-14 sm:h-20 rounded border border-[#7ee66a] bg-[#00a800] text-white p-1 flex flex-col items-center justify-center shadow-sm">
                  <span className="text-sm font-bold">⬡</span>
                  <span className="text-[7px] font-bold uppercase">Green</span>
                </div>
              </div>
            </div>

            <div className="flex items-end justify-between gap-2 pt-2">
              <div className="space-y-1">
                <div className="inline-block bg-[#00a800] text-white font-bold text-[8px] px-2 py-0.5 rounded-[2px]">
                  Your turn to play a card.
                </div>
                <div className="text-[7px] font-bold uppercase text-[#666]">Your Hand (1)</div>
                <div className="w-10 h-14 sm:w-12 sm:h-16 rounded border border-[#ffe985] bg-[#f4d348] text-[#3b2f05] p-1 flex flex-col justify-between shadow">
                  <span className="font-bold text-[9px]">7</span>
                  <span className="self-center text-xs">✦</span>
                </div>
              </div>
              <div className="text-right text-[7px] text-[#777] space-y-1">
                <div className="font-bold text-[#333] uppercase">Room Status</div>
                <div>Random trump · No hook in R1</div>
                <div className="rounded bg-[#151515] text-white font-bold px-2 py-1 inline-block">
                  18 Specials Ready
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right pitch copy */}
        <div className="space-y-5">
          <h2 className="font-display text-[28px] sm:text-[36px] leading-[1.14] text-white uppercase tracking-[0.4px]">
            A GAME WHERE BEING RIGHT
            <br />
            ACTUALLY MATTERS
          </h2>
          <div className="space-y-4 text-[15px] leading-[1.65] text-[#d4d4d4]">
            <p>
              In Lisko, you are not the only one who wants to win piles exactly as many times as they predicted. Earn points by guessing correctly, and stay sharp every round!
            </p>
            <p>
              Mess with other players&apos; predictions by stealing their cards with{' '}
              <strong className="text-white">Raccoons</strong>, transforming their Dragons into Snakes with{' '}
              <strong className="text-white">Lizard Wizards</strong>, or ambushing their cards with{' '}
              <strong className="text-white">Crocodiles</strong>!
            </p>
            <p>But beware, some can even backfire!</p>
          </div>
          <button
            type="button"
            onClick={onCreateRoom}
            className="inline-flex items-center gap-2 px-[22px] py-[13px] text-[14px] font-bold tracking-[0.4px] rounded-[5px] uppercase bg-[#00a800] hover:bg-[#00c400] text-white cursor-pointer transition-colors"
          >
            CREATE A ROOM
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </div>
      </section>

      {/* SECTION 3: LEARN IN 2 MINUTES */}
      <section id="learn" className="scroll-mt-10 space-y-6">
        <div className="flex items-center gap-2.5">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white shrink-0">
            <circle cx="12" cy="12" r="10" />
            <polygon points="10 8 16 12 10 16 10 8" fill="currentColor" />
          </svg>
          <h2 className="font-display text-[26px] sm:text-[32px] text-white uppercase tracking-[0.4px]">
            LEARN IN 2 MINUTES
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="aspect-video rounded-[4px] border border-white/80 bg-black overflow-hidden">
            <iframe
              className="w-full h-full"
              src="https://www.youtube.com/embed/QE1kOM_m-gc"
              title="Lisko in 2 minutes (or less)"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>

          <div className="aspect-video rounded-[4px] border border-white/80 bg-black overflow-hidden">
            <iframe
              className="w-full h-full"
              src="https://www.youtube.com/embed/2Q2xjB7o5ak"
              title="Lisko Walkthrough / Gameplay"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* SECTION 4: 3×3 FEATURES GRID */}
      <section className="space-y-8">
        <h2 className="font-display text-[26px] sm:text-[32px] text-white uppercase tracking-[0.4px]">
          FEATURES
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
          {FEATURES.map((f) => (
            <div key={f.title} className="space-y-3">
              <div className="w-12 h-12 rounded-[6px] bg-[#1c1c1c] flex items-center justify-center text-[#00a800]">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {f.icon}
                </svg>
              </div>
              <h3 className="font-display text-[17px] text-white uppercase tracking-[0.4px]">{f.title}</h3>
              <p className="text-[14.5px] leading-[1.6] text-[#c7c7c7]">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: SPECIAL CARDS (18) — Compact card grid */}
      <section id="special-cards" className="scroll-mt-10 space-y-6">
        <h2 className="font-display text-[26px] sm:text-[32px] text-white uppercase tracking-[0.4px]">
          SPECIAL CARDS
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-9 gap-x-3.5 gap-y-7">
          {SHOWCASE_ORDER.map((id) => {
            const meta = SPECIAL_CARD_META[id];
            return (
              <div key={id} className="space-y-2">
                <CardView
                  card={{ id: `showcase-${id}`, kind: 'special', specialId: id }}
                  fluid
                  colorblindMode={colorblindMode}
                />
                <div className="space-y-1">
                  <h3 className="text-[12.5px] font-bold text-white leading-tight">{meta.name}</h3>
                  <p className="text-[11px] leading-[1.4] text-[#b5b5b5]">{meta.summary}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 7: ABOUT */}
      <section id="about" className="scroll-mt-10 border-t border-[#262626] pt-14 space-y-5">
        <h2 className="font-display text-[26px] sm:text-[32px] text-white uppercase tracking-[0.4px]">
          ABOUT
        </h2>
        <div className="space-y-3 text-[15px] leading-[1.65] text-[#d4d4d4] max-w-[680px]">
          <p>
            <strong className="text-white">Lisko</strong> (Finnish for &quot;Lizard&quot;) is a private, invite-only online card game for 2 to 6 players built for friends.
          </p>
          <p className="text-[#b0b0b0]">
            Rooms use 6-letter private room codes — no public room directory, and an authoritative server game engine keeps every player&apos;s hand, deck order, and hidden cards strictly private.
          </p>
          <p className="text-[13px] text-[#8a8a8a] pt-2">
            10 rounds · Random trump each round · 60-card default deck (102 with all 18 special cards enabled).
          </p>
        </div>
      </section>
    </div>
  );
}
