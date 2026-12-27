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
import { Avatar, AvatarPicker } from './components/Avatar';
import { useCrew } from './crew/CrewContext';
import { Door } from './ui/Door';
import { Home, type HomePage } from './ui/Home';
import { TopBar, TopBarButton } from './ui/TopBar';
import { CardView } from './components/CardView';
import { GameTableView } from './components/GameTableView';
import { HomeSections } from './components/HomeSections';
import { JoinCodeScreen } from './components/JoinCodeScreen';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LobbyView } from './components/LobbyView';
import { NamePromptModal } from './components/NamePromptModal';
import { PreferencesModal } from './components/PreferencesModal';
import { useGameSocket, type SavedSession } from './hooks/useGameSocket';
import { isRejoinSeatGone, readRejoinSeat, saveRejoinSeat } from './rejoin';
import { playTone, setMusic, setVoices } from './sfx';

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
const MUSIC_KEY = 'lisko_music_v1';
const VOICES_KEY = 'lisko_voices_v1';
/** Kept for the tab only, so the door asks again next visit. */
const DOOR_SKIPPED_KEY = 'lisko_door_skipped_v1';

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
  const { status: crewStatus } = useCrew();
  const [doorSkipped, setDoorSkipped] = useState(() => {
    try {
      return sessionStorage.getItem(DOOR_SKIPPED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [learnOpen, setLearnOpen] = useState(false);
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
  const [music, setMusicOn] = useState(() => localStorage.getItem(MUSIC_KEY) !== '0');
  const [voices, setVoicesOn] = useState(() => localStorage.getItem(VOICES_KEY) !== '0');
  const [avatarId, setAvatarId] = useState<AvatarId>(() => readSavedAvatar());
  const [confettiBurst, setConfettiBurst] = useState<Array<{ id: number; left: string; color: string; delay: string }>>([]);
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<{ title: string; subtitle: string } | null>(null);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  const lastTurnRef = useRef<string | null>(null);
  const lastResultRef = useRef<string | null>(null);
  const lastStartRef = useRef<string | number | null>(null);
  const riskCountRef = useRef({ key: '', count: 0 });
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
    if (session && game) playTone('kicked', muted);
    if (rejoinSeat?.roomCode === session?.roomCode) updateRejoinSeat(null);
    clearSession();
    // Otherwise a reload would follow the room link and join again on its own.
    window.history.replaceState({}, '', '/');
  }, [rejoinSeat, session, updateRejoinSeat, clearSession]); // eslint-disable-line react-hooks/exhaustive-deps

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
  useEffect(() => {
    localStorage.setItem(VOICES_KEY, voices ? '1' : '0');
    setVoices(voices);
  }, [voices]);
  // Browsers hold sound back until the first tap or key press.
  useEffect(() => {
    localStorage.setItem(MUSIC_KEY, music ? '1' : '0');
    const want = music && !muted;
    if (!want) return setMusic(false);
    const start = () => setMusic(true);
    start();
    window.addEventListener('pointerdown', start);
    window.addEventListener('keydown', start);
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, [music, muted]);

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
    // The first deal of a match.
    if (game.phase !== 'LOBBY' && game.startedAt && lastStartRef.current !== game.startedAt) {
      if (lastStartRef.current !== null || game.roundNumber === 1) playTone('start', muted);
      lastStartRef.current = game.startedAt;
    }
    // Someone has just staked their round on Risk it!
    const riskKey = `${game.startedAt}:${game.roundNumber}`;
    const risking = game.players.filter((p) => p.riskingThisRound).length;
    if (riskCountRef.current.key === riskKey && risking > riskCountRef.current.count) playTone('risk', muted);
    riskCountRef.current = { key: riskKey, count: risking };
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
        const last = !game.winningTeam && game.players.length > 2 && mine.rank === Math.max(...(game.standings ?? []).map((st) => st.rank));
        playTone(won ? 'victory' : last ? 'last' : 'defeat', muted);
        if (won) triggerConfetti();
      }
    } else if (game.turnPlayerId === game.myId && lastTurnRef.current !== game.myId && (game.phase === 'CALLING' || game.phase === 'PLAYING_TRICK')) {
      playTone('turn', muted);
    }
    lastTurnRef.current = game.turnPlayerId;
  }, [game?.phase, game?.turnPlayerId, game?.stateVersion, muted, triggerConfetti]); // eslint-disable-line react-hooks/exhaustive-deps

  // Nudge whoever sits on their turn for too long.
  const myTurn = Boolean(game && game.turnPlayerId === game.myId && (game.phase === 'CALLING' || game.phase === 'PLAYING_TRICK'));
  useEffect(() => {
    if (!myTurn) return;
    const nudge = window.setTimeout(() => playTone('slow', muted), 20_000);
    return () => window.clearTimeout(nudge);
  }, [myTurn, game?.stateVersion, muted]);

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

  const openPlay = () => {
    setError(null);
    setInfoModal(null);
    setLearnOpen(false);
    setPlayModalOpen(true);
    window.scrollTo({ top: 0 });
  };

  const openHomePage = (page: HomePage) => {
    if (page === 'learn') setLearnOpen(true);
    else if (page === 'account') setAuthPage('register');
    else setInfoModal(page);
  };

  const updateSettings = (next: RoomSettings) => {
    if (!game) return;
    emitWithAck('room:settings', { roomCode: game.roomCode, settings: next });
  };

  const me = game?.players.find((p) => p.id === game.myId) ?? null;
  const isHost = Boolean(me?.isHost);
  const confirmLeaveModal = confirmLeaveOpen && (
    <div className="fixed inset-0 z-90 bg-ink/70 flex items-center justify-center p-4" onClick={() => setConfirmLeaveOpen(false)}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="leave-room-title"
        className="w-full max-w-[360px] border border-ink bg-white p-6 space-y-4 shadow-[6px_6px_0_#0A0A0A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1.5">
          <h2 id="leave-room-title" className="font-display text-[20px] text-ink leading-tight">Leave Room?</h2>
          <p className="text-[13.5px] text-ink/70 leading-snug">
            Are you sure you want to leave room <strong className="font-mono text-ink ">{game?.roomCode ?? session?.roomCode}</strong>?
          </p>
          {game?.phase !== 'GAME_OVER' && !session?.spectator && (
            <p className="text-[12.5px] text-ink/70 leading-snug">
              {leavingFreesSeat
                ? 'Your seat opens up for someone else. You can join again with the room code.'
                : `Your seat is kept. You can rejoin from the home page on this device.${
                    game && game.phase !== 'LOBBY' && normalizeTableOptions(game.settings.tableOptions).botTakeover ? ' A bot plays for you until then.' : ''
                  }`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2.5 pt-1">
          <button type="button" onClick={() => setConfirmLeaveOpen(false)} className="flex-1 border border-ink hover:border-ink text-ink/70 hover:text-ink py-2.5 text-[12.5px] font-bold cursor-pointer">
            Cancel
          </button>
          <button type="button" onClick={leaveRoom} className="flex-1 bg-ink hover:bg-ink text-white py-2.5 text-[12.5px] font-bold cursor-pointer">
            Leave Room
          </button>
        </div>
      </div>
    </div>
  );

  const copiedBanner = copiedNotice && (
    <div
      role="status"
      className="animate-slide-in-left fixed left-0 bottom-24 z-90 w-[min(360px,calc(100vw-16px))] bg-sun text-black px-6 py-5 shadow-[0_14px_36px_rgba(0,0,0,0.45)] flex items-start justify-between gap-4"
    >
      <div className="space-y-1.5 min-w-0">
        <div className="font-display text-[17px] leading-tight text-black">{copiedNotice.title}</div>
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
      className="fixed top-0 right-0 z-50 h-[32px] bg-hot hover:bg-hot text-ink text-[12px] font-bold pl-[18px] pr-[24px] flex items-center gap-2 transition-colors cursor-pointer"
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
      className="fixed top-0 right-0 z-50 h-[32px] bg-hot hover:bg-hot text-ink text-[12px] font-bold pl-[24px] pr-[28px] flex items-center gap-2 transition-colors cursor-pointer"
    >
      REGISTER | LOGIN
    </button>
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
        music={music}
        voices={voices}
        onToggleMusic={() => setMusicOn((v) => !v)}
        onToggleVoices={() => setVoicesOn((v) => !v)}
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
      <div className="fixed inset-0 z-70 bg-ink/70 flex items-center justify-center p-4" onClick={() => setInfoModal(null)}>
        <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto border border-ink bg-white p-6 space-y-4 shadow-[6px_6px_0_#0A0A0A]" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b border-ink pb-3">
            <h2 className="font-display text-xl text-ink ">
              {infoModal === 'learn' ? 'Learn to play' : 'Special cards (18)'}
            </h2>
            <button type="button" onClick={() => setInfoModal(null)} className="px-2.5 py-1 text-xs font-semibold bg-white text-ink/70 hover:text-ink cursor-pointer">
              Close
            </button>
          </div>
          {infoModal === 'learn' ? (
            <div className="space-y-4 text-sm text-ink/70 leading-relaxed">
              <p>
                <strong className="text-ink">Goal:</strong> Win piles (tricks) the <strong className="text-ink">exact</strong> number of times you predict each round.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className=" border border-ink bg-white p-3 space-y-1">
                  <div className="font-bold text-ink ">1. 10 Rounds &amp; Random Trump</div>
                  <p>Round N deals N cards (1→10) with a random trump color every round.</p>
                </div>
                <div className=" border border-ink bg-white p-3 space-y-1">
                  <div className="font-bold text-ink ">2. Guess Your Tricks</div>
                  <p>Hook Rule applies from Round 2 in Classic mode (exempt Round 1).</p>
                </div>
                <div className=" border border-ink bg-white p-3 space-y-1">
                  <div className="font-bold text-ink ">3. Scoring</div>
                  <p>Exact: <strong className="text-ink">+20 + 10 × tricks</strong>. Miss: <strong className="text-ink">−10 × |diff|</strong>.</p>
                </div>
                <div className=" border border-ink bg-white p-3 space-y-1">
                  <div className="font-bold text-ink ">4. Trick Hierarchy</div>
                  <p><strong>Salamander (void) → Komodo → First Dragon → T-Rex → Highest Trump → Highest Lead → First Snake-tier</strong>.</p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setInfoModal(null);
                    if (!game) openPlay();
                  }}
                  className="px-4 py-2 bg-hot hover:bg-hot text-ink text-xs font-bold cursor-pointer"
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
                  <div key={id} className="flex gap-3 border border-ink bg-white p-2.5 items-center">
                    <CardView card={{ id: `preview-${id}`, kind: 'special', specialId: id }} compact colorblindMode={colorblindMode} />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-ink">{meta.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 bg-white text-ink/70 tabular">×{meta.defaultCount}</span>
                      </div>
                      <p className="text-xs text-ink/70 leading-snug">{meta.summary}</p>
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
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-80 bg-white border border-ink px-4 py-2 text-xs text-ink shadow-[6px_6px_0_#0A0A0A]">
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
      <div className="min-h-screen bg-white text-ink flex items-center justify-center p-6">
        <div className="w-full max-w-sm border border-ink bg-white p-6 text-center space-y-4 shadow-[6px_6px_0_#0A0A0A]">
          <div className="w-8 h-8 mx-auto rounded-full border-2 border-ink border-t-transparent animate-spin" />
          <div className="space-y-1">
            <h1 className="font-display text-lg ">Reconnecting</h1>
            <p className="text-xs text-ink/70">
              Joining room <strong className="font-mono text-ink">{session.roomCode}</strong>…
            </p>
          </div>
          <button
            type="button"
            onClick={leaveRoom}
            className="px-4 py-2 border border-ink hover:border-ink text-xs font-bold text-ink/70 hover:text-ink cursor-pointer"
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
        {crewStatus === 'checking' ? (
          <div className="min-h-screen bg-ink" />
        ) : crewStatus === 'locked' && !doorSkipped && !initialRoomCode ? (
          <Door
            onSkip={() => {
              try {
                sessionStorage.setItem(DOOR_SKIPPED_KEY, '1');
              } catch {}
              setDoorSkipped(true);
            }}
          />
        ) : playModalOpen ? (
          <div className="min-h-[100dvh] bg-white text-ink flex flex-col">
            <TopBar onHome={() => setPlayModalOpen(false)}>
              <TopBarButton onClick={() => setPlayModalOpen(false)}>Back</TopBarButton>
            </TopBar>
            <h1 className="sr-only">Play Lisko</h1>
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2">
              <section className="relative overflow-hidden bg-sky border-b-[6px] lg:border-b-0 lg:border-r-[6px] border-ink p-5 sm:p-8 flex flex-col gap-4">
                <div aria-hidden="true" className="lk-dots absolute inset-0 opacity-60" />
                <h2 className="lk-drop relative m-0 font-display text-[clamp(36px,5vw,64px)]">Who’s playing?</h2>
                <div className="relative flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    maxLength={20}
                    aria-label="Player name"
                    placeholder={authUser?.username ?? 'Player name'}
                    className="flex-1 min-w-[180px] h-[52px] px-3 text-[18px] font-bold"
                  />
                  <button type="button" onClick={() => setDisplayName(makeRandomPlayerName())} className="lk-btn lk-btn-sun h-[52px]">
                    Surprise me
                  </button>
                </div>
                <div className="relative flex-1 min-h-[160px] flex items-center justify-center">
                  <span key={avatarId} className="lk-pop block rotate-[-3deg] shadow-[10px_10px_0_#0A0A0A]">
                    <Avatar id={avatarId} size={220} className="border-[6px]" />
                  </span>
                </div>
                <div className="relative bg-white border-[6px] border-ink p-2">
                  <AvatarPicker value={avatarId} onChange={handleSelectAvatar} size={46} />
                </div>
              </section>
              <div className="flex flex-col">
                <button
                  type="button"
                  onClick={() => {
                    const typed = displayName.trim();
                    if (typed) saveDisplayName(typed);
                    void handleCreateRoom();
                  }}
                  disabled={busy}
                  className="group flex-1 min-h-[180px] text-left bg-hot text-ink border-0 border-b-[6px] border-ink p-6 sm:p-10 cursor-pointer disabled:opacity-50"
                >
                  <span className="block whitespace-nowrap font-black leading-[0.9] text-[clamp(34px,5vw,72px)] transition-[font-stretch] duration-300 [font-stretch:110%] group-hover:[font-stretch:150%]">Create Room</span>
                  <span className="block mt-3 text-[16px] font-bold">You get a 6-letter code and all the power.</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const typed = displayName.trim();
                    if (typed) saveDisplayName(typed);
                    setError(null);
                    setPlayModalOpen(false);
                    setJoinCodeOpen(true);
                  }}
                  disabled={busy}
                  className="group flex-1 min-h-[160px] text-left bg-white text-ink border-0 border-b-[6px] border-ink p-6 sm:p-10 cursor-pointer disabled:opacity-50"
                >
                  <span className="block whitespace-nowrap font-black leading-[0.9] text-[clamp(34px,5vw,72px)] transition-[font-stretch] duration-300 [font-stretch:75%] group-hover:[font-stretch:125%]">Join Room</span>
                  <span className="block mt-3 text-[16px] font-bold">Got a code? Six letters. Ask whoever keeps saying “just join, bro”.</span>
                </button>
                <section className="bg-sun p-5 sm:px-10 flex flex-wrap items-center justify-between gap-3">
                  <p className="m-0 max-w-[26em] text-[15px] font-bold">
                    {authUser
                      ? `Signed in as ${authUser.username}. Your name, face and wins are saved.`
                      : 'No account needed. One keeps your name and face, and puts you on the leaderboard.'}
                  </p>
                  {!authUser && (
                    <button
                      type="button"
                      onClick={() => {
                        setPlayModalOpen(false);
                        setAuthPage('register');
                        window.scrollTo({ top: 0 });
                      }}
                      className="lk-btn"
                    >
                      Create Account
                    </button>
                  )}
                </section>
              </div>
            </div>
          </div>
        ) : learnOpen ? (
          <div className="min-h-screen bg-white text-ink">
            <TopBar onHome={() => setLearnOpen(false)}>
              <TopBarButton onClick={() => setLearnOpen(false)}>Back</TopBarButton>
            </TopBar>
            <div className="w-full max-w-[1120px] mx-auto px-5 sm:px-10">
              <HomeSections colorblindMode={colorblindMode} onCreateRoom={openPlay} />
            </div>
          </div>
        ) : joinCodeOpen || namePromptAction ? (
          <div className="min-h-screen bg-sun" />
        ) : (
          <Home
            avatarId={avatarId}
            colorblindMode={colorblindMode}
            signedInAs={authUser?.username ?? null}
            rejoinRoomCode={rejoinSeat?.roomCode ?? null}
            onRejoin={() => rejoinSeat && rejoinRoom(rejoinSeat)}
            onDismissRejoin={() => updateRejoinSeat(null)}
            onPickAvatar={handleSelectAvatar}
            onPlay={openPlay}
            onOpen={openHomePage}
            onLogout={handleLogout}
          />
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
