import { useEffect, useState } from 'react';

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const mm = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function Stopwatch({ startedAt, endedAt, clockOffsetMs }: { startedAt: number; endedAt?: number; clockOffsetMs: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (endedAt !== undefined) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [endedAt]);
  return (
    <span role="timer" aria-label="Game time" title="Game time" className="px-2 py-1 rounded-[3px] bg-white/10 text-[12px] font-bold tabular text-white">
      ⏱ {formatDuration((endedAt ?? now + clockOffsetMs) - startedAt)}
    </span>
  );
}
