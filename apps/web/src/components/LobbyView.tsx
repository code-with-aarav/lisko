import { useEffect, useRef, useState } from 'react';
import {
  SPECIAL_CARD_IDS,
  SPECIAL_CARD_META,
  createDefaultDeckSettings,
  normalizeSpecialRules,
  type DeckSettings,
  type RoomChatMessage,
  type RoomSettings,
  type SanitizedGameState,
  type SpecialRulesSettings,
} from '@lisko/shared';
import { Avatar } from './Avatar';
import { ChatLine, GifButton } from './ChatExtras';
import { DeckConfigurator } from './DeckConfigurator';
import { LobbySpecialRules } from './LobbySpecialRules';
import { LobbyTabsContent } from './LobbyTabsContent';
import { UsedDeckPreview } from './UsedDeckPreview';

export type { RoomChatMessage };

type LobbyTab = 'setup' | 'tips' | 'challenges';
type ModeCardId = 'default' | 'beginner' | 'battle_royale' | 'teams' | 'insanity' | 'chaos' | 'custom';

interface LobbyViewProps {
  game: SanitizedGameState;
  connected: boolean;
  isHost: boolean;
  chatMessages: RoomChatMessage[];
  copiedCode: boolean;
  copiedLink: boolean;
  onCopyCode: () => void;
  onCopyLink: () => void;
  onLeave: () => void;
  onKick: (playerId: string) => void;
  onUpdateSettings: (next: RoomSettings) => void;
  onSetTeam: (team: 'A' | 'B', targetPlayerId?: string) => void;
  onStartGame: () => void;
  onSendChat: (text: string, gifId?: string) => void;
  onOpenRules: () => void;
  onOpenPreferences: () => void;
  onChangeNickname: () => void;
  onTakeSeat?: () => void;
}

const QUICK_EMOJIS = ['😄', '🔥', '😂', '😱', '👏', '💀', '🦎', '🎉'] as const;

function buildAllSpecialsDeck(): DeckSettings {
  const base = createDefaultDeckSettings();
  for (const id of SPECIAL_CARD_IDS) {
    base.specials[id] = { enabled: true, count: SPECIAL_CARD_META[id].defaultCount };
  }
  return base;
}

function hasAnySpecialEnabled(deck: DeckSettings): boolean {
  return SPECIAL_CARD_IDS.some((id) => deck.specials[id].enabled && deck.specials[id].count > 0);
}

function allSpecialsEnabled(deck: DeckSettings): boolean {
  return SPECIAL_CARD_IDS.every((id) => deck.specials[id].enabled && deck.specials[id].count > 0);
}

function detectModeCard(settings: RoomSettings, customOpen: boolean): ModeCardId {
  if (customOpen) return 'custom';
  const rules = normalizeSpecialRules(settings.specialRules, settings.mode);
  if (rules.battleRoyale) return 'battle_royale';
  if (rules.teams) return 'teams';
  if (rules.chaosRounds && allSpecialsEnabled(settings.deck)) return 'chaos';
  if (rules.chaosRounds) return 'custom';
  if (allSpecialsEnabled(settings.deck)) return 'insanity';
  if (settings.mode === 'beginner' && !hasAnySpecialEnabled(settings.deck)) return 'beginner';
  if (settings.mode === 'classic' && !hasAnySpecialEnabled(settings.deck)) return 'default';
  return 'custom';
}

export function LobbyView({
  game,
  connected,
  isHost,
  chatMessages,
  copiedCode,
  copiedLink,
  onCopyCode,
  onCopyLink,
  onLeave,
  onKick,
  onUpdateSettings,
  onSetTeam,
  onStartGame,
  onSendChat,
  onOpenRules,
  onOpenPreferences,
  onChangeNickname,
  onTakeSeat,
}: LobbyViewProps) {
  const [tab, setTab] = useState<LobbyTab>('setup');
  const [menuOpen, setMenuOpen] = useState(false);
  const [customExpanded, setCustomExpanded] = useState(false);
  const [chatHidden, setChatHidden] = useState(false);
  const [hideLogs, setHideLogs] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menuOpen]);

  const rules = normalizeSpecialRules(game.settings.specialRules, game.settings.mode);
  const teamACount = game.players.filter((p, i) => (p.team ?? (i % 2 === 0 ? 'A' : 'B')) === 'A').length;
  const teamsInvalid = rules.teams && game.players.length !== 4 && game.players.length !== 6;
  const teamsUnbalanced = rules.teams && !teamsInvalid && teamACount !== game.players.length / 2;
  const canStart = game.players.length >= 2 && !teamsInvalid && !teamsUnbalanced && game.totalDeckSize >= game.minRequiredDeckSize;
  const activeMode = detectModeCard(game.settings, isHost && customExpanded);

  const feedItems = [
    ...(hideLogs
      ? []
      : game.eventLog.slice(-20).map((entry) => ({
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
  ].sort((a, b) => a.timestamp - b.timestamp);

  useEffect(() => {
    const feed = feedEndRef.current?.parentElement;
    if (feed) feed.scrollTop = feed.scrollHeight;
  }, [feedItems.length, chatHidden]);

  const updateRules = (patch: Partial<SpecialRulesSettings>) => {
    if (!isHost) return;
    const next = normalizeSpecialRules({ ...rules, ...patch }, game.settings.mode);
    onUpdateSettings({
      ...game.settings,
      mode: next.guessRestriction && !next.secretGuessing ? 'classic' : 'beginner',
      specialRules: next,
    });
  };

  const selectMode = (id: ModeCardId) => {
    if (id === 'custom') {
      if (isHost) setCustomExpanded(true);
      document.getElementById('lobby-special-cards')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!isHost) return;
    setCustomExpanded(false);
    if (id === 'default') {
      onUpdateSettings({
        ...game.settings,
        mode: 'classic',
        deck: createDefaultDeckSettings(),
        specialRules: normalizeSpecialRules({ guessRestriction: true }, 'classic'),
      });
    } else if (id === 'beginner') {
      onUpdateSettings({
        ...game.settings,
        mode: 'beginner',
        deck: createDefaultDeckSettings(),
        specialRules: normalizeSpecialRules({ guessRestriction: false }, 'beginner'),
      });
    } else if (id === 'battle_royale') {
      updateRules({ battleRoyale: true });
    } else if (id === 'teams') {
      updateRules({ teams: true, battleRoyale: false });
    } else if (id === 'insanity') {
      onUpdateSettings({
        ...game.settings,
        mode: 'classic',
        deck: buildAllSpecialsDeck(),
        specialRules: normalizeSpecialRules({ riskIt: true }, 'classic'),
      });
    } else if (id === 'chaos') {
      onUpdateSettings({
        ...game.settings,
        mode: 'classic',
        deck: buildAllSpecialsDeck(),
        specialRules: normalizeSpecialRules({ riskIt: true, riskItLimit: 3, chaosRounds: true }, 'classic'),
      });
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    onSendChat(clean);
    setChatInput('');
    setEmojiOpen(false);
  };

  const modes: Array<{
    id: ModeCardId;
    title: string;
    prefix?: string;
    subtitle: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'default',
      title: 'Default',
      prefix: 'Easy',
      subtitle: '— Classic game mode (60-card deck, Hook rule from R2).',
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      ),
    },
    {
      id: 'beginner',
      title: 'Beginner',
      prefix: 'Easy',
      subtitle: '— No special cards or Hook rule. Ideal for newcomers.',
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
      ),
    },
    {
      id: 'battle_royale',
      title: 'Battle Royale (Random)',
      prefix: 'Hard',
      subtitle: '— 3 lives. Lose a life when guessing wrong. Last player standing wins!',
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ),
    },
    {
      id: 'teams',
      title: 'Teams',
      prefix: 'Hard',
      subtitle: '— Balanced 2v2 or 3v3. Own hand, guess, and piles; team scores are combined.',
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      id: 'insanity',
      title: 'Definition of Insanity',
      prefix: 'Impossible',
      subtitle: '— All 18 special cards (102-card deck) and Risk it! enabled. Good luck.',
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      ),
    },
    {
      id: 'chaos',
      title: 'Total Chaos',
      prefix: 'Unhinged',
      subtitle: '— A random twist every round, all 18 special cards, and 3 risks each.',
      icon: <span aria-hidden="true" className="text-[14px] leading-none">🎰</span>,
    },
    {
      id: 'custom',
      title: 'Custom',
      subtitle: 'Fully customize your own game with special cards and rules.',
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 content-start lg:content-stretch lg:grid-cols-[380px_1fr] xl:grid-cols-[410px_1fr] bg-[#151515] text-white">
      {/* LEFT SIDEBAR: PRIVATE ROOM + PLAYERS + ACTIONS + CHAT */}
      <aside className="contents bg-[#0e0e0e] lg:border-r border-white/10 lg:flex flex-col justify-between lg:h-screen lg:sticky lg:top-0">
        <div className="order-1 p-5 max-lg:pt-11 space-y-5 lg:overflow-y-auto">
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
            <h1 className="font-display text-[22px] tracking-wide uppercase leading-none">Private Room</h1>

            {menuOpen && (
              <div className="absolute top-8 left-0 z-50 min-w-[248px] border border-white bg-[#151515] shadow-[10px_10px_0_rgba(255,255,255,0.1)]">
                <button
                  type="button"
                  hidden={game.isSpectator}
                  onClick={() => {
                    setMenuOpen(false);
                    onChangeNickname();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-[15px] font-bold text-white bg-[#151515] hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                >
                  Change your nickname
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenPreferences();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-[15px] font-bold text-white bg-[#151515] hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                >
                  Preferences
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLeave();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-[15px] font-bold text-white bg-black hover:bg-white hover:text-black cursor-pointer text-left whitespace-nowrap"
                >
                  Leave room
                </button>
              </div>
            )}
          </div>

          {!connected && (
            <div className="rounded-[4px] border border-[#ff6600]/60 bg-[#ff6600]/15 px-3 py-1.5 text-xs text-amber-100">
              Connection lost — reconnecting…
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <div className="inline-flex items-center rounded-[4px] border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11.5px] font-bold uppercase tracking-[0.4px] text-[#c5c5c5] tabular">
                Players {game.players.length}/{game.settings.maxPlayers}
              </div>
              {game.settings.locked && (
                <span className="px-1.5 py-1 rounded-[4px] bg-amber-500/20 border border-amber-400/50 text-[10px] font-bold uppercase text-amber-200 leading-none">
                  Locked
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onCopyCode}
              title="Copy code"
              aria-label={`Copy room code ${game.roomCode}`}
              className="group relative inline-flex items-center justify-center rounded-[4px] border border-white/15 bg-white/[0.04] hover:border-[#00a800] hover:bg-[#00a800]/15 px-3 py-1 cursor-pointer transition-colors"
            >
              <span
                className={`inline-flex items-center gap-1.5 transition-opacity ${
                  copiedCode ? 'opacity-0' : 'group-hover:opacity-0'
                }`}
              >
                <span className="text-[10.5px] uppercase font-bold text-[#8a8a8a]">Code</span>
                <span className="font-mono text-[13px] font-bold tracking-[0.18em] text-[#00c400] tabular">
                  {game.roomCode}
                </span>
              </span>
              <span
                className={`absolute inset-0 flex items-center justify-center text-[11px] font-bold uppercase tracking-[0.4px] text-white transition-opacity pointer-events-none ${
                  copiedCode ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                }`}
              >
                {copiedCode ? 'Copied!' : 'Copy code'}
              </span>
            </button>
          </div>

          {/* Player Cards */}
          <div className="space-y-1.5">
            {game.players.map((p, idx) => {
              const isMe = p.id === game.myId;
              const myTeam = p.team ?? (idx % 2 === 0 ? 'A' : 'B');
              const canSwitch = isMe || isHost;
              return (
                <div key={p.id} className={`relative ${p.isHost ? 'pt-3' : ''}`}>
                  {p.isHost && (
                    <span className="absolute top-0 left-[66px] text-[10.5px] font-bold text-[#00c400] leading-none">
                      Host
                    </span>
                  )}
                  <div className="flex items-center gap-2.5 rounded-[4px] border border-white/15 bg-white/[0.04] px-2.5 py-1.5">
                    <Avatar id={p.avatarId} size={46} className="rounded-[5px]" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-bold text-[15px] text-white truncate">{p.name}</span>
                          {isMe && (
                            <span className="px-1.5 py-0.5 rounded-[3px] bg-white/15 text-[#d4d4d4] text-[11px] font-bold leading-none">
                              You
                            </span>
                          )}
                        </div>
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${p.connected ? 'bg-[#00a800]' : 'bg-[#666]'}`}
                          title={p.connected ? 'Connected' : 'Disconnected'}
                        />
                      </div>
                      {rules.teams && (
                        <div className="flex items-center gap-1 pt-0.5">
                          {(['A', 'B'] as const).map((t) => {
                            const active = myTeam === t;
                            const cls = active
                              ? t === 'A'
                                ? 'bg-[#e99f00] text-black border-[#e99f00]'
                                : 'bg-purple-700 text-white border-purple-500'
                              : 'bg-transparent text-[#9a9a9a] border-white/20 hover:border-white/50';
                            return (
                              <button
                                key={t}
                                type="button"
                                disabled={!canSwitch}
                                onClick={() => onSetTeam(t, isMe ? undefined : p.id)}
                                className={`px-2 py-0.5 rounded-[3px] border text-[10px] font-bold uppercase leading-tight ${cls} ${canSwitch ? 'cursor-pointer' : 'cursor-default opacity-75'}`}
                              >
                                Team {t}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {isHost && !isMe && (
                        <button
                          type="button"
                          onClick={() => onKick(p.id)}
                          className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Kick
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {(game.spectators?.length ?? 0) > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#c5c5c5]">
              <span className="font-bold">Watching:</span>
              {game.spectators!.map((s) => (
                <span key={s.id} className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-white">
                  {s.name}
                  {isHost && (
                    <button type="button" aria-label={`Remove spectator ${s.name}`} onClick={() => onKick(s.id)} className="text-rose-400 hover:text-rose-300 cursor-pointer">
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}

          {game.isSpectator && onTakeSeat && (
            <button
              type="button"
              onClick={onTakeSeat}
              disabled={game.players.length >= game.settings.maxPlayers}
              className="w-full rounded-[4px] bg-[#00a800] hover:bg-[#00c400] px-4 py-2.5 text-[12px] font-bold uppercase text-white cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {game.players.length >= game.settings.maxPlayers ? 'Room is full' : 'Take a seat'}
            </button>
          )}

          {/* Start Game + One-Click Invite Link */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {isHost ? (
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartGame}
                className={`px-4 py-2.5 rounded-[4px] text-[12px] font-bold uppercase tracking-[0.4px] transition-colors ${
                  canStart ? 'bg-[#00a800] hover:bg-[#00c400] text-white cursor-pointer' : 'bg-white/[0.08] text-[#8a8a8a] cursor-not-allowed'
                }`}
              >
                {game.players.length < 2
                  ? 'START GAME (2+ PLAYERS REQUIRED)'
                  : teamsInvalid
                    ? 'TEAMS NEED 4 OR 6 PLAYERS'
                    : teamsUnbalanced
                      ? `BALANCE TEAMS (${teamACount} vs ${game.players.length - teamACount})`
                      : game.totalDeckSize < game.minRequiredDeckSize
                        ? `NEED ${game.minRequiredDeckSize - game.totalDeckSize} MORE CARDS`
                        : 'START GAME'}
              </button>
            ) : (
              <span className="text-xs text-[#9a9a9a]">Waiting for host to start…</span>
            )}

            <button
              type="button"
              onClick={onCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-[4px] border border-white/80 hover:border-white hover:bg-white/10 text-[12px] font-bold uppercase tracking-[0.4px] text-white cursor-pointer"
            >
              {copiedLink ? 'Copied!' : 'Invite'}
            </button>
          </div>
        </div>

        {/* Bottom Section: Room Chat */}
        <div className="order-3 px-5 pb-4 pt-2 border-t border-white/10 space-y-2.5">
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

              <div className="h-[110px] overflow-y-auto space-y-1 text-[12.5px] leading-snug pr-1">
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
                  <GifButton onPick={(gifId) => onSendChat('', gifId)} />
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

      {/* RIGHT STAGE */}
      <main className="order-2 min-w-0 p-5 sm:p-10 lg:pt-8 space-y-8 lg:overflow-y-auto">
        <nav className="inline-flex flex-wrap items-center rounded-[4px] bg-white/[0.1] p-0.5 gap-0.5">
          {([
            { id: 'setup', label: 'Game Setup' },
            { id: 'tips', label: 'Tips' },
            { id: 'challenges', label: 'Challenges' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-[3px] text-[12.5px] font-bold uppercase tracking-[0.4px] transition-colors cursor-pointer border ${
                tab === t.id ? 'bg-white/[0.16] text-white border-white/60' : 'border-transparent text-[#b8b8b8] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {tab === 'setup' ? (
          <div className="max-w-[1120px] space-y-8">
            <div className="space-y-1.5 max-w-[780px]">
              <h2 className="font-display text-[22px] sm:text-[26px] uppercase text-white leading-tight">
                {isHost ? 'You are the host' : 'Waiting for host'}
              </h2>
              <p className="text-[13.5px] text-[#c5c5c5]">
                {isHost ? 'Only you can change the rules, room lock, max players, and start the game.' : 'Only the host can change the rules and start the game.'}
              </p>
            </div>

            <section className="space-y-5 max-w-[780px] border-t border-dotted border-white/25 pt-8">
              <div>
                <h3 className="font-display text-[20px] uppercase text-white leading-tight">Game Mode</h3>
                <p className="text-[13.5px] text-[#c5c5c5] mt-1">Only the host can change the game mode.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-[560px]">
                {modes.map((m) => {
                  const selected = activeMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!isHost && m.id !== 'custom'}
                      onClick={() => selectMode(m.id)}
                      className={`flex flex-col justify-start text-left rounded-[4px] border px-3.5 py-2.5 gap-1 transition-colors ${
                        selected
                          ? 'bg-[#00a800] border-[#00a800] text-white'
                          : 'bg-transparent border-white/50 text-white'
                      } ${!isHost && m.id !== 'custom' ? 'cursor-default' : selected ? 'cursor-pointer' : 'hover:border-white cursor-pointer'}`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[13.5px] leading-tight text-white">
                        {m.icon}
                        <span>{m.title}</span>
                      </div>
                      <p className="text-[11.5px] leading-[1.35] text-white">
                        {m.prefix && <strong className="font-bold">{m.prefix} </strong>}
                        {m.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            <section id="lobby-special-cards" className="border-t border-dotted border-white/25 pt-8">
              <DeckConfigurator
                deck={game.settings.deck}
                isHost={isHost}
                onChange={(nextDeck) => onUpdateSettings({ ...game.settings, deck: nextDeck })}
              />
            </section>

            <LobbySpecialRules
              settings={game.settings}
              rules={rules}
              isHost={isHost}
              playerCount={game.players.length}
              totalDeckSize={game.totalDeckSize}
              onUpdateSettings={onUpdateSettings}
              onUpdateRules={updateRules}
            />

            <section id="lobby-used-deck" className="border-t border-dotted border-white/25 pt-8">
              <UsedDeckPreview deck={game.settings.deck} totalDeckSize={game.totalDeckSize} />
            </section>
          </div>
        ) : (
          <LobbyTabsContent tab={tab} onOpenRules={onOpenRules} />
        )}
      </main>
    </div>
  );
}
