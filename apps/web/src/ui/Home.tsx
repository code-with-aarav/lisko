import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { AvatarId, Card } from '@lisko/shared';
import { Avatar } from '../components/Avatar';
import { CardView } from '../components/CardView';
import { CrewImage, useCrew } from '../crew/CrewContext';
import type { CrewMember, CrewPhoto } from '../crew/vault';

export type HomePage = 'learn' | 'leaderboard' | 'preferences' | 'account';
type Scene = 'lisko' | 'friends' | 'proof' | 'try' | 'menu';

const SCENE_LABEL: Record<Scene, string> = { lisko: 'Lisko', friends: 'Friends', proof: 'Proof', try: 'Try it', menu: 'Menu' };
const WIPE_COLORS = ['#FF2B1C', '#FFE600', '#45BEFF', '#3DDC68', '#FF4FA0'];
const BANGS = ['DHISHOOM!', 'THAAK!', 'DHADAAM!', 'PHATAAK!', 'BOOM!', 'ARRE!'];
const ANIMALS: AvatarId[] = ['chameleon', 'raccoon', 'unicorn', 'wizard', 'squirrel', 'trex', 'copycat', 'retriever', 'iguana', 'crocodile'];

const num = (id: string, color: Card['color'], value: number): Card => ({ id, kind: 'number', color, value });
const DRAGON: Card = { id: 'try-dragon', kind: 'dragon' };
const SNAKE: Card = { id: 'try-snake', kind: 'snake' };
const DEALS: Array<{ cards: Card[]; wins: number[]; why: string }> = [
  { cards: [num('a1', 'green', 9), num('a2', 'yellow', 4), DRAGON, num('a3', 'red', 12), SNAKE], wins: [0, 2, 3], why: 'The Dragon, green 9 and red 12 all won.' },
  { cards: [num('b1', 'red', 5), num('b2', 'blue', 2), SNAKE, num('b3', 'yellow', 6), num('b4', 'yellow', 3)], wins: [], why: 'Nothing here wins, and calling zero pays 20.' },
  { cards: [num('c1', 'blue', 13), num('c2', 'red', 3), num('c3', 'green', 2), num('c4', 'yellow', 1), DRAGON], wins: [0, 4], why: 'The Dragon and blue 13 won. Someone had a bigger green.' },
];

interface Burst {
  id: number;
  x: number;
  y: number;
  word: string;
  color: string;
}

type Point = { clientX: number; clientY: number };

export interface HomeProps {
  avatarId: AvatarId;
  colorblindMode: boolean;
  signedInAs: string | null;
  rejoinRoomCode: string | null;
  onRejoin: () => void;
  onDismissRejoin: () => void;
  onPickAvatar: (id: AvatarId) => void;
  onPlay: () => void;
  onOpen: (page: HomePage) => void;
  onLogout: () => void;
}

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-calm');

export function Home(props: HomeProps) {
  const { crew, lock } = useCrew();
  const friends = useMemo(() => crew?.members ?? [], [crew]);
  const scenes: Scene[] = crew ? ['lisko', 'friends', 'proof', 'try', 'menu'] : ['lisko', 'try', 'menu'];
  const [scene, setScene] = useState<Scene>('lisko');
  const [wipe, setWipe] = useState(0);
  const [friend, setFriend] = useState(0);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const go = useCallback(
    (next: Scene) => {
      if (isCalm()) return setScene(next);
      setWipe((n) => n + 1);
      later(() => setScene(next), 250);
    },
    [later]
  );

  const bang = useCallback(
    (at: Point, word: string, color: string) => {
      if (isCalm()) return;
      const id = Date.now() + Math.random();
      setBursts((list) => [...list, { id, x: at.clientX, y: at.clientY, word, color }]);
      later(() => setBursts((list) => list.filter((b) => b.id !== id)), 900);
    },
    [later]
  );

  const selectFriend = useCallback(
    (index: number, at: Point) => {
      const who = friends[index];
      if (!who) return;
      setFriend(index);
      bang(at, who.word, who.color);
    },
    [friends, bang]
  );

  const current = friends[friend];

  return (
    <main className="relative h-[100dvh] min-h-[560px] overflow-hidden bg-white text-ink select-none">
      {scene === 'lisko' && (
        <Welcome
          friends={friends}
          onMeet={(i, at) => {
            selectFriend(i, at);
            later(() => go('friends'), 260);
          }}
          onPlay={props.onPlay}
          rejoinRoomCode={props.rejoinRoomCode}
          onRejoin={props.onRejoin}
          onDismissRejoin={props.onDismissRejoin}
          onBang={(at) => bang(at, BANGS[Math.floor(Math.random() * BANGS.length)]!, '#FFE600')}
        />
      )}
      {scene === 'friends' && current && (
        <Friends friends={friends} index={friend} picked={props.avatarId === current.id} onPick={() => props.onPickAvatar(current.id)} onSelect={selectFriend} />
      )}
      {scene === 'proof' && crew && <Proof memories={crew.memories} />}
      {scene === 'try' && <TryIt colorblindMode={props.colorblindMode} />}
      {scene === 'menu' && (
        <Menu friends={friends} signedInAs={props.signedInAs} onPlay={props.onPlay} onOpen={props.onOpen} onLogout={props.onLogout} onLock={crew ? lock : undefined} />
      )}

      <nav aria-label="Main" className="absolute z-30 top-0 right-0 max-sm:left-0 flex bg-ink">
        {scenes.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => s !== scene && go(s)}
            aria-current={s === scene ? 'page' : undefined}
            className={`flex-1 sm:flex-none min-h-[52px] px-2 sm:px-5 border-0 text-[15px] sm:text-[17px] font-black cursor-pointer transition-[font-stretch] duration-500 ${
              s === scene ? 'bg-sun text-ink [font-stretch:125%]' : 'bg-ink text-white [font-stretch:70%] hover:[font-stretch:110%]'
            }`}
          >
            {SCENE_LABEL[s]}
          </button>
        ))}
      </nav>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
        {bursts.map((b) => (
          <span
            key={b.id}
            className="absolute whitespace-nowrap border-[5px] border-ink px-3 py-1 text-[clamp(28px,5vw,64px)] font-black leading-none"
            style={{ left: b.x, top: b.y, background: b.color, animation: 'lkBurst 0.9s cubic-bezier(.2,.9,.2,1) both', fontStretch: '70%' }}
          >
            {b.word}
          </span>
        ))}
      </div>
      {wipe > 0 && (
        <div key={wipe} aria-hidden="true" className="pointer-events-none absolute z-50 flex flex-col -rotate-6" style={{ inset: '-10% -16%' }}>
          {WIPE_COLORS.map((c, i) => (
            <div
              key={c}
              className="flex-1 border-y-[5px] border-ink"
              style={{ background: c, animation: `lkWipe 0.62s cubic-bezier(.7,0,.3,1) ${i * 28}ms both`, animationDirection: i % 2 ? 'reverse' : 'normal' }}
            />
          ))}
        </div>
      )}
    </main>
  );
}

function Cut({ photo, className = '', style }: { photo: CrewPhoto; className?: string; style?: CSSProperties }) {
  return <CrewImage photo={photo} alt="" eager className={`block pointer-events-none max-w-none ${className}`} style={style} />;
}

function Welcome({
  friends,
  onMeet,
  onPlay,
  onBang,
  rejoinRoomCode,
  onRejoin,
  onDismissRejoin,
}: {
  friends: CrewMember[];
  onMeet: (index: number, at: Point) => void;
  onPlay: () => void;
  onBang: (at: Point) => void;
  rejoinRoomCode: string | null;
  onRejoin: () => void;
  onDismissRejoin: () => void;
}) {
  return (
    <section aria-label="Welcome" className="absolute inset-0 flex flex-col">
      <div aria-hidden="true" className="lk-rays" />
      <h1 aria-label="Lisko" onClick={onBang} className="relative m-0 pt-[56px] sm:pt-2 flex justify-center text-hot font-black leading-[0.8] text-[min(27vw,44vh)]">
        {'LISKO'.split('').map((letter, i) => (
          <span key={i} aria-hidden="true" className="lk-stroke block" style={{ animation: `lkBreathe 2.6s ease-in-out ${i * -0.52}s infinite` }}>
            {letter}
          </span>
        ))}
      </h1>
      <div className="relative flex-1 min-h-0">
        {friends.length > 0 ? (
          <div className="absolute inset-x-0 bottom-0 grid grid-cols-4 md:grid-cols-6 px-1 md:px-[4vw]">
            {friends.map((f, i) => (
              <button
                key={f.id}
                type="button"
                onClick={(e) => onMeet(i, e)}
                aria-label={`Meet ${f.name}`}
                className="lk-rise group relative flex items-end justify-center p-0 border-0 bg-transparent cursor-pointer h-[17vh] md:h-[27vh] -mt-[3vh] md:-mt-[6vh]"
                style={{ animationDelay: `${120 + i * 55}ms`, zIndex: 1 + Math.floor(i / 6) }}
              >
                <Cut photo={f.avatar} className="h-[128%] w-auto origin-bottom transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3" />
              </button>
            ))}
          </div>
        ) : (
          <div className="absolute inset-x-0 bottom-6 flex flex-wrap justify-center gap-3 px-4" aria-hidden="true">
            {ANIMALS.map((id, i) => (
              <span key={id} className="lk-rise" style={{ animationDelay: `${120 + i * 55}ms`, rotate: `${(i % 3) * 5 - 5}deg` }}>
                <Avatar id={id} size={84} className="border-[5px]" />
              </span>
            ))}
          </div>
        )}
      </div>
      {rejoinRoomCode && (
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 bg-mint border-t-[6px] border-ink px-4 py-2 text-[15px] font-bold">
          <p className="m-0">
            Your seat in room <strong className="font-black">{rejoinRoomCode}</strong> is still open.
          </p>
          <span className="flex items-center gap-1">
            <button type="button" onClick={onRejoin} className="lk-btn min-h-[44px]">
              Rejoin Game
            </button>
            <button type="button" onClick={onDismissRejoin} aria-label="Dismiss rejoin" className="min-h-[44px] px-2 bg-transparent border-0 underline font-bold cursor-pointer">
              Let it go
            </button>
          </span>
        </div>
      )}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 bg-sun border-t-[8px] border-ink px-5 sm:px-10 py-3 sm:py-4">
        <p className="m-0 flex-1 basis-[240px] text-[clamp(16px,1.6vw,24px)] font-bold leading-tight">A private card game for friends who cannot be trusted.</p>
        <button type="button" onClick={onPlay} className="lk-btn h-[60px] px-8 text-[24px]">
          Play Lisko
        </button>
      </div>
    </section>
  );
}

function Friends({
  friends,
  index,
  picked,
  onPick,
  onSelect,
}: {
  friends: CrewMember[];
  index: number;
  picked: boolean;
  onPick: () => void;
  onSelect: (index: number, at: Point) => void;
}) {
  const f = friends[index]!;
  const [pic, setPic] = useState(0);
  useEffect(() => setPic(0), [index]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (step) onSelect((index + step + friends.length) % friends.length, { clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, friends.length, onSelect]);
  const photo = f.photos[pic % Math.max(1, f.photos.length)];
  const fade = 'linear-gradient(200deg, #000, transparent 52%)';

  return (
    <section aria-label="Friends" className="absolute inset-0 flex flex-col overflow-hidden" style={{ background: f.color }}>
      <div aria-hidden="true" className="lk-dots absolute inset-0" style={{ maskImage: fade, WebkitMaskImage: fade }} />
      <div aria-hidden="true" className="absolute left-0 bottom-[96px] whitespace-nowrap font-black leading-[0.82] text-[26vh] opacity-20" style={{ fontStretch: '50%', animation: 'lkLeft 16s linear infinite' }}>
        {`${f.word} `.repeat(8)}
      </div>
      <h2 key={`n${index}`} aria-label={f.name} className="relative m-0 pt-[60px] sm:pt-[44px] flex justify-center text-white font-black leading-[0.8] text-[min(17vw,26vh)]">
        {f.name.split('').map((letter, i) => (
          <span key={i} aria-hidden="true" className="lk-stroke lk-drop block" style={{ animationDelay: `${i * 45}ms`, fontStretch: '80%' }}>
            {letter}
          </span>
        ))}
      </h2>
      <div className="relative flex-1 min-h-0 grid grid-cols-2 lg:grid-cols-[1.15fr_1fr_0.7fr] items-end gap-3 px-3 sm:px-10">
        <div key={`h${index}`} className="lk-rise h-full min-h-0 flex items-end justify-center">
          <Cut photo={f.cut} className="max-h-full max-w-full w-auto h-auto object-contain object-bottom" />
        </div>
        <div key={`s${index}`} className="lk-pop self-center -rotate-3 border-[6px] border-ink bg-white p-3 sm:p-6" style={{ animationDelay: '180ms' }}>
          <p className="m-0 mb-3 sm:mb-4 text-[clamp(17px,2.4vw,34px)] font-extrabold leading-[1.08]">{f.line}</p>
          <button type="button" onClick={onPick} aria-pressed={picked} className={`lk-btn ${picked ? 'lk-btn-sun' : ''}`}>
            {picked ? `You are ${f.name}` : `Play as ${f.name}`}
          </button>
        </div>
        {photo && (
          <button
            key={`p${index}-${pic}`}
            type="button"
            onClick={() => setPic((n) => n + 1)}
            aria-label={f.photos.length > 1 ? `Next picture of ${f.name}` : `A picture of ${f.name}`}
            className="lk-pop hidden lg:block self-center rotate-[4deg] p-0 border-[6px] border-ink bg-ink cursor-pointer"
            style={{ animationDelay: '260ms' }}
          >
            <CrewImage photo={photo} eager className="block w-full aspect-[4/5] object-cover" />
          </button>
        )}
      </div>
      <div className="relative grid grid-cols-6 sm:grid-cols-12 gap-1 border-y-[6px] border-ink bg-ink">
        {friends.map((r, i) => (
          <button
            key={r.id}
            type="button"
            onClick={(e) => onSelect(i, e)}
            aria-label={r.name}
            aria-pressed={i === index}
            className={`relative h-[44px] sm:h-[78px] p-0 border-0 overflow-hidden cursor-pointer transition-transform duration-300 ${i === index ? 'z-10 scale-125 outline outline-4 outline-ink' : 'hover:scale-110'}`}
            style={{ background: r.color }}
          >
            <CrewImage photo={r.avatar} alt="" eager className="w-full h-full object-cover object-top" />
          </button>
        ))}
      </div>
    </section>
  );
}

function Proof({ memories }: { memories: CrewPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const n = memories.length;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const zoomed = open === null ? undefined : memories[open];

  return (
    <section aria-label="Memories" className="absolute inset-0 overflow-hidden bg-ink text-white" style={{ perspective: '1100px', ['--tile' as string]: 'min(34vw, 210px)' }}>
      <h2 className="lk-slam relative m-0 pt-[64px] sm:pt-[50px] text-center text-hot font-black leading-[0.82] text-[min(13vw,20vh)]" style={{ fontStretch: '70%' }}>
        We have proof
      </h2>
      <div className="absolute left-1/2 top-[60%] w-0 h-0 hover:[animation-play-state:paused]" style={{ transformStyle: 'preserve-3d', transform: 'rotateX(-7deg)', animation: 'lkSpin 46s linear infinite' }}>
        {memories.map((m, i) => (
          <button
            key={m.src}
            type="button"
            onClick={() => setOpen(i)}
            aria-label={m.caption ?? m.alt}
            className="absolute p-0 border-[6px] border-white bg-white cursor-pointer"
            style={{
              width: 'var(--tile)',
              height: 'calc(var(--tile) * 1.25)',
              margin: 'calc(var(--tile) * -0.625) 0 0 calc(var(--tile) * -0.5)',
              transform: `rotateY(${(360 / n) * i}deg) translateZ(calc(var(--tile) * ${((n / 6.28) * 1.12).toFixed(2)})) translateY(${i % 2 ? 9 : -9}%)`,
            }}
          >
            <CrewImage photo={m} alt="" eager className="block w-full h-full object-cover pointer-events-none" />
          </button>
        ))}
      </div>
      <p className="absolute inset-x-0 bottom-5 z-10 m-0 text-center font-extrabold pointer-events-none">
        <span className="inline-block bg-sun text-ink px-4 py-2">Tap one to open it</span>
      </p>
      {zoomed && (
        <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 border-0 bg-hot text-ink p-6 cursor-pointer">
          <CrewImage photo={zoomed} alt={zoomed.alt} eager className="lk-pop w-auto h-auto max-w-[86vw] max-h-[62vh] border-[10px] border-ink" />
          <span className="lk-pop max-w-[20em] bg-white px-4 py-2 text-[clamp(22px,3vw,42px)] font-black leading-[1.05]" style={{ animationDelay: '120ms' }}>
            {zoomed.caption}
          </span>
        </button>
      )}
    </section>
  );
}

function TryIt({ colorblindMode }: { colorblindMode: boolean }) {
  const [deal, setDeal] = useState(0);
  const [call, setCall] = useState<number | null>(null);
  const hand = DEALS[deal % DEALS.length]!;
  const won = hand.wins.length;
  const exact = call === won;
  const score = call === null ? 0 : exact ? 20 + 10 * won : -10 * Math.abs(call - won);
  const guesses = Array.from({ length: hand.cards.length + 1 }, (_, i) => i);

  return (
    <section aria-label="Play a hand" className="absolute inset-0 flex flex-col overflow-hidden bg-sun">
      <div aria-hidden="true" className="lk-sunrays" style={{ ['--rays' as string]: '#FFD000' }} />
      <div className="relative flex flex-wrap items-start justify-between gap-x-12 gap-y-2 px-5 sm:px-10 pt-[68px]">
        <h2 className="m-0 max-w-[12em] font-black leading-[0.95] text-[clamp(28px,4.2vw,64px)]" style={{ fontStretch: '75%' }}>
          Green is trump. How many piles will this win?
        </h2>
        <p className="m-0 max-w-[25em] text-[17px] font-semibold">Say your number first. Hit it exactly for 20 points, plus 10 a pile. Every pile you’re off costs 10.</p>
      </div>
      <div key={deal} className="relative flex-1 min-h-0 flex items-center justify-center gap-1 sm:gap-3 px-2">
        {hand.cards.map((card, i) => {
          const wins = call !== null && hand.wins.includes(i);
          return (
            <div
              key={card.id}
              className="lk-drop transition-[translate,rotate,opacity] duration-500"
              style={{ animationDelay: `${i * 70}ms`, rotate: `${(i - 2) * (call === null ? 5 : 2)}deg`, translate: wins ? '0 -18%' : '0 0', opacity: call !== null && !wins ? 0.45 : 1 }}
            >
              <div className="w-[17vw] max-w-[150px]">
                <CardView card={card} fluid colorblindMode={colorblindMode} isTrump={card.color === 'green'} />
              </div>
            </div>
          );
        })}
      </div>
      {call === null ? (
        <div className="relative flex border-y-[6px] border-ink mb-3" role="group" aria-label="Your guess">
          {guesses.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setCall(g)}
              aria-label={`Guess ${g}`}
              className="flex-1 hover:flex-[2.2] min-w-0 h-[16vh] min-h-[84px] p-0 border-0 border-r-[6px] last:border-r-0 border-ink bg-white hover:bg-hot text-ink text-[clamp(44px,9vh,110px)] font-black leading-none cursor-pointer transition-[flex-grow,font-stretch] duration-300 [font-stretch:70%] hover:[font-stretch:150%]"
            >
              {g}
            </button>
          ))}
        </div>
      ) : (
        <div aria-live="polite" className={`relative flex flex-wrap items-center justify-center gap-x-9 gap-y-2 border-y-[6px] border-ink px-5 py-3 mb-3 min-h-[16vh] ${exact ? 'bg-mint' : 'bg-white'}`}>
          <strong className="lk-slam block font-black leading-[0.85] text-[clamp(44px,9vh,110px)]" style={{ fontStretch: '140%' }}>
            {score > 0 ? `+${score}` : score}
          </strong>
          <span className="flex-[0_1_380px] text-[20px] font-bold leading-tight">
            {exact ? 'Nailed it. ' : `You said ${call}, it won ${won}. `}
            {hand.why}
          </span>
          <button
            type="button"
            onClick={() => {
              setCall(null);
              setDeal((d) => d + 1);
            }}
            className="lk-btn h-[60px] text-[20px]"
          >
            Deal again
          </button>
        </div>
      )}
    </section>
  );
}

function Menu({
  friends,
  signedInAs,
  onPlay,
  onOpen,
  onLogout,
  onLock,
}: {
  friends: CrewMember[];
  signedInAs: string | null;
  onPlay: () => void;
  onOpen: (page: HomePage) => void;
  onLogout: () => void;
  onLock?: () => void;
}) {
  const links: Array<{ label: string; run: () => void }> = [
    { label: 'Play', run: onPlay },
    { label: 'Learn to play', run: () => onOpen('learn') },
    { label: 'Leaderboard', run: () => onOpen('leaderboard') },
    { label: 'Preferences', run: () => onOpen('preferences') },
    signedInAs ? { label: `Log out ${signedInAs}`, run: onLogout } : { label: 'Register | Login', run: () => onOpen('account') },
  ];
  return (
    <section aria-label="Everywhere else" className="absolute inset-0 overflow-hidden bg-hot">
      <nav aria-label="All pages" className="relative z-10 flex flex-col items-start px-5 sm:px-10 pt-[72px]">
        {links.map((l, i) => (
          <button
            key={l.label}
            type="button"
            onClick={l.run}
            className="lk-drop whitespace-nowrap bg-transparent border-0 p-0 text-left text-ink font-black leading-[0.92] text-[min(10.5vh,11.5vw)] cursor-pointer transition-[font-stretch] duration-300 [font-stretch:60%] hover:[font-stretch:130%]"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            {l.label}
          </button>
        ))}
        {onLock && (
          <button type="button" onClick={onLock} className="mt-4 min-h-[44px] bg-transparent border-0 p-0 underline underline-offset-4 text-[16px] font-bold text-ink cursor-pointer">
            Lock the door again
          </button>
        )}
      </nav>
      {friends.length > 0 && (
        <div aria-hidden="true" className="absolute left-0 bottom-0 flex items-end w-max" style={{ animation: 'lkLeft 26s linear infinite reverse' }}>
          {[...friends, ...friends].map((f, i) => (
            <span key={i} className="block mx-[1.2vw] origin-bottom" style={{ animation: `lkHop ${0.7 + (i % 5) * 0.11}s ${(i % 7) * -0.13}s ease-in-out infinite` }}>
              <Cut photo={f.cut} className="h-[24vh] w-auto" />
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
