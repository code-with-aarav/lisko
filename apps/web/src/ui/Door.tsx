import { useState, type FormEvent } from 'react';
import { useCrew } from '../crew/CrewContext';

/** The password screen in front of the friends' faces. Anyone can skip it and just play. */
export function Door({ onSkip }: { onSkip: () => void }) {
  const { unlock } = useCrew();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (!(await unlock(value))) {
        setError('Nope. That is not it.');
        setTries((n) => n + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not check the password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-ink text-white flex flex-col items-center justify-center gap-8 px-5 py-10">
      <div aria-hidden="true" className="lk-sunrays" style={{ ['--rays' as string]: 'rgba(255,255,255,0.07)' }} />
      <h1 className="lk-slam relative m-0 font-black leading-[0.8] text-[clamp(96px,24vw,300px)]" style={{ fontStretch: '60%' }}>
        Who?
      </h1>
      <form
        key={tries}
        onSubmit={submit}
        className={`relative w-full max-w-[460px] -rotate-2 border-[6px] border-ink bg-sun text-ink p-5 sm:p-6 shadow-[10px_10px_0_#fff] ${tries ? 'lk-shake' : 'lk-drop'}`}
      >
        <h2 className="m-0 text-[26px] font-black leading-none">Say the password</h2>
        <p className="mt-2 mb-4 text-[15px] font-bold leading-snug">Your friends’ faces are in here. If you’re one of them, you know it.</p>
        <div className="flex flex-wrap gap-2">
          <input
            type="password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-label="Password"
            placeholder="Password"
            autoComplete="current-password"
            className="flex-1 min-w-[180px] h-[52px] px-3 text-[17px] font-bold"
          />
          <button type="submit" disabled={busy} className="lk-btn h-[52px]">
            {busy ? 'Checking' : 'Let me in'}
          </button>
        </div>
        {error && (
          <p role="alert" className="mt-3 mb-0 text-[15px] font-black">
            {error}
          </p>
        )}
      </form>
      <button type="button" onClick={onSkip} className="relative bg-transparent border-0 text-white underline underline-offset-4 text-[16px] font-bold cursor-pointer min-h-[44px] px-3">
        Just here to play
      </button>
    </main>
  );
}
