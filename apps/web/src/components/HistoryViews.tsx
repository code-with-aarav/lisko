import { useEffect, useState } from 'react';
import {
  SPECIAL_CARD_META,
  type Card,
  type HistoryPlay,
  type HistoryRound,
  type HistoryTrick,
  type SanitizedPlayer,
  type SpecialCardId,
  type Suit,
} from '@lisko/shared';
import { SUIT_STYLE, SuitEmblem } from './CardView';

type Names = Pick<SanitizedPlayer, 'id' | 'name'>[];

/** Rebuilds a card from its compact history code, e.g. `red:12`, `dragon`, `egg`. */
export function cardFromCode(code: string): Card {
  const [head, value] = code.split(':') as [string, string?];
  if (value !== undefined) return { id: code, kind: 'number', color: head as Suit, value: Number(value) };
  if (head === 'dragon' || head === 'snake') return { id: code, kind: head };
  return { id: code, kind: 'special', specialId: head as SpecialCardId };
}

function PlayChip({ play, names }: { play: HistoryPlay; names: Names }) {
  const card = cardFromCode(play.card);
  const label =
    card.kind === 'number' ? String(card.value) : card.kind === 'special' ? (SPECIAL_CARD_META[card.specialId!]?.name ?? 'Special') : card.kind === 'dragon' ? 'Dragon' : 'Snake';
  const style =
    card.kind === 'number'
      ? SUIT_STYLE[card.color!].badge
      : card.kind === 'dragon'
        ? 'bg-[#e59f01] text-black border-[#ffd740]'
        : card.kind === 'snake'
          ? 'bg-[#632d78] text-white border-[#a870c2]'
          : 'bg-white/15 text-white border-white/30';
  return (
    <div className={`flex items-center gap-1.5 text-[11.5px] ${play.destroyed ? 'opacity-50 line-through' : ''}`}>
      <span className="text-[#b8b8b8] max-w-[90px] truncate">{names.find((p) => p.id === play.playerId)?.name ?? 'Left'}</span>
      <span
        data-card={JSON.stringify(card)}
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-bold ${style} ${play.won ? 'ring-2 ring-[#ffdd00]' : ''}`}
        aria-label={card.kind === 'number' ? `${SUIT_STYLE[card.color!].label} ${card.value}` : label}
      >
        {card.kind === 'number' && <SuitEmblem suit={card.color!} className="w-3 h-3" />}
        {label}
      </span>
    </div>
  );
}

export function TrickSummary({ trick, names }: { trick: HistoryTrick; names: Names }) {
  const winner = names.find((p) => p.id === trick.winnerId)?.name;
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-x-3 gap-y-1.5">
        {trick.plays.map((p, i) => (
          <PlayChip key={i} play={p} names={names} />
        ))}
      </div>
      <p className="text-[11px] text-[#ffe66d]">
        {trick.winnerId === null ? 'Nobody won this trick' : `${winner ?? 'A player who left'} won${trick.tricksAwarded > 1 ? ` +${trick.tricksAwarded} tricks` : ''}`}
      </p>
    </div>
  );
}

interface HistoryPanelProps {
  players: SanitizedPlayer[];
  /** Changes whenever new history may be available. */
  version: string;
  liveAllowed: boolean;
  load: () => Promise<HistoryRound[] | null>;
}

export function HistoryPanel({ players, version, liveAllowed, load }: HistoryPanelProps) {
  const [rounds, setRounds] = useState<HistoryRound[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void load().then((r) => {
      if (!cancelled && r) setRounds(r);
    });
    return () => {
      cancelled = true;
    };
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rounds) return <p className="text-xs text-[#b8b8b8]">Loading…</p>;
  const newest = rounds.at(-1)?.roundNumber ?? null;
  const shown = open ?? newest;
  return (
    <div className="space-y-2.5">
      <p className="text-xs text-[#b8b8b8]">
        {liveAllowed ? 'The host allows looking back at the current round too.' : 'Finished rounds only. The current round stays hidden so nobody can count cards.'}
      </p>
      {rounds.length === 0 && <p className="text-xs text-white">Nothing yet. Check back after this round.</p>}
      {[...rounds].reverse().map((r) => (
        <section key={r.roundNumber} className="rounded-[5px] border border-white/15 bg-white/[0.03]">
          <button
            type="button"
            aria-expanded={shown === r.roundNumber}
            onClick={() => setOpen(shown === r.roundNumber ? -1 : r.roundNumber)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-[13px] font-bold text-white cursor-pointer bg-transparent border-0"
          >
            <span>Round {r.roundNumber}</span>
            <span className="flex items-center gap-2 text-[11px]">
              {r.trumpColor && <span className={`px-1.5 py-0.5 rounded border ${SUIT_STYLE[r.trumpColor].badge}`}>Trump {SUIT_STYLE[r.trumpColor].label}</span>}
            </span>
          </button>
          {shown === r.roundNumber && (
            <div className="px-3 pb-3 space-y-2.5">
              <div className="flex flex-wrap gap-1.5 text-[11px] tabular">
                {players.map((p) => {
                  const s = p.roundScores.find((x) => x.roundNumber === r.roundNumber);
                  return s ? (
                    <span key={p.id} className="px-1.5 py-0.5 rounded bg-white/10 text-white">
                      {p.name}: guessed {s.bid}, won {s.tricksWon} ({s.delta >= 0 ? `+${s.delta}` : s.delta})
                    </span>
                  ) : null;
                })}
              </div>
              {r.tricks.map((t, i) => (
                <div key={i} className="border-t border-white/10 pt-2 flex gap-3">
                  <span className="text-[11px] text-[#8a8a8a] tabular w-4 shrink-0">{i + 1}</span>
                  <TrickSummary trick={t} names={players} />
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
