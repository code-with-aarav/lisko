import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CHALLENGE_IDS,
  CHALLENGE_META,
  MAX_ROUNDS,
  QUICK_PHRASES,
  REACTION_EMOJIS,
  SPECIAL_CARD_IDS,
  SPECIAL_CARD_META,
  normalizeSpecialRules,
  normalizeTableOptions,
  type Card,
  type HistoryRound,
  type RoomChatMessage,
  type SanitizedGameState,
  type SanitizedPlayer,
  type StandingEntry,
  type Suit,
} from '@lisko/shared';
import type { FloatingReaction } from '../hooks/useGameSocket';
import { useTableFx } from '../hooks/useTableFx';
import { playTone } from '../sfx';
import { Avatar } from './Avatar';
import { CardView, SUIT_STYLE, SuitEmblem, describeCard } from './CardView';
import { ChatLine, GifButton } from './ChatExtras';
import { FxOverlay } from './FxOverlay';
import { HelperTable } from './HelperTable';
import { HistoryPanel, TrickSummary } from './HistoryViews';
import { PodiumModal } from './PodiumModal';
import { RoundScoringModal } from './RoundScoringModal';
import { Stopwatch } from './Stopwatch';

const QUICK_EMOJIS = ['😄', '🔥', '😂', '😱', '👏', '💀', '🦎', '🎉'] as const;
const SUIT_ORDER: Record<Suit, number> = { red: 0, blue: 1, green: 2, yellow: 3 };

const TRUMP_PILL_CLASS: Record<Suit, string> = {
  red: 'bg-[#d92626] text-white',
  blue: 'bg-[#1e5bd9] text-white',
  green: 'bg-[#49b400] text-[#0c2400]',
  yellow: 'bg-[#f3ce00] text-black',
};

const SORT_MODES = [
  ['color', 'Color'],
  ['trump', 'Trump first'],
  ['specials', 'Specials first'],
] as const;
type SortMode = (typeof SORT_MODES)[number][0];
const SORT_KEY = 'lisko_hand_sort_v1';

function readSortMode(): SortMode {
  try {
    const saved = localStorage.getItem(SORT_KEY);
    return SORT_MODES.find(([id]) => id === saved)?.[0] ?? 'color';
  } catch {
    return 'color';
  }
}

export function sortHand(hand: Card[], mode: SortMode = 'color', trump: Suit | null = null): Card[] {
  return [...hand].sort((a, b) => {
    const rank = (c: Card) => {
      if (mode === 'trump' && c.kind === 'number' && c.color === trump) return (c.value ?? 0) - 200;
      if (mode === 'specials' && c.kind !== 'number') {
        return c.kind === 'dragon' ? -300 : c.kind === 'snake' ? -299 : SPECIAL_CARD_IDS.indexOf(c.specialId!) - 290;
      }
      if (c.kind === 'number') return SUIT_ORDER[c.color!] * 20 + (c.value ?? 0);
      if (c.kind === 'dragon') return 100;
      if (c.kind === 'snake') return 101;
      return 110 + SPECIAL_CARD_IDS.indexOf(c.specialId!);
    };
    return rank(a) - rank(b);
  });
}

interface GameTableViewProps {
  game: SanitizedGameState;
  connected: boolean;
  muted: boolean;
  colorblindMode: boolean;
  clockOffsetMs: number;
  chatMessages: RoomChatMessage[];
  floatingReactions: FloatingReaction[];
  rulesDrawerOpen: boolean;
  onSetRulesDrawerOpen: (open: boolean) => void;
  onEmit: (event: string, payload: unknown) => void;
  onLoadHistory?: () => Promise<HistoryRound[] | null>;
  onToast: (msg: string) => void;
  onLeave: () => void;
  onOpenPreferences?: () => void;
  onOpenSpecialCards?: () => void;
  onCopyCode?: () => void;
}

export function GameTableView({
  game,
  connected,
  muted,
  colorblindMode,
  clockOffsetMs,
  chatMessages,
  floatingReactions,
  rulesDrawerOpen,
  onSetRulesDrawerOpen,
  onEmit,
  onLoadHistory,
  onToast,
  onLeave,
  onOpenPreferences,
  onOpenSpecialCards,
  onCopyCode,
}: GameTableViewProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pilePopover, setPilePopover] = useState<null | 'info' | 'helper' | 'last'>(null);
  const [modal, setModal] = useState<null | 'scores' | 'challenges' | 'history'>(null);
  const [sortMode, setSortMode] = useState<SortMode>(readSortMode);
  const [kickTarget, setKickTarget] = useState<SanitizedPlayer | null>(null);
  const moment = useTableFx(game.eventLog, muted);
  const pileRef = useRef<HTMLElement | null>(null);
  const typedGuess = useRef<{ digits: string; timer: number }>({ digits: '', timer: 0 });
  const [chatHidden, setChatHidden] = useState(false);
  const [hideLogs, setHideLogs] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [stagedCardId, setStagedCardId] = useState<string | null>(null);
  const [shakingCardId, setShakingCardId] = useState<string | null>(null);
  const [riskToggle, setRiskToggle] = useState(false);
  const [now, setNow] = useState(() => Date.now() + clockOffsetMs);
  // Track which seats played hidden cards under Anaconda so only those pop on reveal.
  const wasHiddenPlayersRef = useRef<Set<string>>(new Set());
  const menuRef = useRef<HTMLDivElement | null>(null);
  const pileHeaderRef = useRef<HTMLDivElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setStagedCardId(null);
  }, [game.stateVersion]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menuOpen]);

  useEffect(() => {
    if (!pilePopover) return;
    const onDoc = (e: MouseEvent) => {
      if (pileHeaderRef.current && !pileHeaderRef.current.contains(e.target as Node)) setPilePopover(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPilePopover(null);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [pilePopover]);

  useEffect(() => {
    if (game.phase === 'PLAYING_TRICK' || game.phase === 'AWAITING_PROMPT') {
      for (const entry of game.pile) {
        if (entry.hidden) wasHiddenPlayersRef.current.add(entry.playerId);
      }
    } else if (game.phase !== 'TRICK_RESOLUTION') {
      wasHiddenPlayersRef.current.clear();
    }
  }, [game.phase, game.pile]);

  const timersActive = Boolean(game.pendingPrompt || game.turnExpiresAt);
  useEffect(() => {
    setNow(Date.now() + clockOffsetMs);
    if (!timersActive) return;
    const id = window.setInterval(() => setNow(Date.now() + clockOffsetMs), 500);
    return () => window.clearInterval(id);
  }, [timersActive, clockOffsetMs]);

  const sortedHand = useMemo(() => sortHand(game.myHand, sortMode, game.trumpColor), [game.myHand, sortMode, game.trumpColor]);
  const me: SanitizedPlayer | null = game.players.find((p) => p.id === game.myId) ?? null;
  const isHost = Boolean(me?.isHost);
  const isMyTurn = game.turnPlayerId === game.myId;
  const stagedCard = sortedHand.find((c) => c.id === stagedCardId) ?? null;
  const promptOwner = game.pendingPrompt ? game.players.find((p) => p.id === game.pendingPrompt?.playerId) : null;
  const myPrompt = game.pendingPrompt && game.pendingPrompt.playerId === game.myId ? game.pendingPrompt : null;
  const promptSeconds = game.pendingPrompt ? Math.max(0, Math.ceil((game.pendingPrompt.expiresAt - now) / 1000)) : 0;
  const turnSeconds = game.turnExpiresAt ? Math.max(0, Math.ceil((game.turnExpiresAt - now) / 1000)) : null;
  const armadilloOnPile = game.pile.some((e) => !e.hidden && e.card?.specialId === 'armadillo');
  const promptThemeClass = game.pendingPrompt ? `prompt-bar-${game.pendingPrompt.type}` : 'prompt-bar-default';

  const standings = useMemo(() => {
    const rows = [...game.players]
      .map((p) => ({
        ...p,
        exactBids: p.roundScores.filter((r) => r.bid === r.tricksWon).length,
        rank: 1,
      }))
      .sort((a, b) => Number(a.eliminated ?? false) - Number(b.eliminated ?? false) || b.score - a.score || b.exactBids - a.exactBids || a.name.localeCompare(b.name));
    for (let i = 1; i < rows.length; i++) {
      const tied = rows[i]!.score === rows[i - 1]!.score && Boolean(rows[i]!.eliminated) === Boolean(rows[i - 1]!.eliminated);
      rows[i]!.rank = tied ? rows[i - 1]!.rank : i + 1;
    }
    return rows;
  }, [game.players]);

  const fallbackStandings: StandingEntry[] = standings.map((p) => ({
    playerId: p.id,
    name: p.name,
    score: p.score,
    exactBids: p.exactBids,
    rank: p.rank,
  }));

  const activeRules = normalizeSpecialRules(game.settings.specialRules, game.settings.mode);
  const roundCap = game.maxRounds || MAX_ROUNDS;
  const progressSegments = activeRules.battleRoyale ? Math.max(10, game.roundNumber) : roundCap;

  const feedItems = useMemo(
    () =>
      [
        ...(hideLogs
          ? []
          : game.eventLog.slice(-30).map((entry) => ({
              id: `log-${entry.id}`,
              isLog: true,
              gifId: undefined,
              spectator: undefined,
              senderName: '',
              text: entry.message,
              timestamp: entry.timestamp,
            }))),
        ...chatMessages.map((m) => ({
          id: `chat-${m.id}`,
          isLog: false,
          senderName: m.senderName,
          text: m.text,
          timestamp: m.timestamp,
          gifId: m.gifId,
          spectator: m.spectator,
        })),
      ].sort((a, b) => a.timestamp - b.timestamp),
    [hideLogs, game.eventLog, chatMessages]
  );

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [feedItems.length, chatHidden]);

  const handleCardClick = (card: Card) => {
    if (game.phase !== 'PLAYING_TRICK' || !isMyTurn) return;
    if (!game.legalCardIds.includes(card.id)) {
      setShakingCardId(card.id);
      window.setTimeout(() => setShakingCardId(null), 260);
      onToast(
        game.squirrelActive
          ? 'Squirrel active: play a Dragon, Snake, or special card if you have one.'
          : `Must follow ${game.ledSuit ?? ''} suit.`
      );
      return;
    }
    const isTouch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    if (isTouch && stagedCardId !== card.id) {
      setStagedCardId(card.id);
      return;
    }
    playTone('card', muted);
    onEmit('game:play', { roomCode: game.roomCode, cardId: card.id, expectedVersion: game.stateVersion });
  };

  const confirmStagedPlay = () => {
    if (!stagedCardId) return;
    playTone('card', muted);
    onEmit('game:play', { roomCode: game.roomCode, cardId: stagedCardId, expectedVersion: game.stateVersion });
  };

  const riskLimit = activeRules.riskItLimit;
  const risksUsed = me?.risksUsed ?? (me?.riskUsed ? 1 : 0);
  const canRisk = activeRules.riskIt && !activeRules.battleRoyale && risksUsed < riskLimit;
  const options = normalizeTableOptions(game.settings.tableOptions);

  const submitGuess = (bid: number) => {
    onEmit('game:bid', {
      roomCode: game.roomCode,
      bid,
      expectedVersion: game.stateVersion,
      ...(riskToggle && canRisk ? { riskIt: true } : {}),
    });
    setRiskToggle(false);
  };

  // Last five seconds of a timer that is waiting for me.
  const myCountdown = myPrompt ? promptSeconds : isMyTurn ? turnSeconds : null;
  useEffect(() => {
    if (myCountdown !== null && myCountdown > 0 && myCountdown <= 5) playTone('tick', muted);
  }, [myCountdown, muted]);

  // Hold on the winner, then sweep the pile to their seat before the server clears it.
  const winnerId = game.phase === 'TRICK_RESOLUTION' ? game.lastTrickResult?.winnerId : undefined;
  useEffect(() => {
    if (winnerId === undefined || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const flying: HTMLElement[] = [];
    const timer = window.setTimeout(() => {
      const seat = winnerId ? document.querySelector(`[data-seat="${winnerId}"]`)?.getBoundingClientRect() : null;
      for (const el of pileRef.current?.querySelectorAll<HTMLElement>('[data-pile-card]') ?? []) {
        const from = el.getBoundingClientRect();
        // The table area clips its content, so a copy on top of the page makes the trip.
        const copy = el.cloneNode(true) as HTMLElement;
        copy.setAttribute('aria-hidden', 'true');
        copy.classList.remove('lisko-pile-card');
        Object.assign(copy.style, {
          position: 'fixed', left: `${from.x}px`, top: `${from.y}px`, width: `${from.width}px`, margin: '0', zIndex: '45', pointerEvents: 'none',
        });
        document.body.append(copy);
        flying.push(copy);
        el.style.visibility = 'hidden';
        const move = seat
          ? `translate(${seat.x + seat.width / 2 - from.x - from.width / 2}px, ${seat.y + seat.height / 2 - from.y - from.height / 2}px) scale(0.2)`
          : 'scale(0.4)';
        copy.animate?.([{ transform: 'none', opacity: 1 }, { transform: move, opacity: 0.2 }], { duration: 600, easing: 'ease-in', fill: 'forwards' });
      }
    }, 850);
    // Runs when the server clears the pile (650 ms later), or if the player leaves mid-flight.
    return () => {
      window.clearTimeout(timer);
      flying.forEach((el) => el.remove());
    };
  }, [winnerId]);

  // Keyboard: 0–9 to guess, arrows to choose a card, Enter to play it.
  const onKeyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  onKeyRef.current = (e) => {
    const target = e.target as HTMLElement | null;
    if (e.ctrlKey || e.metaKey || e.altKey || target?.closest('input, textarea, [role="dialog"], [role="alertdialog"]')) return;
    if (!isMyTurn || modal || kickTarget || rulesDrawerOpen) return;
    if (game.phase === 'CALLING' && /^[0-9]$/.test(e.key)) {
      const max = me?.handCount ?? 0;
      const typed = typedGuess.current;
      window.clearTimeout(typed.timer);
      const joined = Number(typed.digits + e.key);
      const guess = joined <= max ? joined : Number(e.key);
      typed.digits = '';
      const submit = () => {
        typed.digits = '';
        if (guess <= max && guess !== game.forbiddenBid) submitGuess(guess);
        else onToast(guess > max ? `Guess between 0 and ${max}.` : `You cannot guess ${guess} this time.`);
      };
      // With 10+ cards, "1" may be the start of "10", so wait a moment for a second digit.
      if (guess > 0 && guess * 10 <= max) {
        typed.digits = String(guess);
        typed.timer = window.setTimeout(submit, 700);
      } else submit();
      return;
    }
    if (game.phase !== 'PLAYING_TRICK') return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const legal = sortedHand.filter((c) => game.legalCardIds.includes(c.id));
      if (legal.length === 0) return;
      e.preventDefault();
      const at = legal.findIndex((c) => c.id === stagedCardId);
      const step = e.key === 'ArrowRight' ? 1 : -1;
      const next = at === -1 ? (step === 1 ? 0 : legal.length - 1) : (at + step + legal.length) % legal.length;
      setStagedCardId(legal[next]!.id);
    } else if (e.key === 'Enter' && stagedCardId) {
      e.preventDefault();
      confirmStagedPlay();
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => onKeyRef.current(e);
    const typed = typedGuess.current;
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(typed.timer);
    };
  }, []);
  useEffect(() => {
    // A guess still waiting for its second digit belongs to the old state.
    window.clearTimeout(typedGuess.current.timer);
    typedGuess.current.digits = '';
  }, [game.stateVersion]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    onEmit('room:chat', { roomCode: game.roomCode, text: clean });
    setChatInput('');
    setEmojiOpen(false);
  };

  return (
    <>
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[360px_1fr] xl:grid-cols-[390px_1fr] bg-[#151515] text-white">
        {/* LEFT SIDEBAR: ROUND + PLAYERS + ROOM CHALLENGES + ROOM CHAT */}
        <aside className="bg-[#0e0e0e] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between lg:h-screen lg:sticky lg:top-0">
          <div className="p-5 space-y-4 overflow-y-auto">
            {/* Header */}
            <div ref={menuRef} className="relative flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Room Menu"
                aria-expanded={menuOpen}
                className="p-1 text-white/90 hover:text-[#00a800] cursor-pointer bg-transparent border-0"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-display text-[22px] tracking-wide uppercase leading-none tabular">
                  {activeRules.battleRoyale ? `Round ${game.roundNumber}` : `Round ${game.roundNumber} / ${roundCap}`}
                </h1>
                {options.stopwatch && game.startedAt !== undefined && (
                  <Stopwatch startedAt={game.startedAt} endedAt={game.endedAt} clockOffsetMs={clockOffsetMs} />
                )}
                {game.isSpectator && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/20 text-white whitespace-nowrap">Watching</span>
                )}
                {game.suddenDeath && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#f20601] text-white whitespace-nowrap">
                    Sudden Death
                  </span>
                )}
              </div>

              {menuOpen && (
                <div className="absolute top-8 left-0 z-50 min-w-[230px] border border-white bg-[#151515] shadow-[10px_10px_0_rgba(255,255,255,0.1)]">
                  {onCopyCode && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onCopyCode();
                      }}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 text-[14px] font-bold text-white bg-[#151515] hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                    >
                      <span>Copy Room Code</span>
                      <span className="font-mono text-[12px] tracking-wider opacity-80">{game.roomCode}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setModal('scores');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-white bg-[#151515] hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                  >
                    Scoreboard
                  </button>
                  {options.history !== 'off' && onLoadHistory && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setModal('history');
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-white bg-[#151515] hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                    >
                      Card history
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setPilePopover('helper');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-white bg-[#151515] hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                  >
                    Helper Table
                  </button>
                  {onOpenPreferences && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenPreferences();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-white bg-[#151515] hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                    >
                      Preferences
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLeave();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-white bg-black hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                  >
                    Leave room
                  </button>
                </div>
              )}
            </div>

            {game.teamScores && (
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold tabular">
                <div className="rounded px-2.5 py-1.5 bg-[#e99f00]/20 border border-[#e99f00]/60 text-[#ffd270] flex justify-between">
                  <span>Team A</span>
                  <span>{game.teamScores.A}</span>
                </div>
                <div className="rounded px-2.5 py-1.5 bg-purple-700/25 border border-purple-500/60 text-purple-200 flex justify-between">
                  <span>Team B</span>
                  <span>{game.teamScores.B}</span>
                </div>
              </div>
            )}

            {/* Player Cards */}
            <div className="space-y-1.5">
              {game.players.map((p) => {
                const isTurn = game.turnPlayerId === p.id && (game.phase === 'CALLING' || game.phase === 'PLAYING_TRICK');
                const isMe = p.id === game.myId;
                const isStarter = game.roundStarterPlayerId === p.id;
                return (
                  <div key={p.id} className={`relative ${isStarter ? 'pt-3' : ''}`}>
                    {isStarter && (
                      <span
                        title="Starting player this round"
                        className="absolute top-0 left-[66px] text-[10px] leading-none text-[#d4d4d4]"
                      >
                        ⚑
                      </span>
                    )}
                    <div
                      data-seat={p.id}
                      className={`flex items-center gap-2.5 rounded-[4px] border px-2.5 py-1.5 transition-colors ${
                        p.eliminated
                          ? 'border-white/10 bg-white/[0.02] opacity-45 grayscale'
                          : isTurn
                            ? 'border-[#00a800] bg-[#00a800]/12'
                            : 'border-white/15 bg-white/[0.04]'
                      }`}
                    >
                      <Avatar id={p.avatarId} size={46} className="rounded-[4px]" />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-[13.5px] text-white truncate">{p.name}</span>
                            {isMe && (
                              <span className="px-1.5 py-0.5 rounded-[3px] bg-white/15 text-[#d4d4d4] text-[10.5px] font-bold leading-none shrink-0">
                                You
                              </span>
                            )}
                            {p.team && (
                              <span className={`text-[9.5px] font-bold px-1 rounded leading-tight shrink-0 ${p.team === 'A' ? 'bg-[#e99f00] text-black' : 'bg-purple-700 text-white'}`}>
                                {p.team}
                              </span>
                            )}
                            {p.riskingThisRound && (
                              <span className="text-[9.5px] font-bold px-1 rounded bg-[#ff6600] text-white leading-tight shrink-0">
                                RISK
                              </span>
                            )}
                            {!p.connected && (
                              <span className="w-2 h-2 rounded-full bg-[#f20601] shrink-0" title="Disconnected" />
                            )}
                            {p.botControlled && (
                              <span className="text-[9.5px] font-bold px-1 rounded bg-white/20 text-white leading-tight shrink-0" title="A bot plays until they return">
                                BOT
                              </span>
                            )}
                          </div>
                          <span className="text-[11.5px] text-[#e0e0e0] font-semibold tabular whitespace-nowrap shrink-0">
                            {activeRules.battleRoyale
                              ? p.eliminated
                                ? 'OUT'
                                : '♥'.repeat(Math.max(0, p.lives ?? 0))
                              : `Score: ${p.score}`}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px] tabular">
                          {p.bid !== null || p.bidHidden ? (
                            <span className="text-[#b5b5b5]">
                              Won <strong className="text-white">{p.tricksWon}</strong> / Guess{' '}
                              <strong className="text-white">{p.bidHidden ? '?' : p.bid}</strong>
                            </span>
                          ) : (
                            <span />
                          )}
                          {p.eliminated ? (
                            <span className="text-[10px] font-bold uppercase text-rose-300">Eliminated</span>
                          ) : isTurn ? (
                            <span className="px-2 py-0.5 rounded-[3px] bg-[#00a800] text-white text-[11px] font-bold lowercase leading-tight">
                              {game.phase === 'CALLING' ? 'guessing' : 'playing'}
                            </span>
                          ) : null}
                          {isHost && !isMe && !activeRules.teams && (
                            <button
                              type="button"
                              aria-label={`Kick ${p.name}`}
                              onClick={() => setKickTarget(p)}
                              className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer bg-transparent border-0 p-0"
                            >
                              Kick
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {(game.spectators?.length ?? 0) > 0 && (
              <p className="text-[11.5px] text-[#a5a5a5]">
                Watching: {game.spectators!.map((s) => s.name).join(', ')}
              </p>
            )}

            {/* Room Challenges link */}
            <button
              type="button"
              onClick={() => setModal('challenges')}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#d4d4d4] hover:text-white underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              Room challenges
            </button>
          </div>

          {/* Bottom Section: Room Chat */}
          <div className="px-5 pb-4 pt-2 border-t border-white/10 space-y-2.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setChatHidden(false)}
                className={`px-3 py-1.5 rounded-t-[4px] text-[12px] font-bold uppercase cursor-pointer ${
                  !chatHidden ? 'bg-white/[0.14] text-white' : 'bg-transparent text-[#8a8a8a] hover:text-white'
                }`}
              >
                Room Chat
              </button>
              <button
                type="button"
                onClick={() => setChatHidden((v) => !v)}
                className={`px-3 py-1.5 rounded-t-[4px] text-[12px] font-bold uppercase cursor-pointer ${
                  chatHidden ? 'bg-white/[0.14] text-white' : 'bg-white/[0.06] text-[#9a9a9a] hover:text-white'
                }`}
              >
                {chatHidden ? 'Show' : 'Hide'}
              </button>
            </div>

            {!chatHidden && (
              <>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={hideLogs}
                  onClick={() => setHideLogs((v) => !v)}
                  className="flex items-center gap-2 text-[12px] text-[#e0e0e0] cursor-pointer bg-transparent border-0 p-0"
                >
                  <span className={`w-4 h-4 rounded-[2px] inline-flex items-center justify-center ${hideLogs ? 'bg-[#00a800]' : 'bg-white'}`}>
                    {hideLogs && (
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="2.4">
                        <polyline points="2 6.5 4.8 9.2 10 3" />
                      </svg>
                    )}
                  </span>
                  Hide Logs
                </button>

                <div className="h-[140px] overflow-y-auto space-y-1 text-[12.5px] leading-snug pr-1">
                  {feedItems.length === 0 ? (
                    <p className="text-[#666] text-xs">No messages yet.</p>
                  ) : (
                    feedItems.map((item) =>
                      item.isLog ? (
                        <div key={item.id} className="text-[#a5a5a5]">{item.text}</div>
                      ) : (
                        <ChatLine key={item.id} message={item} />
                      )
                    )
                  )}
                  <div ref={feedEndRef} />
                </div>

                {emojiOpen && (
                  <div className="flex flex-wrap gap-1 rounded-[4px] bg-[#1a1a1a] border border-white/15 p-1.5">
                    {QUICK_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          setChatInput((prev) => `${prev}${em}`);
                          setEmojiOpen(false);
                        }}
                        className="px-1.5 py-0.5 rounded hover:bg-white/10 text-base cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleChatSubmit} className="relative flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEmojiOpen((v) => !v)}
                    aria-label="Insert emoji"
                    className="text-xl leading-none cursor-pointer bg-transparent border-0 p-0"
                  >
                    🙂
                  </button>
                  <GifButton onPick={(gifId) => onEmit('room:chat', { roomCode: game.roomCode, text: '', gifId })} />
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    maxLength={300}
                    placeholder="Type a message…"
                    className="flex-1 min-w-0 rounded-[4px] border border-[#00a800] bg-white/[0.06] px-3 py-2 text-[12.5px] text-white placeholder:text-[#8a8a8a] focus:outline-none focus:ring-1 focus:ring-[#00c400]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-[4px] bg-white/[0.1] hover:bg-[#00a800] text-[12px] font-bold uppercase text-white cursor-pointer transition-colors"
                  >
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </aside>

        {/* RIGHT GAME STAGE */}
        <div className="flex flex-col min-h-screen lg:h-screen lg:overflow-y-auto p-6 sm:p-8">
          {!connected && (
            <div className="mb-4 rounded-[4px] bg-[#ff6600]/20 border border-[#ff6600]/60 px-3 py-1.5 text-xs text-amber-100 text-center">
              Connection lost — reconnecting to Room {game.roomCode}…
            </div>
          )}

          {/* Top Bar: THE PILE + ? + HELPER  |  Trump Color pill */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div ref={pileHeaderRef} className="relative flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-[20px] uppercase text-white leading-none">The Pile</h2>
              <button
                type="button"
                onClick={() => setPilePopover((v) => (v === 'info' ? null : 'info'))}
                aria-label="Pile win priority"
                aria-expanded={pilePopover === 'info'}
                title="Pile win priority"
                className={`w-5 h-5 rounded-full border inline-flex items-center justify-center text-[11px] font-bold cursor-pointer bg-transparent ${
                  pilePopover === 'info' ? 'border-white text-white' : 'border-white/50 text-[#d4d4d4] hover:border-white hover:text-white'
                }`}
              >
                ?
              </button>
              <button
                type="button"
                onClick={() => setPilePopover((v) => (v === 'helper' ? null : 'helper'))}
                aria-expanded={pilePopover === 'helper'}
                className={`inline-flex items-center gap-1.5 font-display text-[17px] uppercase bg-transparent border-0 p-0 cursor-pointer leading-none transition-colors ${
                  pilePopover === 'helper' ? 'text-white' : 'text-[#8a8a8a] hover:text-white'
                }`}
                title="Open card helper table"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                </svg>
                Helper
              </button>

              {game.lastTrick && (
                <button
                  type="button"
                  onClick={() => setPilePopover((v) => (v === 'last' ? null : 'last'))}
                  aria-expanded={pilePopover === 'last'}
                  className="px-2 py-1 rounded-[3px] border border-white/30 hover:border-white text-[11px] font-bold text-[#d4d4d4] hover:text-white cursor-pointer bg-transparent"
                >
                  Last trick
                </button>
              )}
              {pilePopover === 'last' && game.lastTrick && (
                <div
                  role="dialog"
                  aria-label="Last trick"
                  className="absolute top-[calc(100%+10px)] left-0 z-40 w-[min(340px,calc(100vw-3rem))] rounded-[6px] border border-white/15 bg-black/92 p-4 shadow-2xl"
                >
                  <TrickSummary trick={game.lastTrick} names={game.players} />
                </div>
              )}

              {pilePopover === 'info' && (
                <div
                  role="dialog"
                  aria-label="Pile win priority"
                  className="absolute top-[calc(100%+10px)] left-0 z-40 w-[min(320px,calc(100vw-3rem))] rounded-[6px] border border-white/15 bg-black/92 p-5 text-[14px] leading-[1.48] text-white shadow-2xl space-y-3.5"
                >
                  <p>Each player puts 1 card onto the pile.</p>
                  <p>The player with the highest value card wins and earns a trick.</p>
                  <div>
                    <div className="mb-0.5">Win priority:</div>
                    <ol className="list-decimal pl-5 space-y-0.5">
                      <li>Salamander (voids the pile)</li>
                      <li>Komodo Dragon</li>
                      <li>First Dragon</li>
                      <li>First T-Rex</li>
                      <li>Highest Trump</li>
                      <li>Highest First Color</li>
                      <li>First Card</li>
                    </ol>
                  </div>
                  <p>Most Special Cards (like Chameleon or Iguana) do not have a value.</p>
                  <p>If cards are of equal value, the first one wins.</p>
                </div>
              )}

              {pilePopover === 'helper' && (
                <div
                  role="dialog"
                  aria-label="Card helper table"
                  className="absolute top-[calc(100%+10px)] left-0 z-40 w-[min(390px,calc(100vw-3rem))] max-h-[75vh] overflow-y-auto rounded-[6px] border border-black/15 bg-white p-4 shadow-2xl"
                >
                  <HelperTable
                    game={game}
                    onOpenRules={() => {
                      setPilePopover(null);
                      onSetRulesDrawerOpen(true);
                    }}
                  />
                </div>
              )}

              {game.ledSuit && (
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-bold ${SUIT_STYLE[game.ledSuit].badge}`}>
                  <SuitEmblem suit={game.ledSuit} className="w-3 h-3" /> Lead: {SUIT_STYLE[game.ledSuit].label}
                </span>
              )}
              {game.swapMode && (
                <span className="px-2 py-0.5 rounded bg-[#6767ff]/30 border border-[#6767ff] text-white text-[11px] font-bold">
                  {game.swapMode === 'dragons_to_snakes' ? 'Dragons → Snakes' : 'Snakes → Dragons'}
                </span>
              )}
              {game.hedgehogActive && (
                <span className="px-2 py-0.5 rounded border border-[#f20601] bg-[#f20601]/20 text-rose-100 text-[11px] font-bold">
                  Hedgehog active
                </span>
              )}
              {game.squirrelActive && (
                <span className="px-2 py-0.5 rounded border border-[#ff6600] bg-[#ff6600]/20 text-amber-100 text-[11px] font-bold">
                  Squirrel active
                </span>
              )}
            </div>

            {game.trumpColor && (
              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[3px] text-[12px] font-bold ${TRUMP_PILL_CLASS[game.trumpColor]}`}>
                <SuitEmblem suit={game.trumpColor} className="w-3.5 h-3.5" />
                Trump Color — {SUIT_STYLE[game.trumpColor].label}
              </div>
            )}
          </div>

          {/* Open Center Pile Area */}
          <main ref={pileRef} className="relative flex-1 min-h-[220px] flex flex-wrap items-start content-center gap-3.5 py-6">
            <FxOverlay moment={moment} />
            {game.pile.map((entry, idx) => {
              const owner = game.players.find((p) => p.id === entry.playerId);
              const isLast = idx === game.pile.length - 1;
              const isWinner =
                game.phase === 'TRICK_RESOLUTION' && Boolean(entry.card && entry.card.id === game.lastTrickResult?.winningCardId);
              const isLost = game.phase === 'TRICK_RESOLUTION' && !game.lastTrickResult?.voided && !isWinner;
              const leading =
                game.phase !== 'TRICK_RESOLUTION' &&
                Boolean(entry.card && entry.card.id === game.leadingCardId && !entry.hidden && !entry.destroyed);
              const isMagic = Boolean(game.swapMode && entry.card && (entry.card.kind === 'dragon' || entry.card.kind === 'snake'));
              const isCrocAmbush = Boolean(entry.destroyed && entry.card && game.mySnaredCardIds.includes(entry.card.id));
              const wasHiddenUnderAnaconda =
                game.phase === 'TRICK_RESOLUTION' && Boolean(entry.card) && !entry.hidden && wasHiddenPlayersRef.current.has(entry.playerId);

              return (
                <div key={`${entry.playerId}-${entry.card?.id ?? idx}`} data-pile-card className="lisko-pile-card flex flex-col items-center gap-1.5">
                  <CardView
                    card={entry.card}
                    hidden={entry.hidden}
                    isDestroyed={entry.destroyed}
                    destroyedBy={entry.destroyedBy}
                    isCrocAmbush={isCrocAmbush}
                    isLeading={leading}
                    isWinner={isWinner}
                    isLost={isLost}
                    isMagic={isMagic}
                    isAnacondaBurst={wasHiddenUnderAnaconda}
                    isArmadilloBorder={armadilloOnPile && entry.card?.specialId === 'armadillo'}
                    isReplacementRaccoon={entry.isReplacementRaccoon}
                    colorblindMode={colorblindMode}
                  />
                  <span className="text-[11px] text-[#d4d4d4] max-w-[105px] truncate">{owner?.name ?? 'Player'}</span>
                  {isLast && (
                    <div className="flex items-center gap-0.5 pt-0.5">
                      {REACTION_EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => onEmit('social:reaction', { roomCode: game.roomCode, emoji, cardId: entry.card?.id })}
                          className="px-1 py-0.5 rounded bg-white/10 hover:bg-white/20 text-sm cursor-pointer transition-transform active:scale-90"
                          aria-label={`React ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pointer-events-none absolute top-2 right-0 flex flex-col gap-1 items-end">
              {floatingReactions.map((r) => (
                <div key={r.id} className="px-2.5 py-0.5 rounded bg-black/90 border border-white/20 text-xs text-white shadow">
                  {r.senderName} {r.emoji}
                </div>
              ))}
            </div>
          </main>

          {/* Action / Guessing Card */}
          <div
            className={`w-full max-w-[540px] rounded-[3px] overflow-hidden transition-colors ${
              game.phase === 'AWAITING_PROMPT'
                ? promptThemeClass
                : game.phase === 'TRICK_RESOLUTION'
                  ? game.lastTrickResult?.voided
                    ? 'bg-[#632d78]/50'
                    : 'bg-[#00a800]'
                  : isMyTurn && (game.phase === 'CALLING' || game.phase === 'PLAYING_TRICK')
                    ? 'bg-[#00a800]'
                    : 'bg-white/[0.06] border border-white/12'
            }`}
          >
            {game.phase === 'CALLING' && isMyTurn && (
              <>
                {canRisk && (
                  <div className="bg-[#008e00] px-4 py-3 border-b border-white/15">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={riskToggle}
                      onClick={() => setRiskToggle((v) => !v)}
                      className="flex items-start gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer w-full"
                    >
                      <span className={`pref-check mt-[2px] ${riskToggle ? 'bg-black' : 'bg-white'}`}>
                        {riskToggle && (
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="2 6.5 4.8 9.2 10 3" />
                          </svg>
                        )}
                      </span>
                      <span className="text-[12.5px] leading-snug text-white">
                        <strong className="block text-[13.5px]">Risk it?</strong>
                        <span className="block">
                          {riskLimit === 1 ? 'You can do this once per game' : `${riskLimit - risksUsed} of ${riskLimit} left this game`}
                          {activeRules.secretRisking ? ' (secretly)' : ''}.
                        </span>
                        <span className="block">
                          If you guess correctly this round, you get <strong>2×</strong> points. Otherwise you lose <strong>4×</strong> as much.
                        </span>
                      </span>
                    </button>
                  </div>
                )}

                <div className="px-4 py-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-white">
                    <span>
                      <strong>Your turn — guess exact tricks</strong>. How many tricks (piles) will you take?
                    </span>
                    {turnSeconds !== null && (
                      <span className="px-1.5 py-0.5 rounded bg-black/40 text-[11px] font-bold tabular">{turnSeconds}s</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {Array.from({ length: (me?.handCount ?? game.roundNumber) + 1 }, (_, b) => {
                      const blocked = game.forbiddenBid === b;
                      return (
                        <button
                          key={b}
                          type="button"
                          disabled={blocked}
                          onClick={() => submitGuess(b)}
                          className={`min-w-[34px] h-[34px] rounded-[3px] border text-[13px] font-bold tabular transition-colors ${
                            blocked
                              ? 'border-white/20 bg-black/35 text-white/45 line-through cursor-not-allowed'
                              : 'border-white/30 bg-[#1a1a1a] hover:bg-black text-white cursor-pointer'
                          }`}
                        >
                          {b}
                        </button>
                      );
                    })}
                  </div>
                  {(activeRules.secretGuessing || !activeRules.guessRestriction || game.roundNumber > 1) && (
                    <div className="text-[11px] text-white/90">
                      {activeRules.secretGuessing
                        ? 'Secret guessing: guesses stay hidden until everyone guesses.'
                        : !activeRules.guessRestriction
                          ? 'Guess restriction is off.'
                          : 'Total guesses cannot equal cards dealt.'}
                    </div>
                  )}
                </div>
              </>
            )}

            {game.phase === 'CALLING' && !isMyTurn && (
              <div className="px-4 py-3 flex items-center justify-between gap-2 text-[12.5px] text-[#e0e0e0]">
                <span>
                  Waiting for <strong className="text-white">{game.players.find((p) => p.id === game.turnPlayerId)?.name ?? 'player'}</strong> to guess…
                </span>
                {turnSeconds !== null && (
                  <span className="px-1.5 py-0.5 rounded bg-black/40 text-white text-[11px] font-bold tabular">{turnSeconds}s</span>
                )}
              </div>
            )}

            {game.phase === 'PLAYING_TRICK' && (
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-white">
                {stagedCard ? (
                  <>
                    <span className="truncate">{describeCard(stagedCard)}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button type="button" onClick={() => setStagedCardId(null)} className="px-2.5 py-1 rounded bg-black/35 text-white cursor-pointer">
                        Cancel
                      </button>
                      <button type="button" onClick={confirmStagedPlay} className="px-3 py-1 rounded bg-[#1a1a1a] hover:bg-black text-white font-bold uppercase cursor-pointer">
                        Play Card
                      </button>
                    </div>
                  </>
                ) : isMyTurn ? (
                  <>
                    <span className="font-bold">Your turn to play a card</span>
                    <span className="tabular flex items-center gap-2 text-white/95">
                      {turnSeconds !== null && (
                        <span className="px-1.5 py-0.5 rounded bg-black/40 text-white font-bold">{turnSeconds}s</span>
                      )}
                      <span>
                        Won <strong>{me?.tricksWon ?? 0}</strong> / Guessed <strong>{me?.bid ?? 0}</strong>
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[#e0e0e0]">
                      Waiting for <strong className="text-white">{game.players.find((p) => p.id === game.turnPlayerId)?.name}</strong> to play…
                    </span>
                    {turnSeconds !== null && (
                      <span className="px-1.5 py-0.5 rounded bg-black/40 text-white font-bold tabular">{turnSeconds}s</span>
                    )}
                  </>
                )}
              </div>
            )}

            {game.phase === 'AWAITING_PROMPT' && (
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-white">
                <span className="font-bold uppercase">
                  {myPrompt ? myPrompt.title : `Waiting for ${promptOwner?.name ?? 'player'}…`}
                </span>
                <span className="px-2 py-0.5 rounded bg-black/40 text-white font-bold tabular">{promptSeconds}s</span>
              </div>
            )}

            {game.phase === 'TRICK_RESOLUTION' && game.lastTrickResult && (
              <div className="px-4 py-3 text-[13px] font-bold text-white uppercase">
                {game.lastTrickResult.voided
                  ? game.pile.some((e) => !e.destroyed && e.card?.specialId === 'salamander')
                    ? 'Salamander voided the pile — no winner!'
                    : 'Every card was destroyed — no winner!'
                  : `${game.players.find((p) => p.id === game.lastTrickResult?.winnerId)?.name ?? 'Player'} won (+${game.lastTrickResult.tricksAwarded} trick${game.lastTrickResult.tricksAwarded === 1 ? '' : 's'})`}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2.5" aria-label="Quick reactions">
            {QUICK_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => onEmit('social:reaction', { roomCode: game.roomCode, emoji: phrase })}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[11.5px] text-white cursor-pointer transition-transform active:scale-95"
              >
                {phrase}
              </button>
            ))}
          </div>

          {/* Bottom: YOUR HAND */}
          {me && (
            <section className="pt-5 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-display text-[20px] uppercase text-white leading-none">Your Hand</h2>
                {onOpenSpecialCards && (
                  <button
                    type="button"
                    onClick={onOpenSpecialCards}
                    className="inline-flex items-center gap-1 text-[12px] text-[#b8b8b8] hover:text-white underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    Special cards
                  </button>
                )}
                <label className="inline-flex items-center gap-1.5 text-[12px] text-[#b8b8b8]">
                  Sort
                  <select
                    value={sortMode}
                    onChange={(e) => {
                      const next = e.target.value as SortMode;
                      setSortMode(next);
                      try {
                        localStorage.setItem(SORT_KEY, next);
                      } catch {}
                      e.target.blur();
                    }}
                    className="rounded-[3px] border border-white/30 bg-[#1e1e1e] px-1.5 py-1 text-[12px] text-white cursor-pointer"
                  >
                    {SORT_MODES.map(([id, label]) => (
                      <option key={id} value={id}>{label}</option>
                    ))}
                  </select>
                </label>
                <span className="ml-auto text-[11.5px] text-[#8a8a8a] tabular">
                  Deck: {game.deckCount} card{game.deckCount === 1 ? '' : 's'} remaining
                </span>
              </div>
              <div className="flex flex-wrap justify-start gap-2.5">
                {sortedHand.map((card) => {
                  const legal = game.phase === 'PLAYING_TRICK' && isMyTurn && game.legalCardIds.includes(card.id);
                  const dimmed = game.phase === 'PLAYING_TRICK' && isMyTurn && !legal;
                  const isTrump = card.kind === 'number' && card.color === game.trumpColor;
                  return (
                    <CardView
                      key={card.id}
                      card={card}
                      isLegal={legal}
                      isDimmed={dimmed}
                      isTrump={isTrump}
                      isSelected={stagedCardId === card.id}
                      isShaking={shakingCardId === card.id}
                      colorblindMode={colorblindMode}
                      onClick={() => handleCardClick(card)}
                    />
                  );
                })}
                {sortedHand.length === 0 && <span className="text-xs text-[#777] py-6">Hand empty</span>}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Prompt Modal */}
      {myPrompt && (
        <div className="fixed inset-0 z-70 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-[8px] border border-white/20 bg-[#151515] overflow-hidden shadow-2xl">
            <div className={`${promptThemeClass} px-5 py-3 flex items-center justify-between gap-2 border-b border-white/15`}>
              <h2 className="font-display text-base text-white uppercase">{myPrompt.title}</h2>
              <span className="px-2 py-0.5 rounded bg-black/45 text-white text-xs font-bold tabular">{promptSeconds}s</span>
            </div>
            <div className="p-5 flex flex-wrap justify-center gap-2.5">
              {(myPrompt.options ?? []).map((opt) =>
                opt.card ? (
                  <div key={opt.id} className="flex flex-col items-center gap-1">
                    <CardView
                      card={opt.card}
                      isLegal
                      onClick={() =>
                        onEmit('game:prompt_reply', { roomCode: game.roomCode, promptId: myPrompt.promptId, optionId: opt.id })
                      }
                    />
                    {opt.ownerName && <span className="text-[11px] text-[#d4d4d4]">{opt.ownerName}</span>}
                  </div>
                ) : (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onEmit('game:prompt_reply', { roomCode: game.roomCode, promptId: myPrompt.promptId, optionId: opt.id })
                    }
                    className="px-4 py-3 rounded-[5px] border border-[#00a800] bg-[#00a800]/20 hover:bg-[#00a800] text-sm font-bold text-white cursor-pointer"
                  >
                    {opt.label}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Scores / Challenges Modals */}
      {modal && (
        <div className="fixed inset-0 z-70 bg-black/75 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-[6px] border border-white/20 bg-[#151515] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/12 pb-3">
              <h2 className="font-display text-lg uppercase text-white">
                {modal === 'scores' ? 'Scoreboard' : modal === 'history' ? 'Card History' : 'Room Challenges'}
              </h2>
              <button type="button" onClick={() => setModal(null)} className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer">
                Close
              </button>
            </div>

            {modal === 'history' && onLoadHistory && (
              <HistoryPanel
                players={game.players}
                version={`${game.roundNumber}-${game.phase === 'ROUND_SCORING' || game.phase === 'GAME_OVER'}-${options.history === 'live' ? (game.lastTrick ? game.stateVersion : 0) : ''}`}
                liveAllowed={options.history === 'live'}
                load={onLoadHistory}
              />
            )}

            {modal === 'scores' && (
              <div className="space-y-3 text-xs tabular">
                <div className="segmented-progress" aria-label={`Round ${game.roundNumber}`}>
                  {Array.from({ length: progressSegments }, (_, i) => {
                    const r = i + 1;
                    const bg = r < game.roundNumber ? '#00a800' : r === game.roundNumber ? '#ffdd00' : undefined;
                    return <div key={r} className="item" style={bg ? { backgroundColor: bg } : undefined} />;
                  })}
                </div>
                {standings.map((p) => (
                  <div key={p.id} className="rounded-[5px] border border-white/12 bg-white/[0.04] p-2.5 space-y-1.5">
                    <div className="flex justify-between font-bold text-white">
                      <span>#{p.rank} {p.name}</span>
                      <span className="text-[#8ef27b]">{p.score} pts</span>
                    </div>
                    <div className="flex flex-wrap gap-1 text-[10.5px]">
                      {p.roundScores.map((r) => (
                        <span key={r.roundNumber} className={`px-1.5 py-0.5 rounded ${r.delta > 0 ? 'bg-[#00a800]/25 text-[#8ef27b]' : 'bg-[#f20601]/25 text-rose-200'}`}>
                          R{r.roundNumber}: {r.delta >= 0 ? `+${r.delta}` : r.delta}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {modal === 'challenges' && (
              <div className="space-y-2.5">
                <p className="text-xs text-[#b8b8b8]">
                  {activeRules.pointsForChallenges
                    ? 'All challenges can be completed once per player, per game.'
                    : 'Points for challenges are disabled in this room (challenges still complete with no points).'}
                </p>
                {CHALLENGE_IDS.map((id) => {
                  const meta = CHALLENGE_META[id];
                  const done = Boolean(me?.completedChallenges?.includes(id));
                  return (
                    <div key={id} className="rounded-[4px] border border-white/15 bg-white/[0.03] px-3.5 py-2.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-bold text-white">
                          {meta.name}{' '}
                          <span className="font-normal text-[#9e9e9e]">
                            {activeRules.pointsForChallenges ? `+${meta.points} points` : '(no points)'}
                          </span>
                        </span>
                        {done && (
                          <span className="px-1.5 py-0.5 rounded bg-[#00a800] text-white text-[10px] font-bold uppercase">
                            Done
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-[#c5c5c5]">{meta.desc}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {kickTarget && (
        <div className="fixed inset-0 z-90 bg-black/80 flex items-center justify-center p-4" onClick={() => setKickTarget(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="kick-title"
            className="w-full max-w-[360px] rounded-[6px] border border-white/20 bg-[#151515] p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="kick-title" className="font-display text-[20px] uppercase text-white leading-tight break-words">Kick {kickTarget.name}?</h2>
            <p className="text-[13.5px] text-[#c5c5c5] leading-snug">
              {game.phase === 'GAME_OVER' || game.phase === 'ROUND_SCORING' || kickTarget.eliminated
                ? 'They lose their seat and cannot come back to this game.'
                : `They lose their seat, and round ${game.roundNumber} is dealt again. Scores from earlier rounds stay.`}
            </p>
            <div className="flex items-center gap-2.5">
              <button type="button" onClick={() => setKickTarget(null)} className="flex-1 rounded-[4px] border border-white/25 hover:border-white text-white py-2.5 text-[12.5px] font-bold uppercase cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onEmit('room:kick', { roomCode: game.roomCode, targetPlayerId: kickTarget.id });
                  setKickTarget(null);
                }}
                className="flex-1 rounded-[4px] bg-[#f20601] hover:bg-[#ff2b26] text-white py-2.5 text-[12.5px] font-bold uppercase cursor-pointer"
              >
                Kick
              </button>
            </div>
          </div>
        </div>
      )}

      {game.phase === 'ROUND_SCORING' && (
        <RoundScoringModal
          game={game}
          standings={standings}
          me={me}
          isHost={isHost}
          onNextRound={() => onEmit('game:next_round', { roomCode: game.roomCode })}
        />
      )}

      {game.phase === 'GAME_OVER' && (
        <PodiumModal
          game={game}
          fallbackStandings={fallbackStandings}
          isHost={isHost}
          onLeave={onLeave}
          onRematch={() => onEmit('game:start', { roomCode: game.roomCode })}
          onToast={onToast}
        />
      )}

      {rulesDrawerOpen && (
        <div className="fixed inset-0 z-70 bg-black/60 flex justify-end" onClick={() => onSetRulesDrawerOpen(false)}>
          <div className="w-full max-w-sm bg-[#151515] border-l border-white/15 h-full p-4 overflow-y-auto space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/15 pb-2">
              <h2 className="font-display text-base text-white uppercase">Rules</h2>
              <button type="button" onClick={() => onSetRulesDrawerOpen(false)} className="px-2 py-1 text-xs text-[#8a8a8a] hover:text-white cursor-pointer">
                Close
              </button>
            </div>
            <div className="space-y-3 text-xs text-[#d4d4d4]">
              <ul className="list-disc pl-4 space-y-1">
                <li>10 rounds. Random trump color each round.</li>
                <li>Exact guess = <strong>+20 + 10 × tricks</strong>; miss = <strong>−10 × |diff|</strong>.</li>
                <li>Classic Hook Rule: total ≠ cards dealt (exempt Round 1).</li>
                <li><strong>Salamander (void) → Komodo → First Dragon → T-Rex → Highest Trump → Highest Lead → First Snake-tier</strong>.</li>
              </ul>
              <div className="space-y-1.5">
                {SPECIAL_CARD_IDS.map((id) => {
                  const m = SPECIAL_CARD_META[id];
                  return (
                    <div key={id} className="rounded border border-white/10 bg-white/[0.04] p-2">
                      <div className="font-bold text-white">{m.name}</div>
                      <div className="text-[11px] text-[#9a9a9a]">{m.summary}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
