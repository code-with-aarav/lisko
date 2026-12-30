import { useState, type FormEvent } from 'react';
import { AVATAR_IDS, type AvatarId } from '@lisko/shared';
import { CrewImage, useCrew, useCrewMember } from '../crew/CrewContext';

type Meta = { label: string; bg: string; fg: string };
const isCrewId = (id: AvatarId) => id.startsWith('crew_');

const AVATAR_META: Partial<Record<AvatarId, Meta>> & { chameleon: Meta } = {
  chameleon: { label: 'Chameleon', bg: '#d877af', fg: '#ffffff' },
  raccoon: { label: 'Raccoon', bg: '#c66230', fg: '#ffffff' },
  unicorn: { label: 'Unicorn', bg: '#e13194', fg: '#ffffff' },
  wizard: { label: 'Wizard', bg: '#6767ff', fg: '#ffffff' },
  squirrel: { label: 'Squirrel', bg: '#c58e60', fg: '#ffffff' },
  trex: { label: 'T-Rex', bg: '#fedb48', fg: '#86341e' },
  copycat: { label: 'Copycat', bg: '#111111', fg: '#ffffff' },
  retriever: { label: 'Retriever', bg: '#00baba', fg: '#063333' },
  iguana: { label: 'Iguana', bg: '#b6d93c', fg: '#2c610e' },
  crocodile: { label: 'Crocodile', bg: '#c0d5bd', fg: '#2c610e' },
};

/** Original geometric SVG animal avatars (no copied external artwork). */
function AvatarGlyph({ id }: { id: AvatarId }) {
  switch (id) {
    default:
      return null;
    case 'chameleon':
      return (
        <>
          <path d="M9 26c0-8 7-13 15-11 5 1 9 6 7 12-1 4-6 6-11 5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="18" r="2.2" fill="currentColor" />
          <path d="M12 27c2 3 8 3 10 0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case 'raccoon':
      return (
        <>
          <path d="M10 15l3-6 5 4h4l5-4 3 6c1 8-4 13-10 13S9 23 10 15Z" fill="#4f4642" />
          <rect x="11" y="17" width="18" height="5" rx="2.5" fill="#181818" />
          <circle cx="16" cy="19.5" r="1.6" fill="#fff" />
          <circle cx="24" cy="19.5" r="1.6" fill="#fff" />
          <circle cx="20" cy="24" r="1.8" fill="#111" />
        </>
      );
    case 'unicorn':
      return (
        <>
          <path d="M22 6l4 10h-7Z" fill="#ffe66d" />
          <path d="M12 29V18c0-4 3-7 8-7s8 3 8 7v11" fill="currentColor" opacity="0.9" />
          <circle cx="17" cy="19" r="1.6" fill="#701a4a" />
          <circle cx="23" cy="19" r="1.6" fill="#701a4a" />
        </>
      );
    case 'wizard':
      return (
        <>
          <path d="M20 6l9 15H11Z" fill="#2c24a8" />
          <ellipse cx="20" cy="21" rx="12" ry="3" fill="#2c24a8" />
          <circle cx="20" cy="26" r="4.5" fill="#b6d93c" />
          <circle cx="18.5" cy="25.5" r="1" fill="#111" />
          <circle cx="21.5" cy="25.5" r="1" fill="#111" />
        </>
      );
    case 'squirrel':
      return (
        <>
          <path d="M11 26c-3-6 0-15 6-14 3 0 4 4 2 7" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <circle cx="23" cy="21" r="6" fill="currentColor" />
          <circle cx="25" cy="19" r="1.4" fill="#4a2c12" />
        </>
      );
    case 'trex':
      return (
        <>
          <path d="M12 29v-8l4-3v-7h12v7h-5v3l-4 8Z" fill="currentColor" />
          <circle cx="23" cy="14" r="1.5" fill="#fedb48" />
          <path d="M23 18h5" stroke="#fedb48" strokeWidth="1.6" />
        </>
      );
    case 'copycat':
      return (
        <>
          <path d="M11 16l2-8 6 5h2l6-5 2 8v8c0 4-4 6-9 6s-9-2-9-6Z" fill="#2a2a2a" />
          <circle cx="16" cy="19" r="2" fill="#f3ce00" />
          <circle cx="24" cy="19" r="2" fill="#f3ce00" />
          <path d="M18 23h4l-2 2Z" fill="#f7bbbc" />
        </>
      );
    case 'retriever':
      return (
        <>
          <ellipse cx="12" cy="20" rx="3.5" ry="6" fill="#c99b4f" />
          <ellipse cx="28" cy="20" rx="3.5" ry="6" fill="#c99b4f" />
          <circle cx="20" cy="20" r="8" fill="#f2cf7e" />
          <circle cx="17" cy="19" r="1.5" fill="#222" />
          <circle cx="23" cy="19" r="1.5" fill="#222" />
          <circle cx="20" cy="23" r="1.8" fill="#222" />
        </>
      );
    case 'iguana':
      return (
        <>
          <path d="M11 15l3-4 2 3 3-4 2 3 3-3 2 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="11" y="16" width="18" height="12" rx="6" fill="currentColor" opacity="0.25" />
          <circle cx="17" cy="22" r="1.8" fill="currentColor" />
          <circle cx="24" cy="22" r="1.8" fill="currentColor" />
        </>
      );
    case 'crocodile':
      return (
        <>
          <path d="M9 22l12-6 10 3v6H9Z" fill="currentColor" />
          <path d="M13 22l2-2 2 2 2-2 2 2 2-2" fill="none" stroke="#c0d5bd" strokeWidth="1.5" />
          <circle cx="23" cy="18" r="1.5" fill="#c0d5bd" />
        </>
      );
  }
}

export function Avatar({
  id = 'chameleon',
  size = 32,
  className = '',
}: {
  id?: AvatarId;
  size?: number;
  className?: string;
}) {
  const friend = useCrewMember(id);
  const box = `inline-flex items-center justify-center rounded-[4px] shrink-0 overflow-hidden select-none border border-black/25 ${className}`;
  if (friend) {
    return (
      <span title={friend.name} style={{ width: size, height: size, backgroundColor: friend.color }} className={box}>
        <CrewImage photo={friend.avatar} alt="" eager className="w-full h-full object-cover object-top" />
      </span>
    );
  }
  if (isCrewId(id)) {
    // A friend's face, seen by someone who has not entered the friends password.
    return (
      <span title="A friend" style={{ width: size, height: size, backgroundColor: '#2e2e2e', color: '#ffffff' }} className={`${box} font-bold`}>
        <span aria-hidden="true" style={{ fontSize: size * 0.55, lineHeight: 1 }}>?</span>
      </span>
    );
  }
  const meta = AVATAR_META[id] ?? AVATAR_META.chameleon;
  return (
    <span title={meta.label} style={{ width: size, height: size, backgroundColor: meta.bg, color: meta.fg }} className={box}>
      <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
        <AvatarGlyph id={id} />
      </svg>
    </span>
  );
}

/** Lets the friend group unlock their own faces as avatars. Hidden when the site ships without them. */
function FriendsUnlock() {
  const { status, unlock, lock } = useCrew();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === 'open') {
    return (
      <button type="button" onClick={lock} className="text-[11.5px] text-[#8a8a8a] hover:text-white underline underline-offset-2 bg-transparent border-0 p-0 cursor-pointer">
        Hide friends’ faces on this device
      </button>
    );
  }
  if (status !== 'locked') return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!value.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (!(await unlock(value))) setError('That password is not right.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check the password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-1">
      <div className="flex gap-1.5">
        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Friends password"
          placeholder="Friends password"
          autoComplete="off"
          className="flex-1 min-w-0 rounded-[4px] bg-[#0e0e0e] border border-white/20 px-2 py-1 text-[12px] text-white outline-none focus:border-[#00a800]"
        />
        <button type="submit" disabled={busy} className="rounded-[4px] bg-white/10 hover:bg-white/20 border border-white/20 px-2.5 py-1 text-[11.5px] font-bold text-white cursor-pointer disabled:opacity-50">
          {busy ? 'Checking' : 'Show friends'}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-[11.5px] text-[#ff9d9d]">
          {error}
        </p>
      )}
    </form>
  );
}

export function AvatarPicker({
  value,
  onChange,
}: {
  value: AvatarId;
  onChange: (next: AvatarId) => void;
}) {
  const { crew } = useCrew();
  const names = new Map(crew?.members.map((m) => [m.id, m.name]));
  // Friends first, and only once their faces are unlocked.
  const ids = AVATAR_IDS.filter((id) => !isCrewId(id) || names.has(id)).sort((a, b) => Number(isCrewId(b)) - Number(isCrewId(a)));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Choose avatar">
        {ids.map((id) => {
          const selected = id === value;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={names.get(id) ?? AVATAR_META[id]?.label ?? id}
              onClick={() => onChange(id)}
              className={`rounded-[5px] p-0.5 border-2 transition-transform cursor-pointer ${
                selected ? 'border-[#00a800] scale-105' : 'border-transparent hover:border-white/30'
              }`}
            >
              <Avatar id={id} size={28} />
            </button>
          );
        })}
      </div>
      <FriendsUnlock />
    </div>
  );
}
