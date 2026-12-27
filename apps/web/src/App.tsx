import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AVATAR_IDS,
  SPECIAL_CARD_IDS,
  SPECIAL_CARD_META,
  normalizeTableOptions,
  type AuthUser,
  type AvatarId,
  type HistoryRound,
  type RoomCreateResponse,
  type RoomJoinResponse,
  type RoomPreviewResponse,
  type RoomSettings,
} from '@lisko/shared';
import { readApiJson } from './api';
import { AuthViews } from './components/AuthViews';
import { Avatar } from './components/Avatar';
import { CardView } from './components/CardView';
import { GameTableView } from './components/GameTableView';
import { HomeSections } from './components/HomeSections';
import { JoinCodeScreen } from './components/JoinCodeScreen';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LobbyView } from './components/LobbyView';
import { NamePromptModal } from './components/NamePromptModal';
import { PreferencesModal } from './components/PreferencesModal';
import { Sidebar, type SidebarAction } from './components/Sidebar';
import { useGameSocket, type SavedSession } from './hooks/useGameSocket';
import { isRejoinSeatGone, readRejoinSeat, saveRejoinSeat } from './rejoin';
import { playTone } from './sfx';

const NAME_ADJECTIVES = ['Sneaky', 'Speedy', 'Lucky', 'Bold', 'Chill', 'Wild', 'Clever', 'Swift', 'Sunny', 'Funky'];
const NAME_ANIMALS = ['Gecko', 'Iguana', 'Dragon', 'Raccoon', 'Komodo', 'Snake', 'T-Rex', 'Chameleon', 'Squirrel', 'Unicorn'];

function makeRandomPlayerName(): string {
  const adj = NAME_ADJECTIVES[Math.floor(Math.random() * NAME_ADJECTIVES.length)]!;
  const animal = NAME_ANIMALS[Math.floor(Math.random() * NAME_ANIMALS.length)]!;
  return `${adj}${animal}`.slice(0, 20);
}

const SESSION_KEY = 'lisko_session_v1';
const SEAT_TOKENS_KEY = 'lisko_seat_tokens_v1';
const DISPLAY_NAME_KEY = 'lisko_display_name_v1';
const MAX_SAVED_SEATS = 10;
const MUTED_KEY = 'lisko_muted_v1';
const COLORBLIND_KEY = 'lisko_colorblind_v1';
const CONFETTI_KEY = 'lisko_confetti_v1';
const AVATAR_KEY = 'lisko_avatar_v1';

function readSavedDisplayName(): string {
  try {
    return (localStorage.getItem(DISPLAY_NAME_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

function saveDisplayName(name: string): void {
  try {
    const clean = name.trim();
    if (clean) localStorage.setItem(DISPLAY_NAME_KEY, clean);
    else localStorage.removeItem(DISPLAY_NAME_KEY);
  } catch {}
}

function readSavedSeats(): Record<string, SavedSession> {
  try {
    const raw = localStorage.getItem(SEAT_TOKENS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, SavedSession>) : {};
  } catch {
    return {};
  }
}

function getSavedSeat(roomCode: string): SavedSession | null {
  const seat = readSavedSeats()[roomCode.toUpperCase()];
  return seat?.sessionToken ? seat : null;
}

function rememberSeat(s: SavedSession): void {
  try {
    const map = readSavedSeats();
    delete map[s.roomCode];
    map[s.roomCode] = s;
    const keys = Object.keys(map);
    while (keys.length > MAX_SAVED_SEATS) {
      const oldest = keys.shift()!;
      delete map[oldest];
    }
    localStorage.setItem(SEAT_TOKENS_KEY, JSON.stringify(map));
  } catch {}
}

function forgetSeat(roomCode: string): void {
  try {
    const map = readSavedSeats();
    delete map[roomCode.toUpperCase()];
    localStorage.setItem(SEAT_TOKENS_KEY, JSON.stringify(map));
  } catch {}
}

function readSavedAvatar(): AvatarId {
  try {
    const raw = localStorage.getItem(AVATAR_KEY) as AvatarId | null;
    return raw && AVATAR_IDS.includes(raw) ? raw : 'chameleon';
  } catch {
    return 'chameleon';
  }
}

function readSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SavedSession) : null;
  } catch {
    return null;
  }
}

function saveSession(s: SavedSession | null): void {
  try {
    if (s) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      if (!s.spectator) rememberSeat(s);
      saveDisplayName(s.displayName);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {}
}

function parseUrlRoomCode(): string | null {
  const pathMatch = window.location.pathname.match(/\/room\/([A-Za-z]{6})/);
  return pathMatch ? pathMatch[1]!.toUpperCase() : null;
}

export function App() {
  const initialRoomCode = useMemo(() => parseUrlRoomCode(), []);
  const [session, setSession] = useState<SavedSession | null>(() => {
    const saved = readSavedSession();
    if (!saved || !initialRoomCode || saved.roomCode === initialRoomCode) return saved;
    // Opened an invite to another room: follow the link and keep the old seat for rejoining.
    if (!saved.spectator) {
      rememberSeat(saved);
      if (readRejoinSeat()?.roomCode !== initialRoomCode) saveRejoinSeat(saved);
    }
    saveSession(null);
    return null;
  });
  const [rejoinSeat, setRejoinSeat] = useState<SavedSession | null>(() => readRejoinSeat());
  const [activeRoomsCount, setActiveRoomsCount] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(() => readSavedSession()?.displayName ?? readSavedDisplayName());
  const [joinCode, setJoinCode] = useState(() => initialRoomCode ?? '');
  const [renamingInRoom, setRenamingInRoom] = useState(false);
  const [namePromptAction, setNamePromptAction] = useState<
    null | { kind: 'create' } | { kind: 'join'; roomCode: string }
  >(null);
  const [preview, setPreview] = useState<RoomPreviewResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [playModalOpen, setPlayModalOpen] = useState(false);
  const [joinCodeOpen, setJoinCodeOpen] = useState(false);
  const [authPage, setAuthPage] = useState<null | 'register' | 'login'>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [infoModal, setInfoModal] = useState<null | 'learn' | 'cards' | 'preferences' | 'leaderboard'>(null);
  const [rulesDrawerOpen, setRulesDrawerOpen] = useState(false);

  const [muted, setMuted] = useState(() => localStorage.getItem(MUTED_KEY) === '1');
  const [colorblindMode, setColorblindMode] = useState(() => localStorage.getItem(COLORBLIND_KEY) === '1');
  const [confettiEnabled, setConfettiEnabled] = useState(() => localStorage.getItem(CONFETTI_KEY) !== '0');
  const [avatarId, setAvatarId] = useState<AvatarId>(() => readSavedAvatar());
  const [confettiBurst, setConfettiBurst] = useState<Array<{ id: number; left: string; color: string; delay: string }>>([]);
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<{ title: string; subtitle: string } | null>(null);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  const lastTurnRef = useRef<string | null>(null);
  const lastResultRef = useRef<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const copiedNoticeTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const showCopiedNotice = useCallback((title: string, subtitle = 'Share it with other players to invite them.') => {
    setCopiedNotice({ title, subtitle });
    if (copiedNoticeTimer.current) window.clearTimeout(copiedNoticeTimer.current);
    copiedNoticeTimer.current = window.setTimeout(() => setCopiedNotice(null), 4000);
  }, []);

  const updateRejoinSeat = useCallback((seat: SavedSession | null) => {
    saveRejoinSeat(seat);
    setRejoinSeat(seat);
  }, []);

  const clearSession = useCallback(() => {
    saveSession(null);
    setSession(null);
    setRulesDrawerOpen(false);
    setConfirmLeaveOpen(false);
    setInfoModal(null);
  }, []);

  // Kicked, or the server no longer knows this seat: there is nothing to rejoin.
  const handleSessionInvalid = useCallback(() => {
    if (session) forgetSeat(session.roomCode);
    if (rejoinSeat?.roomCode === session?.roomCode) updateRejoinSeat(null);
    clearSession();
    // Otherwise a reload would follow the room link and join again on its own.
    window.history.replaceState({}, '', '/');
  }, [rejoinSeat, session, updateRejoinSeat, clearSession]);

  const handleChatSound = useCallback(() => playTone('chat', muted), [muted]);

  const { game, connected, chatMessages, floatingReactions, clockOffsetMs, emitWithAck, request, resetRoomState } = useGameSocket({
    session,
    onToast: showToast,
    onSessionInvalid: handleSessionInvalid,
    onChatMessage: handleChatSound,
  });

  useEffect(() => { localStorage.setItem(MUTED_KEY, muted ? '1' : '0'); }, [muted]);
  useEffect(() => { localStorage.setItem(COLORBLIND_KEY, colorblindMode ? '1' : '0'); }, [colorblindMode]);
  useEffect(() => { localStorage.setItem(CONFETTI_KEY, confettiEnabled ? '1' : '0'); }, [confettiEnabled]);
  useEffect(() => { localStorage.setItem(AVATAR_KEY, avatarId); }, [avatarId]);

  const handleSelectAvatar = (next: AvatarId) => {
    setAvatarId(next);
    if (authUser) {
      fetch('/api/v1/auth/avatar', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ avatarId: next }),
      })
        .then((r) => (r.ok ? (r.json() as Promise<{ user: AuthUser }>) : null))
        .then((d) => {
          if (d?.user) setAuthUser(d.user);
        })
        .catch(() => {});
    }
    if (game) {
      emitWithAck('room:avatar', { roomCode: game.roomCode, avatarId: next });
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInfoModal(null);
        setPlayModalOpen(false);
        setJoinCodeOpen(false);
        setRulesDrawerOpen(false);
        setConfirmLeaveOpen(false);
        setNamePromptAction(null);
        setRenamingInRoom(false);
        setAuthPage(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const triggerConfetti = useCallback(() => {
    if (!confettiEnabled) return;
    const colors = ['#00a800', '#f4d348', '#d93d3d', '#2c75d8', '#e69500', '#ffffff'];
    const pieces = Array.from({ length: 28 }, (_, i) => ({
      id: Date.now() + i,
      left: `${Math.round((i / 28) * 100)}%`,
      color: colors[i % colors.length]!,
      delay: `${(i % 7) * 0.08}s`,
    }));
    setConfettiBurst(pieces);
    window.setTimeout(() => setConfettiBurst([]), 2800);
  }, [confettiEnabled]);

  useEffect(() => {
    fetch('/api/v1/auth/me', { credentials: 'same-origin' })
      .then((r) => (r.ok ? (r.json() as Promise<{ user: AuthUser }>) : null))
      .then((d) => {
        if (d?.user) {
          setAuthUser(d.user);
          setDisplayName((prev) => prev || d.user.username);
          if (d.user.avatarId) setAvatarId(d.user.avatarId);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (game) return;
    fetch('/api/v1/health')
      .then((r) => (r.ok ? (r.json() as Promise<{ activeRooms?: number }>) : null))
      .then((d) => {
        if (typeof d?.activeRooms === 'number') setActiveRoomsCount(d.activeRooms);
      })
      .catch(() => {});
  }, [game]);

  const rejoinRoom = (seat: SavedSession) => {
    setPlayModalOpen(false);
    setJoinCodeOpen(false);
    setNamePromptAction(null);
    setAuthPage(null);
    setError(null);
    setDisplayName(seat.displayName);
    saveSession(seat);
    setSession(seat);
    window.history.replaceState({}, '', `/room/${seat.roomCode}`);
  };

  // Hide the rejoin banner once the room has expired or its match is over.
  useEffect(() => {
    if (!rejoinSeat || session) return;
    let cancelled = false;
    fetch(`/api/v1/rooms/${encodeURIComponent(rejoinSeat.roomCode)}/preview`)
      .then(isRejoinSeatGone)
      .then((gone) => {
        if (gone && !cancelled) updateRejoinSeat(null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [rejoinSeat, session, updateRejoinSeat]);

  const tryRejoinSavedSeat = useCallback(async (code: string): Promise<'rejoined' | 'none'> => {
    const savedSeat = getSavedSeat(code);
    if (!savedSeat) return 'none';
    const res = await fetch(`/api/v1/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: savedSeat.displayName || displayName.trim() || 'Player',
        sessionToken: savedSeat.sessionToken,
        avatarId,
      }),
    });
    const data = await readApiJson<RoomJoinResponse & { message?: string }>(res);
    if (!res.ok) {
      // Outages and rate limits say nothing about the seat, so keep it.
      if (res.status === 429 || res.status >= 500) throw new Error(data.message ?? 'Could not rejoin. Please try again.');
      forgetSeat(code);
      if (res.status === 404) throw new Error(data.message ?? 'Room not found or expired.');
      return 'none';
    }
    const next: SavedSession = {
      roomCode: data.roomCode,
      sessionToken: data.sessionToken,
      displayName: savedSeat.displayName,
    };
    saveSession(next);
    setSession(next);
    setPlayModalOpen(false);
    setJoinCodeOpen(false);
    setNamePromptAction(null);
    window.history.replaceState({}, '', `/room/${data.roomCode}`);
    return 'rejoined';
  }, [avatarId, displayName]);

  const performCreateRoom = useCallback(async (name: string) => {
    const res = await fetch('/api/v1/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: name, avatarId }),
    });
    const data = await readApiJson<RoomCreateResponse & { message?: string }>(res);
    if (!res.ok) throw new Error(data.message ?? 'Could not create room.');
    const next: SavedSession = { roomCode: data.roomCode, sessionToken: data.sessionToken, displayName: name };
    saveSession(next);
    setSession(next);
    setPlayModalOpen(false);
    setNamePromptAction(null);
    window.history.replaceState({}, '', `/room/${data.roomCode}`);
  }, [avatarId]);

  const performJoinRoom = useCallback(async (code: string, name: string) => {
    const res = await fetch(`/api/v1/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: name,
        sessionToken: session?.roomCode === code ? session.sessionToken : getSavedSeat(code)?.sessionToken,
        avatarId,
      }),
    });
    const data = await readApiJson<RoomJoinResponse & { message?: string }>(res);
    if (!res.ok) throw new Error(data.message ?? 'Could not join room.');
    const next: SavedSession = { roomCode: data.roomCode, sessionToken: data.sessionToken, displayName: name };
    saveSession(next);
    setSession(next);
    setPlayModalOpen(false);
    setJoinCodeOpen(false);
    setNamePromptAction(null);
    window.history.replaceState({}, '', `/room/${data.roomCode}`);
  }, [avatarId, session?.roomCode, session?.sessionToken]);

  const watchRoom = async () => {
    const code = joinCode.trim().toUpperCase();
    const name = (authUser?.username || readSavedDisplayName() || displayName).trim() || makeRandomPlayerName();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/rooms/${encodeURIComponent(code)}/spectate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: name }),
      });
      const data = await readApiJson<RoomJoinResponse & { message?: string }>(res);
      if (!res.ok) throw new Error(data.message ?? 'Could not watch this room.');
      const next: SavedSession = { roomCode: data.roomCode, sessionToken: data.sessionToken, displayName: name, spectator: true };
      saveSession(next);
      setSession(next);
      setPlayModalOpen(false);
      setJoinCodeOpen(false);
      window.history.replaceState({}, '', `/room/${data.roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not watch this room.');
    } finally {
      setBusy(false);
    }
  };

  const takeSeat = async () => {
    if (!session) return;
    const watching = session;
    try {
      await performJoinRoom(watching.roomCode, watching.displayName);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not take a seat.');
    }
  };

  const loadHistory = useCallback(
    () => request<{ rounds: HistoryRound[] }>('game:history', {}).then((r) => r?.rounds ?? null),
    [request]
  );

  // Back from Google: say how it went and tidy the address.
  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get('signin');
    if (!result) return;
    showToast(result === 'ok' ? 'Signed in with Google.' : 'Google sign-in did not work. Please try again.');
    window.history.replaceState({}, '', window.location.pathname);
  }, [showToast]);

  // Pre-validate /room/ABCDEF URL links before asking for a player name.
  useEffect(() => {
    if (!initialRoomCode || session) return;
    let cancelled = false;
    (async () => {
      try {
        const status = await tryRejoinSavedSeat(initialRoomCode);
        if (cancelled || status === 'rejoined') return;
        const r = await fetch(`/api/v1/rooms/${encodeURIComponent(initialRoomCode)}/preview`);
        const data = await readApiJson<RoomPreviewResponse & { message?: string }>(r);
        if (cancelled) return;
        if (!r.ok) throw new Error(data.message ?? 'Room not found or expired.');
        setPreview(data);
        if (data.locked) throw new Error('Room is locked by the host.');
        if (data.playerCount >= data.maxPlayers) throw new Error('Room is full.');
        const knownName = (authUser?.username || readSavedDisplayName()).trim();
        if (knownName) {
          await performJoinRoom(data.roomCode, knownName);
          return;
        }
        setNamePromptAction({ kind: 'join', roomCode: data.roomCode });
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Room not found.');
        setJoinCodeOpen(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialRoomCode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch room preview when entering a 6-letter code in JoinCodeScreen.
  useEffect(() => {
    const clean = joinCode.trim().toUpperCase();
    if (!/^[A-Z]{6}$/.test(clean) || game) {
      setPreview(null);
      return;
    }
    if (preview?.roomCode === clean) return;
    let cancelled = false;
    fetch(`/api/v1/rooms/${encodeURIComponent(clean)}/preview`)
      .then((r) => (r.ok ? (r.json() as Promise<RoomPreviewResponse>) : null))
      .then((p) => {
        if (!cancelled) setPreview(p);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      });
    return () => {
      cancelled = true;
    };
  }, [joinCode, game]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!game) return;
    setPlayModalOpen(false);
    // Once per result: later updates in the same phase (a kick, muting) must not replay it.
    const resultKey = `${game.startedAt}:${game.roundNumber}:${game.phase}`;
    const newResult = lastResultRef.current !== resultKey;
    lastResultRef.current = resultKey;
    if (game.phase === 'TRICK_RESOLUTION' && game.lastTrickResult) {
      if (newResult) playTone(game.lastTrickResult.voided ? 'void' : 'win', muted);
    } else if (game.phase === 'ROUND_SCORING') {
      const mine = game.players.find((p) => p.id === game.myId)?.roundScores.find((r) => r.roundNumber === game.roundNumber);
      if (newResult && mine) {
        playTone(mine.delta > 0 ? 'exact' : 'miss', muted);
        if (mine.delta > 0) triggerConfetti();
      }
    } else if (game.phase === 'GAME_OVER') {
      const mine = game.standings?.find((s) => s.playerId === game.myId);
      const team = game.players.find((p) => p.id === game.myId)?.team;
      const won = game.winningTeam ? game.winningTeam === team : mine?.rank === 1;
      if (newResult && mine) {
        playTone(won ? 'victory' : 'defeat', muted);
        if (won) triggerConfetti();
      }
    } else if (game.turnPlayerId === game.myId && lastTurnRef.current !== game.myId && (game.phase === 'CALLING' || game.phase === 'PLAYING_TRICK')) {
      playTone('turn', muted);
    }
    lastTurnRef.current = game.turnPlayerId;
  }, [game?.phase, game?.turnPlayerId, game?.stateVersion, muted, triggerConfetti]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreateRoom = async () => {
    setError(null);
    const knownName = (authUser?.username || readSavedDisplayName() || displayName).trim();
    if (knownName) {
      setDisplayName(knownName);
      setBusy(true);
      try {
        await performCreateRoom(knownName);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not create room.');
      } finally {
        setBusy(false);
      }
      return;
    }
    setPlayModalOpen(false);
    setNamePromptAction({ kind: 'create' });
  };

  const handleJoinCodeStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = joinCode.trim().toUpperCase();
    if (!/^[A-Z]{6}$/.test(code)) return setError('Enter a 6-letter room code (A–Z).');

    const validatePreview = async (data: RoomPreviewResponse) => {
      if (data.locked) throw new Error('Room is locked by the host.');
      if (data.playerCount >= data.maxPlayers) throw new Error('Room is full.');
      const knownName = (authUser?.username || readSavedDisplayName() || displayName).trim();
      if (knownName) {
        setDisplayName(knownName);
        await performJoinRoom(data.roomCode, knownName);
        return;
      }
      setPlayModalOpen(false);
      setJoinCodeOpen(false);
      setError(null);
      setNamePromptAction({ kind: 'join', roomCode: data.roomCode });
    };

    try {
      setBusy(true);
      const status = await tryRejoinSavedSeat(code);
      if (status === 'rejoined') return;
      // Reuse cached preview instead of double-fetching.
      if (preview && preview.roomCode === code) {
        await validatePreview(preview);
        return;
      }
      const res = await fetch(`/api/v1/rooms/${encodeURIComponent(code)}/preview`);
      const data = await readApiJson<RoomPreviewResponse & { message?: string }>(res);
      if (!res.ok) throw new Error(data.message ?? 'Room not found.');
      setPreview(data);
      await validatePreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not find room.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namePromptAction) return;
    setError(null);
    const name = displayName.trim();
    if (!name) return setError('Enter your player name.');
    setBusy(true);
    try {
      if (namePromptAction.kind === 'create') {
        await performCreateRoom(name);
      } else {
        await performJoinRoom(namePromptAction.roomCode, name);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  // In a lobby with other players, leaving gives the seat up; otherwise it stays reserved.
  const leavingFreesSeat = connected && !session?.spectator && game?.phase === 'LOBBY' && game.players.length > 1;
  const leaveRoom = () => {
    setConfirmLeaveOpen(false);
    // Mid-match this keeps the seat, and tells the server a bot may take over right away.
    if (connected && game) emitWithAck('room:leave', { roomCode: game.roomCode });
    if (game && leavingFreesSeat) forgetSeat(game.roomCode);
    if (!session?.spectator) updateRejoinSeat(leavingFreesSeat || game?.phase === 'GAME_OVER' ? null : session);
    resetRoomState();
    clearSession();
    window.history.replaceState({}, '', '/');
  };

  const copyRoomCode = async () => {
    if (!game) return;
    try {
      await navigator.clipboard.writeText(game.roomCode);
      setCopiedCode(true);
      showCopiedNotice('ROOM CODE COPIED');
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      showCopiedNotice('ROOM CODE COPIED', game.roomCode);
    }
  };

  const copyInviteLink = async () => {
    if (!session) return;
    const url = `${window.location.origin}/room/${session.roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showCopiedNotice('ROOM LINK COPIED');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showCopiedNotice('ROOM LINK COPIED', url);
    }
  };

  const clearBrowserData = async () => {
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {}
    try {
      for (const key of Object.keys(localStorage)) if (key.startsWith('lisko_')) localStorage.removeItem(key);
    } catch {}
    window.location.assign('/');
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {}
    setAuthUser(null);
    saveDisplayName('');
    setDisplayName('');
    showToast('Logged out.');
  };

  const handleSidebarSelect = (action: SidebarAction) => {
    if (action === 'home') {
      setInfoModal(null);
      setPlayModalOpen(false);
      setJoinCodeOpen(false);
      setAuthPage(null);
      if (!game) window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!game && action === 'learn') {
      setInfoModal(null);
      setAuthPage(null);
      window.setTimeout(() => document.getElementById('learn')?.scrollIntoView({ behavior: 'smooth' }), 30);
      return;
    }
    if (action === 'play') {
      setInfoModal(null);
      setAuthPage(null);
      if (!game) {
        setError(null);
        setPlayModalOpen(true);
        window.scrollTo({ top: 0 });
      }
      return;
    }
    if (action === 'about') {
      setInfoModal(null);
      setAuthPage(null);
      if (!game) window.setTimeout(() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' }), 30);
      else showToast('About section is on the home page.');
      return;
    }
    setInfoModal(action);
  };

  const updateSettings = (next: RoomSettings) => {
    if (!game) return;
    emitWithAck('room:settings', { roomCode: game.roomCode, settings: next });
  };

  const me = game?.players.find((p) => p.id === game.myId) ?? null;
  const isHost = Boolean(me?.isHost);
  const sidebarActive: SidebarAction = infoModal && infoModal !== 'cards' ? infoModal : playModalOpen ? 'play' : 'home';
  const onlineCount = game ? game.players.filter((p) => p.connected).length : activeRoomsCount;

  const confirmLeaveModal = confirmLeaveOpen && (
    <div className="fixed inset-0 z-90 bg-black/80 flex items-center justify-center p-4" onClick={() => setConfirmLeaveOpen(false)}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="leave-room-title"
        className="w-full max-w-[360px] rounded-[6px] border border-white/20 bg-[#151515] p-6 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1.5">
          <h2 id="leave-room-title" className="font-display text-[20px] uppercase text-white leading-tight">Leave Room?</h2>
          <p className="text-[13.5px] text-[#c5c5c5] leading-snug">
            Are you sure you want to leave room <strong className="font-mono text-white tracking-wider">{game?.roomCode ?? session?.roomCode}</strong>?
          </p>
          {game?.phase !== 'GAME_OVER' && !session?.spectator && (
            <p className="text-[12.5px] text-[#9e9e9e] leading-snug">
              {leavingFreesSeat
                ? 'Your seat opens up for someone else. You can join again with the room code.'
                : `Your seat is kept. You can rejoin from the home page on this device.${
                    game && game.phase !== 'LOBBY' && normalizeTableOptions(game.settings.tableOptions).botTakeover ? ' A bot plays for you until then.' : ''
                  }`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2.5 pt-1">
          <button type="button" onClick={() => setConfirmLeaveOpen(false)} className="flex-1 rounded-[4px] border border-white/25 hover:border-white text-[#d4d4d4] hover:text-white py-2.5 text-[12.5px] font-bold uppercase cursor-pointer">
            Cancel
          </button>
          <button type="button" onClick={leaveRoom} className="flex-1 rounded-[4px] bg-[#f20601] hover:bg-[#ff2b26] text-white py-2.5 text-[12.5px] font-bold uppercase cursor-pointer">
            Leave Room
          </button>
        </div>
      </div>
    </div>
  );

  const copiedBanner = copiedNotice && (
    <div
      role="status"
      className="animate-slide-in-left fixed left-0 bottom-24 z-90 w-[min(360px,calc(100vw-16px))] rounded-r-[3px] bg-[#ffe600] text-black px-6 py-5 shadow-[0_14px_36px_rgba(0,0,0,0.45)] flex items-start justify-between gap-4"
    >
      <div className="space-y-1.5 min-w-0">
        <div className="font-display text-[17px] leading-tight uppercase tracking-[0.3px] text-black">{copiedNotice.title}</div>
        <div className="text-[13.5px] leading-snug text-black/90">{copiedNotice.subtitle}</div>
      </div>
      <button type="button" onClick={() => setCopiedNotice(null)} aria-label="Close notification" className="shrink-0 p-0.5 text-black hover:opacity-70 cursor-pointer bg-transparent border-0">
        ×
      </button>
    </div>
  );

  const authCornerBtn = authUser ? (
    <button
      type="button"
      onClick={handleLogout}
      title="Click to log out"
      className="fixed top-0 right-0 z-50 h-[32px] bg-[#00a800] hover:bg-[#00c400] text-white text-[12px] font-bold tracking-[0.4px] pl-[18px] pr-[24px] rounded-bl-[4px] flex items-center gap-2 transition-colors cursor-pointer"
    >
      <Avatar id={authUser.avatarId ?? avatarId} size={20} />
      {authUser.username} · LOGOUT
    </button>
  ) : (
    <button
      type="button"
      onClick={() => {
        setPlayModalOpen(false);
        setInfoModal(null);
        setAuthPage('register');
        window.scrollTo({ top: 0 });
      }}
      className="fixed top-0 right-0 z-50 h-[32px] bg-[#00a800] hover:bg-[#00c400] text-white text-[12px] font-bold tracking-[0.4px] pl-[24px] pr-[28px] rounded-bl-[4px] flex items-center gap-2 transition-colors cursor-pointer"
    >
      REGISTER | LOGIN
    </button>
  );

  const roomCornerBtn = game && (
    <button
      type="button"
      onClick={copyInviteLink}
      className="fixed top-0 right-0 z-50 h-[32px] bg-[#00a800] hover:bg-[#00c400] text-white text-[12px] font-bold tracking-[0.4px] pl-[20px] pr-[24px] rounded-bl-[4px] flex items-center gap-2 transition-colors cursor-pointer tabular"
    >
      <span className={`w-2 h-2 rounded-full ${connected ? 'bg-white' : 'bg-amber-300 animate-pulse'}`} />
      {copied ? 'COPIED!' : `ROOM ${game.roomCode}`}
    </button>
  );

  const chrome = (
    <>
      <Sidebar active={sidebarActive} onlineCount={onlineCount} inRoom={Boolean(game)} onSelect={handleSidebarSelect} />
      {!game ? authCornerBtn : roomCornerBtn}
    </>
  );

  const infoModals =
    infoModal === 'preferences' ? (
      <PreferencesModal
        muted={muted}
        colorblindMode={colorblindMode}
        confettiEnabled={confettiEnabled}
        avatarId={avatarId}
        onToggleMuted={() => setMuted((v) => !v)}
        onToggleColorblind={() => setColorblindMode((v) => !v)}
        onToggleConfetti={() => setConfettiEnabled((v) => !v)}
        onSelectAvatar={handleSelectAvatar}
        onClearData={session ? undefined : clearBrowserData}
        onClose={() => setInfoModal(null)}
      />
    ) : infoModal === 'leaderboard' ? (
      <LeaderboardModal
        user={authUser}
        onUserChange={setAuthUser}
        onSignIn={() => {
          setInfoModal(null);
          setPlayModalOpen(false);
          setAuthPage('login');
        }}
        onClose={() => setInfoModal(null)}
      />
    ) : infoModal ? (
      <div className="fixed inset-0 z-70 bg-black/75 flex items-center justify-center p-4" onClick={() => setInfoModal(null)}>
        <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-[8px] border border-[#2e2e2e] bg-[#161616] p-6 space-y-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b border-[#2a2a2a] pb-3">
            <h2 className="font-display text-xl text-white uppercase tracking-wide">
              {infoModal === 'learn' ? 'Learn to play' : 'Special cards (18)'}
            </h2>
            <button type="button" onClick={() => setInfoModal(null)} className="px-2.5 py-1 rounded text-xs font-semibold bg-[#242424] text-[#d4d4d4] hover:text-white cursor-pointer">
              Close
            </button>
          </div>
          {infoModal === 'learn' ? (
            <div className="space-y-4 text-sm text-[#d4d4d4] leading-relaxed">
              <p>
                <strong className="text-white">Goal:</strong> Win piles (tricks) the <strong className="text-[#00a800]">exact</strong> number of times you predict each round.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-[6px] border border-[#2e2e2e] bg-[#1e1e1e] p-3 space-y-1">
                  <div className="font-bold text-white uppercase">1. 10 Rounds &amp; Random Trump</div>
                  <p>Round N deals N cards (1→10) with a random trump color every round.</p>
                </div>
                <div className="rounded-[6px] border border-[#2e2e2e] bg-[#1e1e1e] p-3 space-y-1">
                  <div className="font-bold text-white uppercase">2. Guess Your Tricks</div>
                  <p>Hook Rule applies from Round 2 in Classic mode (exempt Round 1).</p>
                </div>
                <div className="rounded-[6px] border border-[#2e2e2e] bg-[#1e1e1e] p-3 space-y-1">
                  <div className="font-bold text-white uppercase">3. Scoring</div>
                  <p>Exact: <strong className="text-[#8ef27b]">+20 + 10 × tricks</strong>. Miss: <strong className="text-rose-300">−10 × |diff|</strong>.</p>
                </div>
                <div className="rounded-[6px] border border-[#2e2e2e] bg-[#1e1e1e] p-3 space-y-1">
                  <div className="font-bold text-white uppercase">4. Trick Hierarchy</div>
                  <p><strong>Salamander (void) → Komodo → First Dragon → T-Rex → Highest Trump → Highest Lead → First Snake-tier</strong>.</p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setInfoModal(null);
                    if (!game) {
                      setPlayModalOpen(true);
                      window.scrollTo({ top: 0 });
                    }
                  }}
                  className="px-4 py-2 rounded-[5px] bg-[#00a800] hover:bg-[#00c400] text-white text-xs font-bold uppercase cursor-pointer"
                >
                  {game ? 'Back to Table' : 'Create Private Room'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SPECIAL_CARD_IDS.map((id) => {
                const meta = SPECIAL_CARD_META[id];
                return (
                  <div key={id} className="flex gap-3 rounded-[6px] border border-[#2e2e2e] bg-[#1d1d1d] p-2.5 items-center">
                    <CardView card={{ id: `preview-${id}`, kind: 'special', specialId: id }} compact colorblindMode={colorblindMode} />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white">{meta.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#2d2d2d] text-[#cfcfcf] tabular">×{meta.defaultCount}</span>
                      </div>
                      <p className="text-xs text-[#b5b5b5] leading-snug">{meta.summary}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    ) : null;

  const confettiLayer = confettiBurst.length > 0 && (
    <>
      {confettiBurst.map((c) => (
        <span key={c.id} className="confetti-piece" style={{ left: c.left, backgroundColor: c.color, animationDelay: c.delay }} />
      ))}
    </>
  );

  const toastEl = toast && (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-80 rounded-[5px] bg-black border border-white/20 px-4 py-2 text-xs text-white shadow-xl">
      {toast}
    </div>
  );

  // ---------- REGISTER / LOGIN ----------
  if (!game && authPage) {
    return (
      <>
        <AuthViews
          mode={authPage}
          onSwitchMode={setAuthPage}
          onClose={() => setAuthPage(null)}
          onSuccess={(user) => {
            setAuthUser(user);
            setDisplayName(user.username);
            saveDisplayName(user.username);
            if (user.avatarId) setAvatarId(user.avatarId);
            setAuthPage(null);
            showToast(`Signed in as ${user.username}!`);
          }}
        />
        {toastEl}
      </>
    );
  }

  // ---------- RECONNECTING STATE (avoids flashing home screen on reload) ----------
  if (session && !game) {
    return (
      <div className="min-h-screen bg-[#151515] text-white flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-[8px] border border-white/15 bg-[#1e1e1e] p-6 text-center space-y-4 shadow-2xl">
          <div className="w-8 h-8 mx-auto rounded-full border-2 border-[#00a800] border-t-transparent animate-spin" />
          <div className="space-y-1">
            <h1 className="font-display text-lg uppercase">Reconnecting</h1>
            <p className="text-xs text-[#b5b5b5]">
              Joining room <strong className="font-mono text-white">{session.roomCode}</strong>…
            </p>
          </div>
          <button
            type="button"
            onClick={leaveRoom}
            className="px-4 py-2 rounded-[4px] border border-white/25 hover:border-white text-xs font-bold uppercase text-[#d4d4d4] hover:text-white cursor-pointer"
          >
            Leave Room
          </button>
        </div>
        {toastEl}
      </div>
    );
  }

  // ---------- HOME SCREEN ----------
  if (!session || !game) {
    return (
      <>
        {chrome}
        <main className="ml-[48px] sm:ml-[56px] min-h-screen px-6 sm:px-14 lg:px-16">
          <div className="w-full max-w-[1120px] mx-auto">
            <section className="min-h-screen py-16 sm:py-10 grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] items-center gap-10 lg:gap-12">
              <div>
                <div className="w-[68px] h-[68px] bg-white rounded-[10px] flex items-center justify-center mb-7 overflow-hidden" aria-label="Lisko Logo">
                  <svg viewBox="0 0 64 64" width="64" height="64">
                    <rect width="64" height="64" fill="#ffffff" />
                    <path d="M8 46 Q28 52 56 64 L44 64 Q22 56 6 50 Z" fill="#5d3a1a" />
                    <path d="M16 20 C16 10, 32 8, 42 16 C50 22, 56 32, 54 44 C52 54, 40 54, 34 46 C26 36, 16 32, 16 20 Z" fill="#8ee000" stroke="#1d3b00" strokeWidth="2.2" />
                    <circle cx="24" cy="18" r="3" fill="#ffffff" stroke="#1d3b00" strokeWidth="1.5" />
                    <circle cx="23.5" cy="18" r="1.2" fill="#000000" />
                  </svg>
                </div>

                <h1 className="font-display text-[30px] sm:text-[42px] leading-[1.12] tracking-[0.5px] text-white mb-5 uppercase">
                  ONLINE CARD GAME
                  <br />
                  FOR 2–6 PLAYERS
                </h1>

                <p className="text-[15.5px] leading-[1.62] text-[#d4d4d4] max-w-[440px] mb-7">
                  <strong className="text-white font-bold">Lisko</strong>{' '}
                  <span className="text-[#9e9e9e] text-[14.5px]">(Finnish for &quot;Lizard&quot;)</span> is a{' '}
                  <span className="underline underline-offset-[3px]">private</span> online card game where your goal is to win piles exactly as many times as you predict.
                </p>

                {rejoinSeat && (
                  <div className="mb-5 max-w-[440px] rounded-[5px] border border-[#00a800] bg-[#00a800]/10 p-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[14px] text-white">
                      Your seat in room <strong className="font-mono tracking-wider">{rejoinSeat.roomCode}</strong> is still open.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => rejoinRoom(rejoinSeat)}
                        className="rounded-[4px] bg-[#00a800] hover:bg-[#00c400] text-white px-4 py-2.5 text-[13px] font-bold uppercase cursor-pointer"
                      >
                        Rejoin Game
                      </button>
                      <button
                        type="button"
                        onClick={() => updateRejoinSeat(null)}
                        aria-label="Dismiss rejoin"
                        className="px-2 py-2 text-[#b5b5b5] hover:text-white cursor-pointer bg-transparent border-0"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3.5 mb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setPlayModalOpen(true);
                      window.scrollTo({ top: 0 });
                    }}
                    className="inline-flex items-center gap-2 px-[22px] py-[13px] text-[14px] font-bold tracking-[0.4px] rounded-[5px] uppercase bg-[#00a800] hover:bg-[#00c400] border-[1.5px] border-[#00a800] text-white cursor-pointer"
                  >
                    PLAY LISKO →
                  </button>
                  <button
                    type="button"
                    onClick={() => document.getElementById('learn')?.scrollIntoView({ behavior: 'smooth' })}
                    className="inline-flex items-center gap-2 px-[22px] py-[13px] text-[14px] font-bold tracking-[0.4px] rounded-[5px] uppercase bg-transparent hover:bg-white/10 border-[1.5px] border-[#e0e0e0] text-white cursor-pointer"
                  >
                    LEARN IN 2 MINUTES →
                  </button>
                </div>

                <div className="flex items-center gap-2 text-[13px] text-[#8a8a8a]">
                  <span>10–30 minutes per game (based on players)</span>
                </div>
              </div>

              <div className="relative h-[320px] sm:h-[440px] flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.16]" viewBox="0 0 500 440" fill="none" stroke="#888888" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M90 110 C70 60, 110 20, 155 40 C190 55, 185 110, 150 120" />
                  <circle cx="105" cy="95" r="5" />
                  <path d="M180 120 Q230 70 280 115 Q260 155 210 150 Z" />
                  <circle cx="242" cy="115" r="10" />
                  <path d="M295 160 L315 125 L345 145 L375 125 L395 160 Q390 215 345 215 Q300 215 295 160 Z" />
                  <path d="M350 280 L415 215 L455 290 Q405 310 350 280 Z" />
                </svg>

                <button type="button" onClick={() => setInfoModal('cards')} className="hero-card hero-card-croc" title="View Crocodile & special cards">
                  <div className="text-[16px] font-bold tracking-[-0.2px]">Crocodile</div>
                  <div className="flex-1 flex items-center justify-center">
                    <svg viewBox="0 0 120 140" width="110" height="130">
                      <path d="M35 28 C65 18, 92 38, 86 72 C82 95, 58 118, 22 122 C16 116, 26 105, 42 96 C62 85, 68 62, 56 44 C48 34, 34 38, 35 28 Z" fill="#8b9e4b" stroke="#2c3a16" strokeWidth="2.5" />
                      <path d="M22 122 L48 110 L42 126 Z" fill="#6d7f36" stroke="#2c3a16" strokeWidth="2" />
                      <circle cx="38" cy="108" r="2.5" fill="#111" />
                    </svg>
                  </div>
                </button>

                <button type="button" onClick={() => setInfoModal('cards')} className="hero-card hero-card-trex" title="View T-Rex & special cards">
                  <div className="text-[16px] font-bold tracking-[-0.2px]">T-Rex</div>
                  <div className="flex-1 flex items-center justify-center">
                    <svg viewBox="0 0 120 140" width="110" height="130">
                      <path d="M64 20 C84 18, 96 32, 92 48 C88 58, 76 58, 72 68 C82 84, 78 108, 62 124 L48 124 L54 102 C38 106, 26 116, 18 124 L14 114 C26 96, 36 80, 48 64 C52 54, 48 34, 64 20 Z" fill="#b4a758" stroke="#3d3510" strokeWidth="2.5" />
                      <circle cx="78" cy="34" r="2.5" fill="#111" />
                    </svg>
                  </div>
                </button>

                <button type="button" onClick={() => setInfoModal('learn')} className="hero-card hero-card-dragon" title="Dragon — Highest base card">
                  <div className="text-[16px] font-bold tracking-[-0.2px]">Dragon</div>
                  <div className="flex-1 flex items-center justify-center">
                    <svg viewBox="0 0 140 165" width="132" height="155">
                      <path d="M68 74 L14 44 L18 108 L54 96 Z" fill="#a82610" stroke="#3b0c04" strokeWidth="2.5" />
                      <path d="M84 74 L132 48 L124 112 L94 96 Z" fill="#a82610" stroke="#3b0c04" strokeWidth="2.5" />
                      <path d="M74 22 C88 18, 102 26, 98 38 C94 48, 82 48, 80 64 C92 84, 96 118, 82 148 C64 156, 48 144, 52 118 C54 98, 62 82, 66 64 C66 48, 62 30, 74 22 Z" fill="#c94318" stroke="#3b0c04" strokeWidth="2.5" />
                      <path d="M84 22 L96 8 M92 24 L106 14" stroke="#3b0c04" strokeWidth="3" strokeLinecap="round" />
                      <circle cx="84" cy="32" r="2.5" fill="#ffd740" />
                    </svg>
                  </div>
                </button>
              </div>
            </section>

            <HomeSections
              colorblindMode={colorblindMode}
              onCreateRoom={() => {
                setError(null);
                setPlayModalOpen(true);
                window.scrollTo({ top: 0 });
              }}
            />
          </div>
        </main>

        {playModalOpen && (
          <div className="fixed inset-0 z-50 bg-[#151515] text-white overflow-y-auto ml-[40px] sm:ml-[56px]">
            <div className="max-w-[1160px] mx-auto px-6 sm:px-14 pt-12 pb-20 space-y-12">
              <h1 className="font-display text-[36px] sm:text-[42px] leading-none uppercase text-white">Play Lisko</h1>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14 items-start">
                <section className="space-y-4">
                  <h2 className="font-display text-[20px] uppercase text-white">2–6 Players</h2>
                  <button
                    type="button"
                    onClick={handleCreateRoom}
                    disabled={busy}
                    className="w-full text-left rounded-[4px] border border-white/20 hover:border-[#00a800] bg-white/[0.03] hover:bg-white/[0.05] p-6 space-y-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <div className="text-[16px] font-bold text-white">Create Room</div>
                    <p className="text-[13px] text-[#b5b5b5]">Host a private 6-letter room code table for up to 6 players.</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setPlayModalOpen(false);
                      setJoinCodeOpen(true);
                    }}
                    disabled={busy}
                    className="w-full text-left rounded-[4px] border border-white/20 hover:border-[#00a800] bg-white/[0.03] hover:bg-white/[0.05] p-6 space-y-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <div className="text-[16px] font-bold text-white">Join Room</div>
                    <p className="text-[13px] text-[#b5b5b5]">Enter a 6-letter room code to join a friend&rsquo;s private table.</p>
                  </button>
                </section>

                <section className="rounded-[4px] border border-white/15 bg-white/[0.06] p-7 space-y-5">
                  <div>
                    <div className="text-[16px] font-bold text-white">
                      {authUser ? `Signed in as ${authUser.username}` : 'Create an account'}
                    </div>
                    <p className="text-[13.5px] text-[#c5c5c5]">
                      {authUser ? 'Your account is active.' : 'Username + password only. No email required.'}
                    </p>
                  </div>
                  {!authUser && (
                    <>
                      <ul className="list-[square] pl-6 space-y-1.5 text-[14px] text-white marker:text-white">
                        <li>Keep a unique username</li>
                        <li>Save your selected animal avatar</li>
                        <li>Auto-fill your player name when joining rooms</li>
                        <li>Appear on the leaderboard, with rivals and clans</li>
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          setPlayModalOpen(false);
                          setAuthPage('register');
                          window.scrollTo({ top: 0 });
                        }}
                        className="inline-flex items-center gap-2 rounded-[4px] bg-[#00a800] hover:bg-[#00c400] text-white text-[13px] font-bold uppercase px-5 py-3 cursor-pointer"
                      >
                        Create Account
                      </button>
                    </>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}

        {joinCodeOpen && (
          <>
            <JoinCodeScreen
              value={joinCode}
              preview={preview}
              busy={busy}
              error={error}
              onChange={(next) => {
                setError(null);
                setJoinCode(next);
              }}
              onSubmit={handleJoinCodeStep}
              onCancel={() => {
                setJoinCodeOpen(false);
                setError(null);
                setPlayModalOpen(true);
              }}
              onWatch={watchRoom}
              onOpenPreferences={() => setInfoModal('preferences')}
              onGoHome={() => {
                setJoinCodeOpen(false);
                setPlayModalOpen(false);
                setError(null);
              }}
            />
            <div className="relative z-90">{authCornerBtn}</div>
          </>
        )}

        {namePromptAction && (
          <NamePromptModal
            title="HI!"
            subtitle="What's your player name?"
            value={displayName}
            busy={busy}
            error={error}
            submitLabel="Confirm"
            onChange={setDisplayName}
            onRandomize={() => {
              setError(null);
              setDisplayName(makeRandomPlayerName());
            }}
            onSubmit={handleConfirmName}
            onClose={() => {
              setNamePromptAction(null);
              setError(null);
              window.history.replaceState({}, '', '/');
            }}
          />
        )}

        {infoModals}
        {toastEl}
      </>
    );
  }

  // ---------- LOBBY ----------
  if (game.phase === 'LOBBY') {
    return (
      <>
        {authCornerBtn}
        <LobbyView
          game={game}
          connected={connected}
          isHost={isHost}
          chatMessages={chatMessages}
          copiedCode={copiedCode}
          copiedLink={copied}
          onCopyCode={copyRoomCode}
          onCopyLink={copyInviteLink}
          onLeave={() => setConfirmLeaveOpen(true)}
          onKick={(targetPlayerId) => emitWithAck('room:kick', { roomCode: game.roomCode, targetPlayerId })}
          onUpdateSettings={updateSettings}
          onSetTeam={(team, targetPlayerId) =>
            emitWithAck('room:set_team', { roomCode: game.roomCode, team, ...(targetPlayerId ? { targetPlayerId } : {}) })
          }
          onStartGame={() => emitWithAck('game:start', { roomCode: game.roomCode })}
          onSendChat={(text, gifId) => emitWithAck('room:chat', { roomCode: game.roomCode, text, ...(gifId ? { gifId } : {}) })}
          onTakeSeat={takeSeat}
          onOpenRules={() => setInfoModal('learn')}
          onOpenPreferences={() => setInfoModal('preferences')}
          onChangeNickname={() => {
            setError(null);
            setDisplayName(me?.name ?? displayName);
            setRenamingInRoom(true);
          }}
        />
        {renamingInRoom && (
          <NamePromptModal
            title="NICKNAME"
            subtitle="What's your player name?"
            value={displayName}
            submitLabel="Confirm"
            onChange={setDisplayName}
            onRandomize={() => setDisplayName(makeRandomPlayerName())}
            onSubmit={(e) => {
              e.preventDefault();
              const clean = displayName.trim();
              if (!clean) return;
              emitWithAck('room:rename', { roomCode: game.roomCode, displayName: clean });
              if (session) {
                const next = { ...session, displayName: clean };
                saveSession(next);
                setSession(next);
              }
              setRenamingInRoom(false);
            }}
            onClose={() => setRenamingInRoom(false)}
          />
        )}
        {infoModals}
        {confirmLeaveModal}
        {copiedBanner}
        {toastEl}
      </>
    );
  }

  // ---------- ACTIVE TABLE ----------
  return (
    <>
      <GameTableView
        game={game}
        connected={connected}
        muted={muted}
        colorblindMode={colorblindMode}
        clockOffsetMs={clockOffsetMs}
        chatMessages={chatMessages}
        floatingReactions={floatingReactions}
        rulesDrawerOpen={rulesDrawerOpen}
        onSetRulesDrawerOpen={setRulesDrawerOpen}
        onEmit={emitWithAck}
        onLoadHistory={loadHistory}
        onToast={showToast}
        onLeave={() => setConfirmLeaveOpen(true)}
        onOpenPreferences={() => setInfoModal('preferences')}
        onOpenSpecialCards={() => setInfoModal('cards')}
        onCopyCode={copyRoomCode}
      />
      {infoModals}
      {confettiLayer}
      {confirmLeaveModal}
      {copiedBanner}
      {toastEl}
    </>
  );
}
