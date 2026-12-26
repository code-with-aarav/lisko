import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { RoomChatMessage, SanitizedGameState } from '@lisko/shared';

export interface SavedSession {
  roomCode: string;
  sessionToken: string;
  displayName: string;
}

export interface FloatingReaction {
  id: string;
  senderName: string;
  emoji: string;
}

interface UseGameSocketOptions {
  session: SavedSession | null;
  onToast: (msg: string) => void;
  onSessionInvalid: () => void;
  onChatMessage?: (msg: RoomChatMessage) => void;
}

export function useGameSocket({ session, onToast, onSessionInvalid, onChatMessage }: UseGameSocketOptions) {
  const [game, setGame] = useState<SanitizedGameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [chatMessages, setChatMessages] = useState<RoomChatMessage[]>([]);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);

  const socketRef = useRef<Socket | null>(null);
  const onToastRef = useRef(onToast);
  const onSessionInvalidRef = useRef(onSessionInvalid);
  const onChatMessageRef = useRef(onChatMessage);
  onToastRef.current = onToast;
  onSessionInvalidRef.current = onSessionInvalid;
  onChatMessageRef.current = onChatMessage;

  const resetRoomState = useCallback(() => {
    setGame(null);
    setConnected(false);
    setChatMessages([]);
    setFloatingReactions([]);
    setClockOffsetMs(0);
  }, []);

  useEffect(() => {
    if (!session) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      resetRoomState();
      return;
    }

    const socketUrl = import.meta.env.VITE_SOCKET_URL || undefined;
    const socket = io(socketUrl, {
      auth: { roomCode: session.roomCode, sessionToken: session.sessionToken },
      reconnection: true,
      reconnectionDelay: 500,
      reconnectionDelayMax: 4000,
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', (err) => {
      setConnected(false);
      if (err.message === 'UNAUTHORIZED') {
        onToastRef.current('Room expired or session invalid.');
        resetRoomState();
        onSessionInvalidRef.current();
      }
    });
    socket.on('session:replaced', () => {
      onToastRef.current('Opened in another tab.');
      socket.disconnect();
    });
    socket.on('room:kicked', () => {
      onToastRef.current('Removed from room by host.');
      resetRoomState();
      onSessionInvalidRef.current();
    });
    socket.on('game:state', (incoming: SanitizedGameState) => {
      if (typeof incoming.serverNow === 'number') {
        setClockOffsetMs(incoming.serverNow - Date.now());
      }
      setGame((prev) => {
        if (prev && prev.roomCode === incoming.roomCode && incoming.stateVersion < prev.stateVersion) {
          return prev;
        }
        return incoming;
      });
    });
    socket.on('social:reaction', (r: FloatingReaction) => {
      setFloatingReactions((prev) => [...prev.slice(-4), r]);
      window.setTimeout(() => {
        setFloatingReactions((prev) => prev.filter((x) => x.id !== r.id));
      }, 2400);
    });
    socket.on('room:chat_history', (history: RoomChatMessage[]) => {
      setChatMessages(Array.isArray(history) ? history : []);
    });
    socket.on('room:chat', (msg: RoomChatMessage) => {
      setChatMessages((prev) => [...prev.slice(-49), msg]);
      onChatMessageRef.current?.(msg);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
    // Renaming only changes displayName, which must not reconnect the socket.
  }, [session?.roomCode, session?.sessionToken, resetRoomState]); // eslint-disable-line react-hooks/exhaustive-deps

  const emitWithAck = useCallback((event: string, payload: unknown) => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit(event, payload, (res: { ok: boolean; message?: string }) => {
      if (res && !res.ok && res.message) onToastRef.current(res.message);
    });
  }, []);

  return {
    game,
    connected,
    chatMessages,
    floatingReactions,
    clockOffsetMs,
    emitWithAck,
    resetRoomState,
  };
}
