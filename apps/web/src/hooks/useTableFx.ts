import { useEffect, useRef, useState } from 'react';
import type { MatchEventLogEntry, TableFx } from '@lisko/shared';
import { playFx } from '../sfx';

export interface TableMoment {
  id: string;
  fx: TableFx;
  count?: number;
}

const SHOW_MS = 1_100;
const SOUND_ONLY: ReadonlySet<TableFx> = new Set(['special', 'dragon', 'hedgehog']);

const logNumber = (e: MatchEventLogEntry) => Number(e.id.split('-')[1]) || 0;

/** Turns new log entries into sounds and one-at-a-time moments. Entries from before joining are ignored. */
export function useTableFx(eventLog: MatchEventLogEntry[], muted: boolean): TableMoment | null {
  const seen = useRef<number | null>(null);
  const [queue, setQueue] = useState<TableMoment[]>([]);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  useEffect(() => {
    const newest = Math.max(0, ...eventLog.map(logNumber));
    const since = seen.current;
    seen.current = newest;
    if (since === null || newest <= since) return;
    const fresh = eventLog.filter((e) => e.fx && logNumber(e) > since);
    // The plain "special card" sound is only for cards without a moment of their own.
    const hasMoment = fresh.some((e) => e.fx !== 'special');
    fresh
      .filter((e) => e.fx !== 'special' || !hasMoment)
      .forEach((e, i) => window.setTimeout(() => playFx(e.fx!, mutedRef.current), i * 220));
    const moments = fresh.filter((e) => !SOUND_ONLY.has(e.fx!)).map((e) => ({ id: e.id, fx: e.fx!, count: e.fxCount }));
    if (moments.length) setQueue((q) => [...q, ...moments].slice(-4));
  }, [eventLog]);

  const current = queue[0] ?? null;
  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(() => setQueue((q) => q.slice(1)), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [current]);

  return current;
}
