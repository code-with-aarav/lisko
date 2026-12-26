import { randomUUID } from 'node:crypto';
import type { Server } from 'socket.io';
import type { AvatarId, GameState, RoomChatMessage, RoomSettings, TeamId } from '@lisko/shared';
import {
  addPlayerToLobby,
  completeTrickHold,
  createDefaultRoomSettings,
  createLobbyState,
  getForbiddenBid,
  getLegalCardIds,
  playCard,
  projectForSeat,
  resolvePrompt,
  resolvePromptTimeout,
  setPlayerTeam,
  startMatch,
  startNextRound,
  submitBid,
  updateRoomSettings,
  type EngineResult,
} from '@lisko/game-engine';
import {
  createCryptoRng,
  generateRoomCode,
  generateToken,
  sha256,
} from './crypto.js';
import type { PersistenceStore, RoomSnapshotRecord } from './db.js';

export interface ActiveRoom {
  code: string;
  state: GameState;
  sessions: Map<string, string>; // sessionTokenHash -> playerId
  sockets: Map<string, string>; // playerId -> socketId
  avatars: Map<string, AvatarId>; // playerId -> selected built-in avatar
  chatHistory: RoomChatMessage[]; // capped ring buffer (max 50)
  hostTimer: NodeJS.Timeout | null;
  trickTimer: NodeJS.Timeout | null;
  promptTimer: NodeJS.Timeout | null;
  turnTimer: NodeJS.Timeout | null;
  turnExpiresAt: number | null;
  snapshotTimer: NodeJS.Timeout | null;
  snapshotDirty: boolean;
  creatorIp?: string;
  lastActivityAt: number;
}

const HOST_FAILOVER_MS = 45_000;
const TRICK_HOLD_MS = 1_500;
const SNAPSHOT_DEBOUNCE_MS = 250;
const MAX_CHAT_HISTORY = 50;
const IDLE_LOBBY_TTL_MS = 30 * 60_000;
const MAX_ACTIVE_ROOMS = 50;
const MAX_ROOMS_PER_IP = 5;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class RoomManager {
  private readonly rooms = new Map<string, ActiveRoom>();
  private readonly rng = createCryptoRng();
  private io: Server | null = null;
  private readonly gcInterval: NodeJS.Timeout;
  private readonly hostFailoverMs: number;
  private readonly retryBackoffsMs: number[];

  constructor(
    private readonly db: PersistenceStore,
    opts?: { hostFailoverMs?: number; retryBackoffsMs?: number[] }
  ) {
    this.hostFailoverMs = opts?.hostFailoverMs ?? HOST_FAILOVER_MS;
    this.retryBackoffsMs = opts?.retryBackoffsMs ?? [0, 100, 300];
    this.gcInterval = setInterval(() => this.sweepIdleRooms(), 60_000);
    this.gcInterval.unref();
  }

  attachIo(io: Server): void {
    this.io = io;
  }

  getRoom(code: string): ActiveRoom | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  activeRoomCount(): number {
    return this.rooms.size;
  }

  isSeated(room: ActiveRoom, playerId: string): boolean {
    return room.state.players.some((p) => p.id === playerId);
  }

  async hydrateFromStore(): Promise<void> {
    const snapshots = await this.db.loadRoomSnapshots();
    const now = Date.now();
    for (const snap of snapshots) {
      try {
        await this.restoreRoom(snap, now);
      } catch (err) {
        // One unreadable snapshot must not stop the server from starting.
        const code = snap.roomCode.toUpperCase();
        const broken = this.rooms.get(code);
        if (broken) this.clearTimers(broken);
        this.rooms.delete(code);
        console.error(
          JSON.stringify({
            event: 'room_restore_failed',
            roomCode: code,
            error: err instanceof Error ? err.message : String(err),
          })
        );
      }
    }
  }

  private async restoreRoom(snap: RoomSnapshotRecord, now: number): Promise<void> {
    const state = structuredClone(snap.state);
    for (const p of state.players) p.connected = false;
    const room: ActiveRoom = {
      code: snap.roomCode.toUpperCase(),
      state,
      sessions: new Map(snap.sessions),
      sockets: new Map(),
      avatars: new Map(snap.avatars),
      chatHistory: snap.chatHistory.slice(-MAX_CHAT_HISTORY),
      hostTimer: null,
      trickTimer: null,
      promptTimer: null,
      turnTimer: null,
      turnExpiresAt: null,
      snapshotTimer: null,
      snapshotDirty: false,
      lastActivityAt: snap.updatedAt || now,
    };
    this.rooms.set(room.code, room);

    // Recover interrupted phases immediately on boot.
    const prevPhase = room.state.phase;
    let changed = false;
    if (room.state.phase === 'AWAITING_PROMPT' && room.state.pendingPrompt && room.state.pendingPrompt.expiresAt <= now) {
      const res = resolvePromptTimeout(room.state, this.rng, now);
      if (res.ok && res.state !== room.state) {
        room.state = res.state;
        changed = true;
      }
    }
    if (room.state.phase === 'TRICK_RESOLUTION') {
      const res = completeTrickHold(room.state, now);
      if (res.ok && res.state !== room.state) {
        room.state = res.state;
        changed = true;
      }
    }

    if (room.state.phase === 'GAME_OVER' && prevPhase !== 'GAME_OVER') {
      void this.saveCompletedMatchWithRetry(room.state);
    }
    this.armPhaseTimers(room);
    if (changed) {
      room.snapshotDirty = true;
      await this.flushSnapshot(room);
    }
  }

  createRoom(displayName?: string, avatarId?: AvatarId, creatorIp = 'unknown') {
    if (this.rooms.size >= MAX_ACTIVE_ROOMS) {
      return { ok: false as const, code: 'RATE_LIMITED' as const, message: 'Server room capacity reached.' };
    }
    let ipCount = 0;
    for (const r of this.rooms.values()) {
      if (r.creatorIp === creatorIp) ipCount += 1;
    }
    if (ipCount >= MAX_ROOMS_PER_IP) {
      return { ok: false as const, code: 'RATE_LIMITED' as const, message: `Maximum active rooms per IP reached (${MAX_ROOMS_PER_IP}).` };
    }
    const existing = new Set(this.rooms.keys());
    const code = generateRoomCode(existing);
    const sessionToken = generateToken(24);
    const playerId = `p-${generateToken(6)}`;
    const hostName = displayName?.trim() || 'Host';

    const room: ActiveRoom = {
      code,
      state: createLobbyState(code, { id: playerId, name: hostName }, createDefaultRoomSettings()),
      sessions: new Map([[sha256(sessionToken), playerId]]),
      sockets: new Map(),
      avatars: new Map([[playerId, avatarId ?? 'chameleon']]),
      chatHistory: [],
      hostTimer: null,
      trickTimer: null,
      promptTimer: null,
      turnTimer: null,
      turnExpiresAt: null,
      snapshotTimer: null,
      snapshotDirty: false,
      creatorIp,
      lastActivityAt: Date.now(),
    };
    this.rooms.set(code, room);
    this.scheduleSnapshot(room);

    return {
      ok: true as const,
      roomCode: code,
      sessionToken,
      playerId,
    };
  }

  joinRoom(
    code: string,
    opts: { displayName: string; sessionToken?: string; avatarId?: AvatarId }
  ) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false as const, code: 'ROOM_NOT_FOUND' as const, message: 'Room not found or expired.' };
    }

    // Returning player with valid seat sessionToken bypasses lobby locks.
    if (opts.sessionToken) {
      const existingPlayerId = room.sessions.get(sha256(opts.sessionToken));
      if (existingPlayerId && room.state.players.some((p) => p.id === existingPlayerId)) {
        room.lastActivityAt = Date.now();
        return {
          ok: true as const,
          roomCode: room.code,
          sessionToken: opts.sessionToken,
          playerId: existingPlayerId,
        };
      }
    }

    if (room.state.settings.locked) {
      return { ok: false as const, code: 'ROOM_LOCKED' as const, message: 'Room is locked by the host.' };
    }

    const playerId = `p-${generateToken(6)}`;
    const res = addPlayerToLobby(room.state, { id: playerId, name: opts.displayName }, Date.now());
    if (!res.ok) return res;

    const sessionToken = generateToken(24);
    room.state = res.state;
    room.sessions.set(sha256(sessionToken), playerId);
    room.avatars.set(playerId, opts.avatarId ?? 'raccoon');
    room.lastActivityAt = Date.now();
    this.scheduleSnapshot(room);
    this.broadcastState(room);

    return { ok: true as const, roomCode: room.code, sessionToken, playerId };
  }

  authenticateSocket(roomCode: string, sessionToken: string): { room: ActiveRoom; playerId: string } | null {
    const room = this.getRoom(roomCode);
    if (!room) return null;
    const playerId = room.sessions.get(sha256(sessionToken));
    if (!playerId) return null;
    if (!room.state.players.some((p) => p.id === playerId)) return null;
    return { room, playerId };
  }

  bindSocket(room: ActiveRoom, playerId: string, socketId: string): void {
    const prevSocketId = room.sockets.get(playerId);
    if (prevSocketId && prevSocketId !== socketId && this.io) {
      this.io.to(prevSocketId).emit('session:replaced', { reason: 'Opened in another tab' });
      this.io.sockets.sockets.get(prevSocketId)?.disconnect(true);
    }
    room.sockets.set(playerId, socketId);
    const p = room.state.players.find((pl) => pl.id === playerId);
    if (p) {
      p.connected = true;
      if (p.isHost && room.hostTimer) {
        clearTimeout(room.hostTimer);
        room.hostTimer = null;
      }
    }
    this.armHostFailover(room);
    room.lastActivityAt = Date.now();
    // Send chat history once to the joining/reconnecting socket and broadcast a single game:state snapshot.
    this.io?.to(socketId).emit('room:chat_history', room.chatHistory);
    this.broadcastState(room);
  }

  unbindSocket(room: ActiveRoom, playerId: string, socketId: string): void {
    if (room.sockets.get(playerId) !== socketId) return;
    room.sockets.delete(playerId);
    const p = room.state.players.find((pl) => pl.id === playerId);
    if (p) {
      p.connected = false;
    }
    this.armHostFailover(room);
    room.lastActivityAt = Date.now();
    this.broadcastState(room);
  }

  /** Also armed when a player returns to a room whose host is still away (all left, or server restarted). */
  private armHostFailover(room: ActiveRoom): void {
    const host = room.state.players.find((p) => p.isHost);
    if (room.hostTimer || (host && room.sockets.has(host.id))) return;
    room.hostTimer = setTimeout(() => {
      room.hostTimer = null;
      this.transferHostIfNeeded(room);
    }, this.hostFailoverMs);
    room.hostTimer.unref();
  }

  private transferHostIfNeeded(room: ActiveRoom): void {
    const host = room.state.players.find((p) => p.isHost);
    if (host && room.sockets.has(host.id)) return;
    const next = room.state.players.find((p) => room.sockets.has(p.id) && p.id !== host?.id);
    if (!next) return;
    if (host) host.isHost = false;
    next.isHost = true;
    room.state.stateVersion += 1;
    this.scheduleSnapshot(room);
    this.broadcastState(room);
  }

  applySettings(room: ActiveRoom, actorId: string, settings: RoomSettings): EngineResult {
    const res = updateRoomSettings(room.state, actorId, settings);
    if (res.ok) this.commit(room, res.state);
    return res;
  }

  setTeam(room: ActiveRoom, actorId: string, team: TeamId, targetPlayerId?: string): EngineResult {
    const res = setPlayerTeam(room.state, actorId, team, targetPlayerId);
    if (res.ok) this.commit(room, res.state);
    return res;
  }

  kickPlayer(room: ActiveRoom, actorId: string, targetPlayerId: string): EngineResult {
    const actor = room.state.players.find((p) => p.id === actorId);
    if (!actor?.isHost) return { ok: false, code: 'FORBIDDEN_NOT_HOST', message: 'Only the host can kick players.' };
    if (room.state.phase !== 'LOBBY') return { ok: false, code: 'INVALID_PHASE', message: 'Can only kick in lobby.' };
    if (actorId === targetPlayerId) return { ok: false, code: 'INVALID_PAYLOAD', message: 'Cannot kick yourself.' };

    const targetIdx = room.state.players.findIndex((p) => p.id === targetPlayerId);
    if (targetIdx === -1) return { ok: false, code: 'INVALID_PAYLOAD', message: 'Player not found.' };

    const kickedSocketId = room.sockets.get(targetPlayerId);
    if (kickedSocketId && this.io) {
      this.io.to(kickedSocketId).emit('room:kicked', { message: 'Removed from room by host.' });
      this.io.sockets.sockets.get(kickedSocketId)?.disconnect(true);
    }
    const state = this.withoutSeat(room, targetPlayerId);
    this.commit(room, state);
    return { ok: true, state };
  }

  /**
   * Leaving the lobby frees the seat. Mid-match, or as the last player, the seat stays reserved
   * so the player can rejoin (FR-041).
   */
  leaveRoom(room: ActiveRoom, playerId: string): EngineResult {
    if (room.state.phase !== 'LOBBY' || room.state.players.length < 2) return { ok: true, state: room.state };
    const state = this.withoutSeat(room, playerId);
    if (!state.players.some((p) => p.isHost)) {
      const next = state.players.find((p) => room.sockets.has(p.id)) ?? state.players[0]!;
      next.isHost = true;
    }
    this.commit(room, state);
    this.armHostFailover(room);
    return { ok: true, state };
  }

  /** Drops the player's session, socket and avatar, and returns the lobby state without their seat. */
  private withoutSeat(room: ActiveRoom, playerId: string): GameState {
    const state = structuredClone(room.state);
    state.players = state.players.filter((p) => p.id !== playerId);
    state.players.forEach((p, idx) => { p.seatIndex = idx; });
    state.stateVersion += 1;
    for (const [hash, pid] of room.sessions.entries()) {
      if (pid === playerId) room.sessions.delete(hash);
    }
    room.sockets.delete(playerId);
    room.avatars.delete(playerId);
    return state;
  }

  startMatch(room: ActiveRoom, actorId: string): EngineResult {
    const res = startMatch(room.state, actorId, this.rng, Date.now());
    if (res.ok) this.commit(room, res.state);
    return res;
  }

  nextRound(room: ActiveRoom, actorId: string): EngineResult {
    const actor = room.state.players.find((p) => p.id === actorId);
    if (!actor?.isHost) return { ok: false, code: 'FORBIDDEN_NOT_HOST', message: 'Only the host can advance rounds.' };
    const res = startNextRound(room.state, this.rng, Date.now());
    if (res.ok) this.commit(room, res.state);
    return res;
  }

  bid(room: ActiveRoom, playerId: string, value: number, expectedVersion: number, riskIt = false): EngineResult {
    const res = submitBid(room.state, playerId, value, expectedVersion, Date.now(), riskIt);
    if (res.ok) this.commit(room, res.state);
    return res;
  }

  play(room: ActiveRoom, playerId: string, cardId: string, expectedVersion: number): EngineResult {
    const res = playCard(room.state, playerId, cardId, expectedVersion, this.rng, Date.now());
    if (res.ok) this.commit(room, res.state);
    return res;
  }

  answerPrompt(room: ActiveRoom, playerId: string, promptId: string, optionId: string): EngineResult {
    const res = resolvePrompt(room.state, playerId, promptId, optionId, this.rng, Date.now());
    if (res.ok) this.commit(room, res.state);
    return res;
  }

  executeTurnTimeout(room: ActiveRoom): EngineResult | null {
    const state = room.state;
    const active = state.players[state.turnIndex];
    if (!active || active.eliminated) return null;
    if (state.phase === 'CALLING') {
      const forbidden = getForbiddenBid(state, active.id);
      const bid = forbidden === 0 ? 1 : 0;
      const res = submitBid(state, active.id, bid, state.stateVersion, Date.now(), false);
      if (res.ok) this.commit(room, res.state);
      return res;
    }
    if (state.phase === 'PLAYING_TRICK') {
      const legal = getLegalCardIds(state, active.id);
      const cardId = legal[0];
      if (!cardId) return null;
      const res = playCard(state, active.id, cardId, state.stateVersion, this.rng, Date.now());
      if (res.ok) this.commit(room, res.state);
      return res;
    }
    return null;
  }

  appendChatMessage(
    room: ActiveRoom,
    playerId: string,
    text: string
  ): { ok: true; message: RoomChatMessage } | { ok: false; code: string; message: string } {
    const sender = room.state.players.find((p) => p.id === playerId);
    if (!sender) {
      return { ok: false, code: 'UNAUTHORIZED', message: 'You are no longer seated in this room.' };
    }
    const entry: RoomChatMessage = {
      id: randomUUID(),
      senderName: sender.name,
      text,
      timestamp: Date.now(),
    };
    room.chatHistory.push(entry);
    if (room.chatHistory.length > MAX_CHAT_HISTORY) {
      room.chatHistory = room.chatHistory.slice(-MAX_CHAT_HISTORY);
    }
    room.lastActivityAt = entry.timestamp;
    this.scheduleSnapshot(room);
    return { ok: true, message: entry };
  }

  private armPhaseTimers(room: ActiveRoom): void {
    if (room.promptTimer) {
      clearTimeout(room.promptTimer);
      room.promptTimer = null;
    }
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = null;
    }
    room.turnExpiresAt = null;

    const state = room.state;
    if (state.phase === 'AWAITING_PROMPT' && state.pendingPrompt) {
      const delay = Math.max(50, state.pendingPrompt.expiresAt - Date.now());
      room.promptTimer = setTimeout(() => {
        room.promptTimer = null;
        const r = resolvePromptTimeout(room.state, this.rng, Date.now());
        if (r.ok && r.state !== room.state) this.commit(room, r.state);
      }, delay);
      room.promptTimer.unref();
      return;
    }

    if (state.phase === 'TRICK_RESOLUTION' && !room.trickTimer) {
      room.trickTimer = setTimeout(() => {
        room.trickTimer = null;
        const r = completeTrickHold(room.state, Date.now());
        if (r.ok && r.state !== room.state) this.commit(room, r.state);
      }, TRICK_HOLD_MS);
      room.trickTimer.unref();
      return;
    }

    const secs = state.settings.turnTimerSeconds ?? 0;
    if (secs > 0 && (state.phase === 'CALLING' || state.phase === 'PLAYING_TRICK')) {
      room.turnExpiresAt = Date.now() + secs * 1000;
      room.turnTimer = setTimeout(() => {
        room.turnTimer = null;
        this.executeTurnTimeout(room);
      }, secs * 1000);
      room.turnTimer.unref();
    }
  }

  private commit(room: ActiveRoom, nextState: GameState): void {
    const prevPhase = room.state.phase;
    room.state = nextState;
    room.lastActivityAt = Date.now();

    if (nextState.phase !== 'TRICK_RESOLUTION' && room.trickTimer) {
      clearTimeout(room.trickTimer);
      room.trickTimer = null;
    }
    if (nextState.phase === 'TRICK_RESOLUTION' && prevPhase !== 'TRICK_RESOLUTION' && room.trickTimer) {
      clearTimeout(room.trickTimer);
      room.trickTimer = null;
    }
    this.armPhaseTimers(room);

    if (nextState.phase === 'GAME_OVER' && prevPhase !== 'GAME_OVER') {
      room.snapshotDirty = true;
      void this.flushSnapshot(room);
      void this.saveCompletedMatchWithRetry(nextState);
    } else {
      this.scheduleSnapshot(room);
    }

    this.broadcastState(room);
  }

  async saveCompletedMatchWithRetry(state: GameState): Promise<void> {
    const backoffs = this.retryBackoffsMs;
    for (let attempt = 0; attempt < backoffs.length; attempt++) {
      if (backoffs[attempt]! > 0) await sleep(backoffs[attempt]!);
      try {
        await this.db.saveCompletedMatch(state);
        return;
      } catch (err) {
        console.error(
          JSON.stringify({
            event: 'match_persist_failed',
            roomCode: state.roomCode,
            attempt: attempt + 1,
            error: err instanceof Error ? err.message : String(err),
          })
        );
      }
    }
  }

  private scheduleSnapshot(room: ActiveRoom): void {
    room.snapshotDirty = true;
    if (room.snapshotTimer) return;
    room.snapshotTimer = setTimeout(() => {
      room.snapshotTimer = null;
      void this.flushSnapshot(room);
    }, SNAPSHOT_DEBOUNCE_MS);
    room.snapshotTimer.unref();
  }

  async flushSnapshot(room: ActiveRoom): Promise<void> {
    if (room.snapshotTimer) {
      clearTimeout(room.snapshotTimer);
      room.snapshotTimer = null;
    }
    if (!room.snapshotDirty) return;
    room.snapshotDirty = false;
    try {
      await this.db.saveRoomSnapshot({
        roomCode: room.code,
        state: room.state,
        sessions: [...room.sessions.entries()],
        avatars: [...room.avatars.entries()],
        chatHistory: room.chatHistory,
        updatedAt: room.lastActivityAt,
      });
    } catch (err) {
      room.snapshotDirty = true;
      console.error(
        JSON.stringify({
          event: 'room_snapshot_failed',
          roomCode: room.code,
          error: err instanceof Error ? err.message : String(err),
        })
      );
    }
  }

  async flushAllSnapshots(): Promise<void> {
    const tasks: Promise<void>[] = [];
    for (const room of this.rooms.values()) {
      if (room.snapshotDirty || room.snapshotTimer) {
        tasks.push(this.flushSnapshot(room));
      }
    }
    await Promise.all(tasks);
  }

  setAvatar(room: ActiveRoom, playerId: string, avatarId: AvatarId): { ok: true } {
    room.avatars.set(playerId, avatarId);
    room.lastActivityAt = Date.now();
    this.scheduleSnapshot(room);
    this.broadcastState(room);
    return { ok: true };
  }

  renamePlayer(room: ActiveRoom, playerId: string, displayName: string): { ok: boolean; code?: string; message?: string } {
    if (room.state.phase !== 'LOBBY') {
      return { ok: false, code: 'INVALID_PHASE', message: 'Nickname can only be changed in the lobby.' };
    }
    const p = room.state.players.find((pl) => pl.id === playerId);
    if (p) {
      p.name = displayName;
      room.state.stateVersion += 1;
      room.lastActivityAt = Date.now();
      this.scheduleSnapshot(room);
      this.broadcastState(room);
    }
    return { ok: true };
  }

  private projectWithAvatars(room: ActiveRoom, playerId: string) {
    const projected = projectForSeat(room.state, playerId);
    for (const p of projected.players) {
      p.avatarId = room.avatars.get(p.id) ?? 'chameleon';
    }
    projected.turnExpiresAt = room.turnExpiresAt;
    projected.serverNow = Date.now();
    return projected;
  }

  broadcastState(room: ActiveRoom): void {
    if (!this.io) return;
    for (const [playerId, socketId] of room.sockets.entries()) {
      this.io.to(socketId).emit('game:state', this.projectWithAvatars(room, playerId));
    }
  }

  private sweepIdleRooms(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      if (room.sockets.size === 0 && now - room.lastActivityAt > IDLE_LOBBY_TTL_MS) {
        this.clearTimers(room);
        this.rooms.delete(code);
        void this.db.deleteRoomSnapshot(code).catch((err) => {
          console.error(
            JSON.stringify({
              event: 'room_snapshot_delete_failed',
              roomCode: code,
              error: err instanceof Error ? err.message : String(err),
            })
          );
        });
      }
    }
  }

  clearAllTimers(): void {
    for (const room of this.rooms.values()) this.clearTimers(room);
  }

  private clearTimers(room: ActiveRoom): void {
    if (room.hostTimer) {
      clearTimeout(room.hostTimer);
      room.hostTimer = null;
    }
    if (room.trickTimer) {
      clearTimeout(room.trickTimer);
      room.trickTimer = null;
    }
    if (room.promptTimer) {
      clearTimeout(room.promptTimer);
      room.promptTimer = null;
    }
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = null;
    }
    if (room.snapshotTimer) {
      clearTimeout(room.snapshotTimer);
      room.snapshotTimer = null;
    }
  }

  dispose(): void {
    clearInterval(this.gcInterval);
    this.clearAllTimers();
    this.rooms.clear();
  }
}
