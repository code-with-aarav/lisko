import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CHALLENGE_IDS,
  CHALLENGE_META,
  CHAOS_TWISTS,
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
import { CrewImage, useCrewMember } from '../crew/CrewContext';
import { Avatar } from './Avatar';
import { CardView, SUIT_STYLE, SuitEmblem, describeCard } from './CardView';
import { ChatLine, GifButton } from './ChatExtras';
import { ChaosReveal } from './ChaosReveal';
import { FxOverlay, SHAKES } from './FxOverlay';
import { HelperTable } from './HelperTable';
import { HistoryPanel, TrickSummary } from './HistoryViews';
import { PodiumModal } from './PodiumModal';
import { exactStreak, targetState } from './playerStatus';
import { RoundScoringModal } from './RoundScoringModal';
import { Stopwatch } from './Stopwatch';

const QUICK_EMOJIS = ['😄', '🔥', '😂', '😱', '👏', '💀', '🦎', '🎉'] as const;
const SUIT_ORDER: Record<Suit, number> = { red: 0, blue: 1, green: 2, yellow: 3 };

/** Light the table in the trump color. */
const TRUMP_GLOW: Record<Suit, string> = { red: '#a01818', blue: '#1b46b8', green: '#1f7a18', yellow: '#9a7f00' };
/** Cards land slightly askew, like a real pile. */
const TILT = [-5, 4, -2, 6, -4, 3];

const TRUMP_PILL_CLASS: Record<Suit, string> = {
  red: 'bg-[#d92626] text-ink',
  blue: 'bg-[#1e5bd9] text-ink',
  green: 'bg-[#49b400] text-ink',
  yellow: 'bg-sun text-black',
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

/** A player's face at the table: a friend's cartoon on their colour, or an animal avatar. */
function SeatFace({ avatarId, lively }: { avatarId: Parameters<typeof Avatar>[0]['id']; lively: boolean }) {
  const friend = useCrewMember(avatarId);
  if (!friend) return <Avatar id={avatarId} size={56} className="border-0 border-r-2" />;
  return (
    <span className="shrink-0 w-[56px] h-[56px] flex items-end justify-center overflow-hidden border-r-2 border-ink" style={{ background: friend.color }}>
      <CrewImage photo={friend.avatar} alt="" eager className={`h-[54px] w-auto max-w-none ${lively ? 'lk-pop' : ''}`} />
    </span>
  );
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
    const feed = feedEndRef.current?.parentElement;
    if (feed) feed.scrollTop = feed.scrollHeight;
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
      <div className="min-h-screen grid grid-cols-1 content-start lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_minmax(0,1fr)] lg:h-screen bg-white text-ink">
        {/* TOP: ROUND + PLAYERS. RIGHT (below the hand on a phone): ROOM CHAT */}
        <aside className="contents">
          <div className="relative order-1 lg:col-span-2">
            {/* Header */}
            <div ref={menuRef} className="relative flex items-center gap-3 bg-ink text-white h-[52px] px-3 pr-[120px]">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="Room Menu"
                aria-expanded={menuOpen}
                className="p-1 text-white hover:text-sun cursor-pointer bg-transparent border-0"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-display text-[22px] leading-none tabular text-white">
                  {activeRules.battleRoyale ? `Round ${game.roundNumber}` : `Round ${game.roundNumber} / ${roundCap}`}
                </h1>
                {options.stopwatch && game.startedAt !== undefined && (
                  <Stopwatch startedAt={game.startedAt} endedAt={game.endedAt} clockOffsetMs={clockOffsetMs} />
                )}
                {game.isSpectator && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-ink/5 text-ink whitespace-nowrap">Watching</span>
                )}
                {game.suddenDeath && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 bg-ink text-white whitespace-nowrap">
                    Sudden Death
                  </span>
                )}
              </div>

              {menuOpen && (
                <div className="absolute top-8 left-0 z-50 min-w-[230px] border border-ink bg-white shadow-[10px_10px_0_rgba(255,255,255,0.1)]">
                  {onCopyCode && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onCopyCode();
                      }}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 text-[14px] font-bold text-ink bg-white hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                    >
                      <span>Copy Room Code</span>
                      <span className="font-mono text-[12px] opacity-80">{game.roomCode}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setModal('scores');
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-ink bg-white hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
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
                      className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-ink bg-white hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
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
                    className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-ink bg-white hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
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
                      className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-ink bg-white hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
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
                    className="w-full flex items-center gap-3 px-4 py-3 text-[14px] font-bold text-ink bg-white hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                  >
                    Leave room
                  </button>
                </div>
              )}
            </div>

            {game.teamScores && (
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold tabular">
                <div className=" px-2.5 py-1.5 bg-[#e99f00]/20 border border-ink text-ink flex justify-between">
                  <span>Team A</span>
                  <span>{game.teamScores.A}</span>
                </div>
                <div className=" px-2.5 py-1.5 bg-purple-700/25 border border-ink text-ink flex justify-between">
                  <span>Team B</span>
                  <span>{game.teamScores.B}</span>
                </div>
              </div>
            )}

            {/* Player Cards */}
            <div
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[repeat(var(--seats),minmax(0,1fr))] gap-1 bg-ink border-y-[6px] border-ink"
              style={{ ['--seats' as string]: Math.min(game.players.length, 8) }}
            >
              {game.players.map((p) => {
                const target = game.phase === 'CALLING' ? null : targetState(p);
                const streak = exactStreak(p.roundScores);
                const isTurn = game.turnPlayerId === p.id && (game.phase === 'CALLING' || game.phase === 'PLAYING_TRICK');
                const isMe = p.id === game.myId;
                const isStarter = game.roundStarterPlayerId === p.id;
                return (
                  <div key={p.id} className="relative min-w-0">
                    <div
                      data-seat={p.id}
                      className={`h-full flex items-center gap-2 pr-2 transition-colors ${
                        p.eliminated ? 'bg-white opacity-45 grayscale' : isTurn ? 'bg-sun' : 'bg-white'
                      }`}
                    >
                      <SeatFace avatarId={p.avatarId} lively={isTurn} />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-black text-[15px] text-ink truncate">{p.name}</span>
                            {isMe && (
                              <span className="hidden sm:inline px-1.5 py-0.5 bg-ink/5 text-ink/70 text-[10.5px] font-bold leading-none shrink-0">
                                You
                              </span>
                            )}
                            {isStarter && (
                              <span title="Starting player this round" className="text-[10px] leading-none text-ink/70 shrink-0">
                                ⚑
                              </span>
                            )}
                            {streak >= 2 && (
                              <span title={`${streak} exact guesses in a row`} className="text-[11px] font-bold leading-none shrink-0">
                                🔥{streak}
                              </span>
                            )}
                            {p.team && (
                              <span className={`text-[9.5px] font-bold px-1 leading-tight shrink-0 ${p.team === 'A' ? 'bg-[#e99f00] text-black' : 'bg-purple-700 text-white'}`}>
                                {p.team}
                              </span>
                            )}
                            {p.riskingThisRound && (
                              <span className="text-[9.5px] font-bold px-1 bg-sun text-ink leading-tight shrink-0">
                                RISK
                              </span>
                            )}
                            {!p.connected && (
                              <span className="w-2 h-2 rounded-full bg-ink shrink-0" title="Disconnected" />
                            )}
                            {p.botControlled && (
                              <span className="text-[9.5px] font-bold px-1 bg-ink/5 text-ink leading-tight shrink-0" title="A bot plays until they return">
                                BOT
                              </span>
                            )}
                          </div>
                          <span className="text-[11.5px] text-ink font-semibold tabular whitespace-nowrap shrink-0">
                            {activeRules.battleRoyale
                              ? p.eliminated
                                ? 'OUT'
                                : '♥'.repeat(Math.max(0, p.lives ?? 0))
                              : <><span className="hidden lg:inline">Score: </span>{p.score}</>}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] tabular">
                          {p.bid !== null || p.bidHidden ? (
                            <span className="text-ink/70 whitespace-nowrap">
                              Won <strong className="text-ink">{p.tricksWon}</strong> / Guess{' '}
                              <strong className="text-ink">{p.bidHidden ? '?' : p.bid}</strong>
                            </span>
                          ) : (
                            <span />
                          )}
                          {p.eliminated ? (
                            <span className="text-[10px] font-bold text-ink">Eliminated</span>
                          ) : isTurn ? (
                            <span className="px-2 py-0.5 bg-hot text-ink text-[11px] font-bold lowercase leading-tight">
                              {game.phase === 'CALLING' ? 'guessing' : 'playing'}
                            </span>
                          ) : target ? (
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase leading-tight whitespace-nowrap ${
                                target.kind === 'on' ? 'bg-[#8ef27b] text-black' : target.kind === 'over' ? 'bg-ink text-white' : 'bg-ink/5 text-ink'
                              }`}
                            >
                              {target.kind === 'on' ? 'On target' : target.kind === 'over' ? `Over by ${target.by}` : `Needs ${target.count}`}
                            </span>
                          ) : null}
                          {isHost && !isMe && !activeRules.teams && (
                            <button
                              type="button"
                              aria-label={`Kick ${p.name}`}
                              onClick={() => setKickTarget(p)}
                              title={`Kick ${p.name}`}
                              className="px-1 text-[13px] leading-none text-ink/60 hover:text-ink focus-visible:text-ink cursor-pointer bg-transparent border-0"
                            >
                              ✕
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
              <p className="text-[11.5px] text-ink/70">
                Watching: {game.spectators!.map((s) => s.name).join(', ')}
              </p>
            )}

            {/* Room Challenges link */}
            <button
              type="button"
              onClick={() => setModal('challenges')}
              aria-label="Room challenges"
              className="absolute top-0 right-0 h-[52px] px-4 inline-flex items-center gap-1.5 text-[14px] font-black bg-sun text-ink border-0 cursor-pointer"
            >
              <svg className="max-lg:hidden" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span className="max-lg:capitalize"><span className="max-lg:hidden">Room </span>challenges</span>
            </button>
          </div>

          {/* Bottom Section: Room Chat */}
          <div className="order-3 lg:row-start-2 lg:col-start-2 lg:overflow-y-auto bg-white px-4 pb-4 pt-3 border-t-[6px] lg:border-t-0 lg:border-l-[6px] border-ink space-y-2.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setChatHidden(false)}
                className={`px-3 py-1.5  text-[12px] font-bold uppercase cursor-pointer ${
                  !chatHidden ? 'bg-ink/5 text-ink' : 'bg-transparent text-ink/70 hover:text-ink'
                }`}
              >
                Room Chat
              </button>
              <button
                type="button"
                onClick={() => setChatHidden((v) => !v)}
                className={`px-3 py-1.5  text-[12px] font-bold uppercase cursor-pointer ${
                  chatHidden ? 'bg-ink/5 text-ink' : 'bg-ink/5 text-ink/70 hover:text-ink'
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
                  className="flex items-center gap-2 text-[12px] text-ink cursor-pointer bg-transparent border-0 p-0"
                >
                  <span className={`w-4 h-4 inline-flex items-center justify-center ${hideLogs ? 'bg-hot' : 'bg-white'}`}>
                    {hideLogs && (
                      <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="2.4">
                        <polyline points="2 6.5 4.8 9.2 10 3" />
                      </svg>
                    )}
                  </span>
                  Hide Logs
                </button>

                <div className="h-[140px] lg:h-[calc(100vh-330px)] lg:min-h-[140px] overflow-y-auto space-y-1 text-[12.5px] leading-snug pr-1">
                  {feedItems.length === 0 ? (
                    <p className="text-ink/70 text-xs">No messages yet.</p>
                  ) : (
                    feedItems.map((item) =>
                      item.isLog ? (
                        <div key={item.id} className="text-ink/70">{item.text}</div>
                      ) : (
                        <ChatLine key={item.id} message={item} />
                      )
                    )
                  )}
                  <div ref={feedEndRef} />
                </div>

                {emojiOpen && (
                  <div className="flex flex-wrap gap-1 bg-white border border-ink p-1.5">
                    {QUICK_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          setChatInput((prev) => `${prev}${em}`);
                          setEmojiOpen(false);
                        }}
                        className="px-1.5 py-0.5 hover:bg-ink/5 text-base cursor-pointer"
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
                    className="flex-1 min-w-0 border border-ink bg-ink/5 px-3 py-2 text-[12.5px] text-ink placeholder:text-ink/70 focus:outline-none focus:ring-1 focus:ring-ink"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-ink/5 hover:bg-hot text-[12px] font-bold text-ink cursor-pointer transition-colors"
                  >
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </aside>

        {/* RIGHT GAME STAGE */}
        <div className="order-2 lg:row-start-2 lg:col-start-1 flex flex-col min-w-0 lg:overflow-y-auto px-3 pt-3 pb-4 sm:px-6">
          {!connected && (
            <div className="mb-4 bg-sun border border-ink px-3 py-1.5 text-xs text-ink text-center">
              Connection lost — reconnecting to Room {game.roomCode}…
            </div>
          )}

          {/* Top Bar: THE PILE + ? + HELPER  |  Trump Color pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <div ref={pileHeaderRef} className="relative flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-[20px] text-ink leading-none max-sm:hidden">The Pile</h2>
              <button
                type="button"
                onClick={() => setPilePopover((v) => (v === 'info' ? null : 'info'))}
                aria-label="Pile win priority"
                aria-expanded={pilePopover === 'info'}
                title="Pile win priority"
                className={`w-5 h-5 rounded-full border inline-flex items-center justify-center text-[11px] font-bold cursor-pointer bg-transparent ${
                  pilePopover === 'info' ? 'border-ink text-ink' : 'border-ink text-ink/70 hover:border-ink hover:text-ink'
                }`}
              >
                ?
              </button>
              <button
                type="button"
                onClick={() => setPilePopover((v) => (v === 'helper' ? null : 'helper'))}
                aria-expanded={pilePopover === 'helper'}
                className={`inline-flex items-center gap-1.5 font-display text-[17px] uppercase bg-transparent border-0 p-0 cursor-pointer leading-none transition-colors ${
                  pilePopover === 'helper' ? 'text-ink' : 'text-ink/70 hover:text-ink'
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
                  className="px-2 py-1 border border-ink hover:border-ink text-[11px] font-bold text-ink/70 hover:text-ink cursor-pointer bg-transparent"
                >
                  Last trick
                </button>
              )}
              {pilePopover === 'last' && game.lastTrick && (
                <div
                  role="dialog"
                  aria-label="Last trick"
                  className="absolute top-[calc(100%+10px)] left-0 z-40 w-[min(340px,calc(100vw-3rem))] border border-ink bg-ink/70 p-4 shadow-[6px_6px_0_#0A0A0A]"
                >
                  <TrickSummary trick={game.lastTrick} names={game.players} />
                </div>
              )}

              {pilePopover === 'info' && (
                <div
                  role="dialog"
                  aria-label="Pile win priority"
                  className="absolute top-[calc(100%+10px)] left-0 z-40 w-[min(320px,calc(100vw-3rem))] border border-ink bg-ink/70 p-5 text-[14px] leading-[1.48] text-ink shadow-[6px_6px_0_#0A0A0A] space-y-3.5"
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
                      <li>{game.chaosTwist === 'upside_down' ? 'Lowest' : 'Highest'} Trump</li>
                      <li>{game.chaosTwist === 'upside_down' ? 'Lowest' : 'Highest'} First Color</li>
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
                  className="absolute top-[calc(100%+10px)] left-0 z-40 w-[min(390px,calc(100vw-3rem))] max-h-[75vh] overflow-y-auto border border-ink bg-white p-4 shadow-[6px_6px_0_#0A0A0A]"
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
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 border text-[11px] font-bold ${SUIT_STYLE[game.ledSuit].badge}`}>
                  <SuitEmblem suit={game.ledSuit} className="w-3 h-3" /> Lead: {SUIT_STYLE[game.ledSuit].label}
                </span>
              )}
              {game.swapMode && (
                <span className="px-2 py-0.5 bg-[#6767ff]/30 border border-ink text-ink text-[11px] font-bold">
                  {game.swapMode === 'dragons_to_snakes' ? 'Dragons → Snakes' : 'Snakes → Dragons'}
                </span>
              )}
              {game.hedgehogActive && (
                <span className="px-2 py-0.5 border border-ink bg-hot/20 text-ink text-[11px] font-bold">
                  Hedgehog active
                </span>
              )}
              {game.squirrelActive && (
                <span className="px-2 py-0.5 border border-ink bg-sun text-ink text-[11px] font-bold">
                  Squirrel active
                </span>
              )}
            </div>

            {!game.trumpColor && (
              <div className="inline-flex items-center px-3 py-1.5 rounded-full text-[12px] font-bold bg-ink/5 text-ink">No trump</div>
            )}
            {game.trumpColor && (
              <div key={game.trumpColor} className={`lisko-trump-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-bold ${TRUMP_PILL_CLASS[game.trumpColor]}`}>
                <SuitEmblem suit={game.trumpColor} className="w-3.5 h-3.5" />
                Trump — {SUIT_STYLE[game.trumpColor].label}
              </div>
            )}
          </div>

          {game.chaosTwist && (
            <div className="mt-3 flex items-center gap-2 rounded-full border border-ink bg-[#ffdd00]/12 px-3 py-1.5 text-[12px] text-ink">
              <span aria-hidden="true">{CHAOS_TWISTS[game.chaosTwist].icon}</span>
              <span>
                <strong className="text-ink">{CHAOS_TWISTS[game.chaosTwist].name}.</strong> {CHAOS_TWISTS[game.chaosTwist].desc}
              </span>
            </div>
          )}

          {/* The table */}
          <main
            ref={pileRef}
            style={{ '--glow': game.trumpColor ? TRUMP_GLOW[game.trumpColor] : '#3a3a3a' } as React.CSSProperties}
            className={`lisko-felt relative flex-1 ${game.phase === 'CALLING' ? 'min-h-[84px] sm:min-h-[120px]' : 'min-h-[230px] sm:min-h-[270px]'} my-3 flex flex-wrap items-center content-center justify-center gap-3 sm:gap-4 px-3 pt-6 pb-12 ${
              moment && SHAKES.has(moment.fx) ? 'lisko-quake' : ''
            }`}
          >
            <div className="lisko-felt-mark" aria-hidden="true">
              {game.trumpColor ? <SuitEmblem suit={game.trumpColor} className="w-full h-full" /> : null}
            </div>
            <FxOverlay moment={moment} />
            <ChaosReveal game={game} muted={muted} />
            {game.pile.map((entry, idx) => {
              const owner = game.players.find((p) => p.id === entry.playerId);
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
                <div key={`${entry.playerId}-${entry.card?.id ?? idx}`} data-pile-card className="lisko-pile-card relative flex flex-col items-center gap-1.5">
                  <div style={{ transform: `rotate(${isWinner ? 0 : TILT[idx % TILT.length]}deg)` }} className={isWinner ? 'lisko-winner' : ''}>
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
                  </div>
                  <span className="rounded-full bg-ink/70 px-2 py-0.5 text-[11px] font-bold text-ink max-w-[105px] truncate">{owner?.name ?? 'Player'}</span>
                </div>
              );
            })}

            {game.pile.length > 0 && (
              <div className="absolute bottom-2 inset-x-0 z-10 flex justify-center gap-1">
                {REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => onEmit('social:reaction', { roomCode: game.roomCode, emoji, cardId: game.pile.at(-1)?.card?.id })}
                    className="w-8 h-8 rounded-full bg-ink/70 hover:bg-ink/70 text-base cursor-pointer transition-transform hover:scale-125 active:scale-90"
                    aria-label={`React ${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
              {floatingReactions.map((r) => (
                <div
                  key={r.id}
                  className="lisko-floater"
                  // Spread by id so several at once do not cover each other.
                  style={{ left: `${12 + ((r.id.charCodeAt(0) * 7 + r.id.charCodeAt(1) * 13) % 70)}%` }}
                >
                  <span className={REACTION_EMOJIS.some((e) => e === r.emoji) ? 'text-[44px]' : 'font-display text-[20px]'}>{r.emoji}</span>
                  <span className="rounded-full bg-ink/70 px-2 text-[11px]">{r.senderName}</span>
                </div>
              ))}
            </div>
          </main>

          {/* Action / Guessing Card */}
          <div
            className={`w-full max-w-[900px] mx-auto border-[5px] border-ink overflow-hidden transition-colors ${isMyTurn && (game.phase === 'CALLING' || game.phase === 'PLAYING_TRICK') ? 'lisko-turn' : ''} ${
              game.phase === 'AWAITING_PROMPT'
                ? promptThemeClass
                : game.phase === 'TRICK_RESOLUTION'
                  ? game.lastTrickResult?.voided
                    ? 'bg-[#632d78]/50'
                    : 'bg-hot'
                  : isMyTurn && (game.phase === 'CALLING' || game.phase === 'PLAYING_TRICK')
                    ? 'bg-hot'
                    : 'bg-white'
            }`}
          >
            {game.phase === 'CALLING' && isMyTurn && (
              <>
                {canRisk && (
                  <div className="bg-[#008e00] px-4 py-3 border-b border-ink">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={riskToggle}
                      onClick={() => setRiskToggle((v) => !v)}
                      className="flex items-start gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer w-full"
                    >
                      <span className={`pref-check mt-[2px] ${riskToggle ? 'bg-white' : 'bg-white'}`}>
                        {riskToggle && (
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="2 6.5 4.8 9.2 10 3" />
                          </svg>
                        )}
                      </span>
                      <span className="text-[12.5px] leading-snug text-ink">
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
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink">
                    <span>
                      <strong>Your turn — guess exact tricks</strong>. How many tricks (piles) will you take?
                    </span>
                    {turnSeconds !== null && (
                      <span className="px-1.5 py-0.5 bg-ink/70 text-[11px] font-bold tabular">{turnSeconds}s</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-[5px] bg-ink border-[5px] border-ink">
                    {Array.from({ length: (me?.handCount ?? game.roundNumber) + 1 }, (_, b) => {
                      const blocked = game.forbiddenBid === b;
                      return (
                        <button
                          key={b}
                          type="button"
                          disabled={blocked}
                          onClick={() => submitGuess(b)}
                          className={`flex-1 min-w-[52px] h-[64px] sm:h-[88px] border-0 text-[36px] sm:text-[52px] font-black leading-none tabular transition-[font-stretch] duration-200 [font-stretch:75%] ${
                            blocked ? 'bg-ink/70 text-white/60 line-through cursor-not-allowed' : 'bg-white hover:bg-sun hover:[font-stretch:140%] text-ink cursor-pointer'
                          }`}
                        >
                          {b}
                        </button>
                      );
                    })}
                  </div>
                  {(activeRules.secretGuessing || !activeRules.guessRestriction || game.roundNumber > 1) && (
                    <div className="text-[11px] text-ink/90">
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
              <div className="px-4 py-3 flex items-center justify-between gap-2 text-[12.5px] text-ink">
                <span>
                  Waiting for <strong className="text-ink">{game.players.find((p) => p.id === game.turnPlayerId)?.name ?? 'player'}</strong> to guess…
                </span>
                {turnSeconds !== null && (
                  <span className="px-1.5 py-0.5 bg-ink/70 text-ink text-[11px] font-bold tabular">{turnSeconds}s</span>
                )}
              </div>
            )}

            {game.phase === 'PLAYING_TRICK' && (
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink">
                {stagedCard ? (
                  <>
                    <span className="truncate">{describeCard(stagedCard)}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button type="button" onClick={() => setStagedCardId(null)} className="px-2.5 py-1 bg-ink/70 text-ink cursor-pointer">
                        Cancel
                      </button>
                      <button type="button" onClick={confirmStagedPlay} className="px-3 py-1 bg-white hover:bg-white text-ink font-bold cursor-pointer">
                        Play Card
                      </button>
                    </div>
                  </>
                ) : isMyTurn ? (
                  <>
                    <span className="font-bold">Your turn to play a card</span>
                    <span className="tabular flex items-center gap-2 text-ink/95">
                      {turnSeconds !== null && (
                        <span className="px-1.5 py-0.5 bg-ink/70 text-ink font-bold">{turnSeconds}s</span>
                      )}
                      <span>
                        Won <strong>{me?.tricksWon ?? 0}</strong> / Guessed <strong>{me?.bid ?? 0}</strong>
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-ink">
                      Waiting for <strong className="text-ink">{game.players.find((p) => p.id === game.turnPlayerId)?.name}</strong> to play…
                    </span>
                    {turnSeconds !== null && (
                      <span className="px-1.5 py-0.5 bg-ink/70 text-ink font-bold tabular">{turnSeconds}s</span>
                    )}
                  </>
                )}
              </div>
            )}

            {game.phase === 'AWAITING_PROMPT' && (
              <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-ink">
                <span className="font-bold ">
                  {myPrompt ? myPrompt.title : `Waiting for ${promptOwner?.name ?? 'player'}…`}
                </span>
                <span className="px-2 py-0.5 bg-ink/70 text-ink font-bold tabular">{promptSeconds}s</span>
              </div>
            )}

            {game.phase === 'TRICK_RESOLUTION' && game.lastTrickResult && (
              <div className="px-4 py-3 text-[13px] font-bold text-ink ">
                {game.lastTrickResult.voided
                  ? game.pile.some((e) => !e.destroyed && e.card?.specialId === 'salamander')
                    ? 'Salamander voided the pile — no winner!'
                    : 'Every card was destroyed — no winner!'
                  : `${game.players.find((p) => p.id === game.lastTrickResult?.winnerId)?.name ?? 'Player'} won (+${game.lastTrickResult.tricksAwarded} trick${game.lastTrickResult.tricksAwarded === 1 ? '' : 's'})`}
              </div>
            )}
          </div>

          {/* Bottom: YOUR HAND */}
          {me && (
            <section className="-mx-3 sm:-mx-6 mt-3 px-3 sm:px-6 pt-3 pb-5 space-y-3 bg-hot border-y-[6px] border-ink">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-display text-[24px] text-ink leading-none">Your Hand</h2>
                {onOpenSpecialCards && (
                  <button
                    type="button"
                    onClick={onOpenSpecialCards}
                    className="inline-flex items-center gap-1 text-[12px] text-ink/70 hover:text-ink underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    Special cards
                  </button>
                )}
                <label className="inline-flex items-center gap-1.5 text-[12px] text-ink/70">
                  <span className="max-sm:sr-only">Sort</span>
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
                    className=" border border-ink bg-white px-1.5 py-1 text-[12px] text-ink cursor-pointer"
                  >
                    {SORT_MODES.map(([id, label]) => (
                      <option key={id} value={id}>{label}</option>
                    ))}
                  </select>
                </label>
                <span className="ml-auto text-[11.5px] text-ink/70 tabular max-sm:hidden">
                  Deck: {game.deckCount} card{game.deckCount === 1 ? '' : 's'} remaining
                </span>
              </div>
              <div className="lisko-hand">
                {sortedHand.map((card, i) => {
                  const off = i - (sortedHand.length - 1) / 2;
                  const legal = game.phase === 'PLAYING_TRICK' && isMyTurn && game.legalCardIds.includes(card.id);
                  const dimmed = game.phase === 'PLAYING_TRICK' && isMyTurn && !legal;
                  const isTrump = card.kind === 'number' && card.color === game.trumpColor;
                  return (
                    <div
                      key={card.id}
                      className="lisko-hand-slot"
                      style={{ transform: `translateY(${Math.min(14, off * off * 0.7)}px) rotate(${off * Math.min(2.5, 14 / sortedHand.length)}deg)`, animationDelay: `${i * 45}ms` }}
                    >
                    <CardView
                      card={card}
                      isLegal={legal}
                      isDimmed={dimmed}
                      isTrump={isTrump}
                      isSelected={stagedCardId === card.id}
                      isShaking={shakingCardId === card.id}
                      colorblindMode={colorblindMode}
                      onClick={() => handleCardClick(card)}
                    />
                    </div>
                  );
                })}
                {sortedHand.length === 0 && <span className="text-xs text-ink/70 self-center">Hand empty</span>}
              </div>
            </section>
          )}

          <div className="flex flex-wrap justify-center gap-1.5 pt-2.5" aria-label="Quick reactions">
            {QUICK_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => onEmit('social:reaction', { roomCode: game.roomCode, emoji: phrase })}
                className="px-2.5 py-1 rounded-full bg-ink/5 hover:bg-ink/5 text-[11.5px] text-ink cursor-pointer transition-transform active:scale-95"
              >
                {phrase}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Prompt Modal */}
      {myPrompt && (
        <div className="fixed inset-0 z-70 bg-ink/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg border border-ink bg-white overflow-hidden shadow-[6px_6px_0_#0A0A0A]">
            <div className={`${promptThemeClass} px-5 py-3 flex items-center justify-between gap-2 border-b border-ink`}>
              <h2 className="font-display text-base text-ink ">{myPrompt.title}</h2>
              <span className="px-2 py-0.5 bg-ink/70 text-ink text-xs font-bold tabular">{promptSeconds}s</span>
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
                    {opt.ownerName && <span className="text-[11px] text-ink/70">{opt.ownerName}</span>}
                  </div>
                ) : (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onEmit('game:prompt_reply', { roomCode: game.roomCode, promptId: myPrompt.promptId, optionId: opt.id })
                    }
                    className="px-4 py-3 border border-ink bg-sun hover:bg-hot text-sm font-bold text-ink cursor-pointer"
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
        <div className="fixed inset-0 z-70 bg-ink/70 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto border border-ink bg-white p-5 space-y-4 shadow-[6px_6px_0_#0A0A0A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-ink pb-3">
              <h2 className="font-display text-lg text-ink">
                {modal === 'scores' ? 'Scoreboard' : modal === 'history' ? 'Card History' : 'Room Challenges'}
              </h2>
              <button type="button" onClick={() => setModal(null)} className="px-2.5 py-1 bg-ink/5 hover:bg-ink/5 text-xs font-bold text-ink cursor-pointer">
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
                  <div key={p.id} className=" border border-ink bg-ink/5 p-2.5 space-y-1.5">
                    <div className="flex justify-between font-bold text-ink">
                      <span>#{p.rank} {p.name}</span>
                      <span className="text-ink">{p.score} pts</span>
                    </div>
                    <div className="flex flex-wrap gap-1 text-[10.5px]">
                      {p.roundScores.map((r) => (
                        <span key={r.roundNumber} className={`px-1.5 py-0.5 ${r.delta > 0 ? 'bg-sun text-ink' : 'bg-hot/20 text-ink'}`}>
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
                <p className="text-xs text-ink/70">
                  {activeRules.pointsForChallenges
                    ? 'All challenges can be completed once per player, per game.'
                    : 'Points for challenges are disabled in this room (challenges still complete with no points).'}
                </p>
                {CHALLENGE_IDS.map((id) => {
                  const meta = CHALLENGE_META[id];
                  const done = Boolean(me?.completedChallenges?.includes(id));
                  return (
                    <div key={id} className=" border border-ink bg-ink/5 px-3.5 py-2.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="font-bold text-ink">
                          {meta.name}{' '}
                          <span className="font-normal text-ink/70">
                            {activeRules.pointsForChallenges ? `+${meta.points} points` : '(no points)'}
                          </span>
                        </span>
                        {done && (
                          <span className="px-1.5 py-0.5 bg-hot text-ink text-[10px] font-bold ">
                            Done
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-ink/70">{meta.desc}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {kickTarget && (
        <div className="fixed inset-0 z-90 bg-ink/70 flex items-center justify-center p-4" onClick={() => setKickTarget(null)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="kick-title"
            className="w-full max-w-[360px] border border-ink bg-white p-6 space-y-4 shadow-[6px_6px_0_#0A0A0A]"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="kick-title" className="font-display text-[20px] text-ink leading-tight break-words">Kick {kickTarget.name}?</h2>
            <p className="text-[13.5px] text-ink/70 leading-snug">
              {game.phase === 'GAME_OVER' || game.phase === 'ROUND_SCORING' || kickTarget.eliminated
                ? 'They lose their seat and cannot come back to this game.'
                : `They lose their seat, and round ${game.roundNumber} is dealt again. Scores from earlier rounds stay.`}
            </p>
            <div className="flex items-center gap-2.5">
              <button type="button" onClick={() => setKickTarget(null)} className="flex-1 border border-ink hover:border-ink text-ink py-2.5 text-[12.5px] font-bold cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onEmit('room:kick', { roomCode: game.roomCode, targetPlayerId: kickTarget.id });
                  setKickTarget(null);
                }}
                className="flex-1 bg-ink hover:bg-ink text-white py-2.5 text-[12.5px] font-bold cursor-pointer"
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
        <div className="fixed inset-0 z-70 bg-ink/70 flex justify-end" onClick={() => onSetRulesDrawerOpen(false)}>
          <div className="w-full max-w-sm bg-white border-l border-ink h-full p-4 overflow-y-auto space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-ink pb-2">
              <h2 className="font-display text-base text-ink ">Rules</h2>
              <button type="button" onClick={() => onSetRulesDrawerOpen(false)} className="px-2 py-1 text-xs text-ink/70 hover:text-ink cursor-pointer">
                Close
              </button>
            </div>
            <div className="space-y-3 text-xs text-ink/70">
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
                    <div key={id} className=" border border-ink bg-ink/5 p-2">
                      <div className="font-bold text-ink">{m.name}</div>
                      <div className="text-[11px] text-ink/70">{m.summary}</div>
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
