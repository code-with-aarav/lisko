import { useEffect, useRef, useState } from 'react';
import { CHAOS_TWISTS, type ChaosTwist, type SanitizedGameState } from '@lisko/shared';
import { playTone } from '../sfx';

const NAMES = Object.keys(CHAOS_TWISTS) as ChaosTwist[];
const SPIN_MS = 1_100;
const SHOW_MS = 3_200;

/** Spins through the twists like a slot machine at the start of a round, then lands on the drawn one. */
export function ChaosReveal({ game, muted }: { game: SanitizedGameState; muted: boolean }) {
  const twist = game.phase === 'CALLING' ? (game.chaosTwist ?? null) : null;
  const key = twist ? `${game.startedAt}:${game.roundNumber}:${twist}` : null;
  const [shown, setShown] = useState<{ twist: ChaosTwist; landed: boolean } | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    if (!twist) {
      setShown(null);
      return;
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = NAMES.indexOf(twist);
    const land = () => {
      window.clearInterval(spin);
      setShown({ twist, landed: true });
      playTone('chaos', mutedRef.current);
    };
    const spin = window.setInterval(() => {
      i = (i + 1) % NAMES.length;
      setShown({ twist: NAMES[i]!, landed: false });
      playTone('tick', mutedRef.current);
    }, 110);
    const stop = window.setTimeout(land, still ? 0 : SPIN_MS);
    const hide = window.setTimeout(() => setShown(null), SHOW_MS);
    return () => {
      window.clearInterval(spin);
      window.clearTimeout(stop);
      window.clearTimeout(hide);
    };
    // The key identifies the round's draw; later updates in the same round must not replay it.
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!shown) return null;
  const t = CHAOS_TWISTS[shown.twist];
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none" role={shown.landed ? 'status' : undefined}>
      <div className={`lisko-chaos ${shown.landed ? 'lisko-chaos-landed' : ''}`}>
        <span className="text-[11px] font-bold uppercase tracking-[3px] text-[#ffdd00]">Chaos round</span>
        <span className="text-[50px] leading-none" aria-hidden="true">{t.icon}</span>
        <span className="font-display text-[22px] sm:text-[30px] uppercase leading-none">{t.name}</span>
        <span className="text-[12.5px] text-white/85 max-w-[260px] min-h-[34px]">{shown.landed ? t.desc : ''}</span>
      </div>
    </div>
  );
}
