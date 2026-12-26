import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as ioClient, type Socket } from 'socket.io-client';
import type { RoomChatMessage, RoomCreateResponse, RoomJoinResponse, SanitizedGameState } from '@lisko/shared';
import { createGameServer } from './index.js';
import { createFailedAttemptLimiter, createRateLimiter } from './app.js';
import { AuthService } from './auth.js';
import { buildMatchRecord, type PersistenceStore, type RoomSnapshotRecord } from './db.js';
import { createLobbyState, getForbiddenBid, getLegalCardIds, startMatch } from '@lisko/game-engine';
import { createSeededRng } from '@lisko/game-engine';
import { generateToken, sha256 } from './crypto.js';

let baseUrl = '';
let srvRef: Awaited<ReturnType<typeof createGameServer>>;
let closeAll: () => Promise<void>;

beforeAll(async () => {
  const srv = await createGameServer({ port: 0, corsOrigin: 'http://localhost:5173', databaseUrl: '' });
  srvRef = srv;
  await new Promise<void>((resolve) => srv.httpServer.listen(0, resolve));
  const { port } = srv.httpServer.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${port}`;
  closeAll = async () => {
    srv.io.close();
    srv.rooms.dispose();
    await new Promise<void>((resolve) => srv.httpServer.close(() => resolve()));
    await srv.db.close();
  };
});

afterAll(async () => {
  await closeAll();
});

function connectSocket(roomCode: string, sessionToken: string): Promise<{ socket: Socket; latest: () => SanitizedGameState }> {
  return new Promise((resolve, reject) => {
    let last: SanitizedGameState | null = null;
    const socket = ioClient(baseUrl, { auth: { roomCode, sessionToken }, transports: ['websocket'] });
    socket.on('game:state', (state: SanitizedGameState) => {
      const first = last === null;
      last = state;
      if (first) resolve({ socket, latest: () => last! });
    });
    socket.on('connect_error', reject);
  });
}

describe('Private Room HTTP + Socket.IO Server', () => {
  it('enforces no public room directory, 6-letter room code join, and zero hand leakage', async () => {
    // 1. No public list endpoint
    const listRes = await fetch(`${baseUrl}/api/v1/rooms`);
    expect([404, 405]).toContain(listRes.status);

    // 2. Create room without name, passcode, or invite token
    const createRes = await fetch(`${baseUrl}/api/v1/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as RoomCreateResponse;
    expect(created.roomCode).toMatch(/^[A-Z]{6}$/);

    // Case-insensitive lookup: lowercase room code works for preview & join
    const lowerPreview = await fetch(`${baseUrl}/api/v1/rooms/${created.roomCode.toLowerCase()}/preview`);
    expect(lowerPreview.status).toBe(200);

    // 3. Reject invalid format (4-char / digits)
    const badFormat = await fetch(`${baseUrl}/api/v1/rooms/AB12/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Guest' }),
    });
    expect(badFormat.status).toBe(400);

    // 4. Join solely by lowercase room code + displayName (no invite token or passcode)
    const joinRes = await fetch(`${baseUrl}/api/v1/rooms/${created.roomCode.toLowerCase()}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Guest' }),
    });
    expect(joinRes.status).toBe(200);
    const joined = (await joinRes.json()) as RoomJoinResponse;

    // 5. Connect sockets & start game
    const p1 = await connectSocket(created.roomCode, created.sessionToken);
    const p2 = await connectSocket(created.roomCode, joined.sessionToken);

    const startAck = await new Promise<{ ok: boolean }>((resolve) => {
      p1.socket.emit('game:start', { roomCode: created.roomCode }, resolve);
    });
    expect(startAck.ok).toBe(true);

    await new Promise((r) => setTimeout(r, 120));
    const s1 = p1.latest();
    const s2 = p2.latest();
    expect(s1.phase).toBe('CALLING');
    expect(s1.myHand.length).toBe(1);
    expect(s2.myHand.length).toBe(1);
    expect(s1.trumpColor).not.toBeNull();

    // Privacy check: P1 payload must NOT contain P2's card ID!
    expect(JSON.stringify(s1)).not.toContain(`"${s2.myHand[0]!.id}"`);
    expect(JSON.stringify(s2)).not.toContain(`"${s1.myHand[0]!.id}"`);

    p1.socket.close();
    p2.socket.close();
  });

  it('supports username-only register, duplicate check, login, /me, and logout', async () => {
    const reg = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'LizardFan', password: 'password123' }),
    });
    expect(reg.status).toBe(201);
    const cookie = reg.headers.get('set-cookie')?.split(';')[0] ?? '';
    expect(cookie).toContain('lisko_auth=');

    const dup = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'lizardfan', password: 'password123' }),
    });
    expect(dup.status).toBe(409);

    const badSpace = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'bad name', password: 'password123' }),
    });
    expect(badSpace.status).toBe(400);

    const me = await fetch(`${baseUrl}/api/v1/auth/me`, { headers: { Cookie: cookie } });
    expect(me.status).toBe(200);
    expect(((await me.json()) as { user: { username: string } }).user.username).toBe('LizardFan');

    const avatarRes = await fetch(`${baseUrl}/api/v1/auth/avatar`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ avatarId: 'trex' }),
    });
    expect(avatarRes.status).toBe(200);
    expect(((await avatarRes.json()) as { user: { avatarId?: string } }).user.avatarId).toBe('trex');

    const badLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'LizardFan', password: 'wrongpass' }),
    });
    expect(badLogin.status).toBe(401);

    const goodLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'LizardFan', password: 'password123' }),
    });
    expect(goodLogin.status).toBe(200);

    const logout = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookie },
    });
    expect(logout.status).toBe(204);
    const meAfter = await fetch(`${baseUrl}/api/v1/auth/me`, { headers: { Cookie: cookie } });
    expect(meAfter.status).toBe(401);
  });

  it('BE-002: allows room:rename in LOBBY and rejects it mid-game without bumping stateVersion', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Alice' }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as RoomCreateResponse;

    const joinRes = await fetch(`${baseUrl}/api/v1/rooms/${created.roomCode}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Bob' }),
    });
    expect(joinRes.status).toBe(200);
    const joined = (await joinRes.json()) as RoomJoinResponse;

    const p1 = await connectSocket(created.roomCode, created.sessionToken);
    const p2 = await connectSocket(created.roomCode, joined.sessionToken);

    const lobbyRename = await new Promise<{ ok: boolean }>((resolve) => {
      p1.socket.emit('room:rename', { roomCode: created.roomCode, displayName: 'Alicia' }, resolve);
    });
    expect(lobbyRename.ok).toBe(true);

    const startAck = await new Promise<{ ok: boolean }>((resolve) => {
      p1.socket.emit('game:start', { roomCode: created.roomCode }, resolve);
    });
    expect(startAck.ok).toBe(true);
    await new Promise((r) => setTimeout(r, 80));

    const versionBefore = p2.latest().stateVersion;
    const midGameRename = await new Promise<{ ok: boolean; code?: string }>((resolve) => {
      p1.socket.emit('room:rename', { roomCode: created.roomCode, displayName: 'HackerName' }, resolve);
    });
    expect(midGameRename.ok).toBe(false);
    expect(midGameRename.code).toBe('INVALID_PHASE');
    await new Promise((r) => setTimeout(r, 50));
    expect(p2.latest().stateVersion).toBe(versionBefore);
    expect(p2.latest().players.find((p) => p.id === created.playerId)?.name).toBe('Alicia');

    p1.socket.close();
    p2.socket.close();
  });

  it('ENG-009: room:set_team allows self-switch, enforces host-only assign, and rejects uneven starts', async () => {
    const mk = async (name: string, roomCode?: string) => {
      const url = roomCode ? `${baseUrl}/api/v1/rooms/${roomCode}/join` : `${baseUrl}/api/v1/rooms`;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: name }),
      });
      return (await r.json()) as RoomCreateResponse;
    };
    const p1Cred = await mk('T1');
    const p2Cred = await mk('T2', p1Cred.roomCode);
    const p3Cred = await mk('T3', p1Cred.roomCode);
    const p4Cred = await mk('T4', p1Cred.roomCode);

    const c1 = await connectSocket(p1Cred.roomCode, p1Cred.sessionToken);
    const c2 = await connectSocket(p1Cred.roomCode, p2Cred.sessionToken);
    const c3 = await connectSocket(p1Cred.roomCode, p3Cred.sessionToken);
    const c4 = await connectSocket(p1Cred.roomCode, p4Cred.sessionToken);

    const nextSettings = structuredClone(c1.latest().settings);
    nextSettings.specialRules = { ...nextSettings.specialRules!, teams: true };
    const setRes = await new Promise<{ ok: boolean }>((resolve) => {
      c1.socket.emit('room:settings', { roomCode: p1Cred.roomCode, settings: nextSettings }, resolve);
    });
    expect(setRes.ok).toBe(true);

    // Non-host assigning someone else -> FORBIDDEN_NOT_HOST
    const forbidden = await new Promise<{ ok: boolean; code?: string }>((resolve) => {
      c2.socket.emit('room:set_team', { roomCode: p1Cred.roomCode, team: 'A', targetPlayerId: p4Cred.playerId }, resolve);
    });
    expect(forbidden.ok).toBe(false);
    expect(forbidden.code).toBe('FORBIDDEN_NOT_HOST');

    // Player switching self to A creates 3v1 -> game:start rejected
    const selfSwitch = await new Promise<{ ok: boolean }>((resolve) => {
      c2.socket.emit('room:set_team', { roomCode: p1Cred.roomCode, team: 'A' }, resolve);
    });
    expect(selfSwitch.ok).toBe(true);
    const unevenStart = await new Promise<{ ok: boolean; code?: string }>((resolve) => {
      c1.socket.emit('game:start', { roomCode: p1Cred.roomCode }, resolve);
    });
    expect(unevenStart.ok).toBe(false);
    expect(unevenStart.code).toBe('INVALID_PLAYER_COUNT');

    // Host balances to 2v2 -> start succeeds
    const balance = await new Promise<{ ok: boolean }>((resolve) => {
      c1.socket.emit('room:set_team', { roomCode: p1Cred.roomCode, team: 'B', targetPlayerId: p3Cred.playerId }, resolve);
    });
    expect(balance.ok).toBe(true);
    const okStart = await new Promise<{ ok: boolean }>((resolve) => {
      c1.socket.emit('game:start', { roomCode: p1Cred.roomCode }, resolve);
    });
    expect(okStart.ok).toBe(true);

    c1.socket.close();
    c2.socket.close();
    c3.socket.close();
    c4.socket.close();
  });

  it('BE-005 / BE-007 / SEC-007: emits single game:state on connect, replays room:chat_history, rate-limits chat, cleans avatars on kick, and blocks unseated chat', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'HostA', avatarId: 'trex' }),
    });
    const created = (await createRes.json()) as RoomCreateResponse;
    const joinRes = await fetch(`${baseUrl}/api/v1/rooms/${created.roomCode}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'GuestB', avatarId: 'unicorn' }),
    });
    const joined = (await joinRes.json()) as RoomJoinResponse;

    let stateCount = 0;
    const s1 = ioClient(baseUrl, { auth: { roomCode: created.roomCode, sessionToken: created.sessionToken }, transports: ['websocket'] });
    await new Promise<void>((resolve) => {
      s1.on('game:state', () => {
        stateCount += 1;
        resolve();
      });
    });
    await new Promise((r) => setTimeout(r, 80));
    expect(stateCount).toBe(1);

    // Send 1 chat msg, reconnect GuestB, verify room:chat_history replay
    const chatAck = await new Promise<{ ok: boolean }>((resolve) => {
      s1.emit('room:chat', { roomCode: created.roomCode, text: 'hello room' }, resolve);
    });
    expect(chatAck.ok).toBe(true);

    let replayed: RoomChatMessage[] = [];
    const s2 = ioClient(baseUrl, { auth: { roomCode: created.roomCode, sessionToken: joined.sessionToken }, transports: ['websocket'] });
    await new Promise<void>((resolve) => {
      s2.on('room:chat_history', (hist: RoomChatMessage[]) => {
        replayed = hist;
        resolve();
      });
    });
    expect(replayed.length).toBe(1);
    expect(replayed[0]!.text).toBe('hello room');
    expect(replayed[0]!.id).toMatch(/^[0-9a-f-]{36}$/);

    // Rate limit s1 chat (already sent 1; send 10 more -> last must be RATE_LIMITED)
    let sawRateLimited = false;
    for (let i = 0; i < 10; i++) {
      const ack = await new Promise<{ ok: boolean; code?: string }>((resolve) => {
        s1.emit('room:chat', { roomCode: created.roomCode, text: `spam ${i}` }, resolve);
      });
      if (!ack.ok && ack.code === 'RATE_LIMITED') sawRateLimited = true;
    }
    expect(sawRateLimited).toBe(true);

    // Kick GuestB -> avatars entry cleaned & unseated chat rejected via appendChatMessage
    const activeRoom = srvRef.rooms.getRoom(created.roomCode)!;
    expect(activeRoom.avatars.has(joined.playerId)).toBe(true);
    const kickAck = await new Promise<{ ok: boolean }>((resolve) => {
      s1.emit('room:kick', { roomCode: created.roomCode, targetPlayerId: joined.playerId }, resolve);
    });
    expect(kickAck.ok).toBe(true);
    expect(activeRoom.avatars.has(joined.playerId)).toBe(false);
    const kickedChat = srvRef.rooms.appendChatMessage(activeRoom, joined.playerId, 'sneak');
    expect(kickedChat.ok).toBe(false);

    s1.close();
    s2.close();
  });

  it('BE-003: turnTimerSeconds sets turnExpiresAt, auto-bids (respecting Hook Rule), and auto-plays a legal card', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Timer1' }),
    });
    const created = (await createRes.json()) as RoomCreateResponse;
    const joinRes = await fetch(`${baseUrl}/api/v1/rooms/${created.roomCode}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Timer2' }),
    });
    const joined = (await joinRes.json()) as RoomJoinResponse;

    const c1 = await connectSocket(created.roomCode, created.sessionToken);
    const c2 = await connectSocket(created.roomCode, joined.sessionToken);
    const nextSettings = structuredClone(c1.latest().settings);
    nextSettings.turnTimerSeconds = 30;
    await new Promise<{ ok: boolean }>((resolve) => {
      c1.socket.emit('room:settings', { roomCode: created.roomCode, settings: nextSettings }, resolve);
    });
    await new Promise<{ ok: boolean }>((resolve) => {
      c1.socket.emit('game:start', { roomCode: created.roomCode }, resolve);
    });

    const room = srvRef.rooms.getRoom(created.roomCode)!;
    expect(room.turnExpiresAt).not.toBeNull();

    // Put room in Round 2 CALLING where forbiddenBid === 0 -> timeout must auto-bid 1!
    room.state.roundNumber = 2;
    room.state.players[0]!.hand = [
      { id: 'red-1', kind: 'number', color: 'red', value: 1 },
      { id: 'red-2', kind: 'number', color: 'red', value: 2 },
    ];
    room.state.players[1]!.hand = [
      { id: 'blue-1', kind: 'number', color: 'blue', value: 1 },
      { id: 'blue-2', kind: 'number', color: 'blue', value: 2 },
    ];
    room.state.players[0]!.bid = 2;
    room.state.players[1]!.bid = null;
    room.state.turnIndex = 1;
    expect(getForbiddenBid(room.state, room.state.players[1]!.id)).toBe(0);
    const bidRes = srvRef.rooms.executeTurnTimeout(room);
    expect(bidRes?.ok).toBe(true);
    expect(room.state.players[1]!.bid).toBe(1);
    expect(room.state.phase).toBe('PLAYING_TRICK');

    // Auto-play picks getLegalCardIds()[0]
    const active = room.state.players[room.state.turnIndex]!;
    const firstLegal = getLegalCardIds(room.state, active.id)[0]!;
    const playRes = srvRef.rooms.executeTurnTimeout(room);
    expect(playRes?.ok).toBe(true);
    expect(room.state.pile[0]?.card.id).toBe(firstLegal);

    c1.socket.close();
    c2.socket.close();
  });

  it('BE-001: persists room snapshots, recovers mid-trick/TRICK_RESOLUTION/AWAITING_PROMPT on boot, and enriches match metadata', async () => {
    const snapshots = new Map<string, RoomSnapshotRecord>();
    const fakeStore: PersistenceStore = {
      async init() {},
      async ping() { return true; },
      async saveCompletedMatch() {},
      async saveRoomSnapshot(s) {
        snapshots.set(s.roomCode, structuredClone(s));
      },
      async deleteRoomSnapshot(code) {
        snapshots.delete(code);
      },
      async loadRoomSnapshots() {
        return [...snapshots.values()].map((v) => structuredClone(v));
      },
      async close() {},
    };

    // Build 3 rooms: mid-trick (RECOV1), TRICK_RESOLUTION (RECOV2), expired AWAITING_PROMPT (RECOV3)
    const tok1 = generateToken(24);
    const mkStarted = (code: string) => {
      const lobby = createLobbyState(code, { id: 'p1', name: 'A' });
      lobby.players.push({
        id: 'p2', name: 'B', seatIndex: 1, isHost: false, connected: true,
        hand: [], bid: null, tricksWon: 0, score: 0, roundScores: [],
      });
      const started = startMatch(lobby, 'p1', createSeededRng(7), 100);
      if (!started.ok) throw new Error(started.message);
      return started.state;
    };

    const s1 = mkStarted('RECOVA');
    s1.settings.turnTimerSeconds = 30;
    await fakeStore.saveRoomSnapshot({
      roomCode: 'RECOVA',
      state: s1,
      sessions: [[sha256(tok1), 'p1']],
      avatars: [['p1', 'trex']],
      chatHistory: [{ id: 'c1', senderName: 'A', text: 'persisted msg', timestamp: 1 }],
      updatedAt: Date.now(),
    });

    const s2 = mkStarted('RECOVB');
    s2.phase = 'TRICK_RESOLUTION';
    s2.pile = [{ playerId: 'p1', card: { id: 'd1', kind: 'dragon' }, destroyed: false, hiddenByAnaconda: false, countsAsSpecialForKomodo: true }];
    s2.lastTrickResult = { winnerId: 'p1', winningCardId: 'd1', tricksAwarded: 1, voided: false };
    await fakeStore.saveRoomSnapshot({
      roomCode: 'RECOVB', state: s2, sessions: [], avatars: [], chatHistory: [], updatedAt: Date.now(),
    });

    const s3 = mkStarted('RECOVC');
    s3.phase = 'AWAITING_PROMPT';
    s3.pendingPrompt = {
      promptId: 'pr1',
      playerId: 'p1',
      type: 'chameleon',
      title: 'Pick trump',
      options: [{ id: 'green', label: 'Green' }],
      expiresAt: Date.now() - 1000, // already expired!
      chainDepth: 0,
    };
    await fakeStore.saveRoomSnapshot({
      roomCode: 'RECOVC', state: s3, sessions: [], avatars: [], chatHistory: [], updatedAt: Date.now(),
    });

    // Boot a brand-new server from fakeStore (simulating crash recovery)
    const booted = await createGameServer({ port: 0, corsOrigin: 'http://localhost:5173', store: fakeStore });
    await new Promise<void>((resolve) => booted.httpServer.listen(0, resolve));
    const port = (booted.httpServer.address() as AddressInfo).port;

    const rA = booted.rooms.getRoom('RECOVA')!;
    expect(rA).toBeDefined();
    expect(rA.state.players.every((p) => !p.connected)).toBe(true);
    expect(rA.turnExpiresAt).not.toBeNull();

    // Seat token reclaim + chat history replay
    let reclaimedChat: RoomChatMessage[] = [];
    const sock = ioClient(`http://127.0.0.1:${port}`, { auth: { roomCode: 'RECOVA', sessionToken: tok1 }, transports: ['websocket'] });
    await new Promise<void>((resolve) => {
      sock.on('room:chat_history', (h: RoomChatMessage[]) => {
        reclaimedChat = h;
        resolve();
      });
    });
    expect(reclaimedChat[0]?.text).toBe('persisted msg');
    sock.close();

    // TRICK_RESOLUTION auto-completed on boot
    expect(booted.rooms.getRoom('RECOVB')!.state.phase).not.toBe('TRICK_RESOLUTION');
    // Expired AWAITING_PROMPT auto-resolved on boot (trump -> green)
    expect(booted.rooms.getRoom('RECOVC')!.state.trumpColor).toBe('green');
    expect(booted.rooms.getRoom('RECOVC')!.state.pendingPrompt).toBeNull();

    // Verify enriched match record metadata
    const matchState = mkStarted('MATCHR');
    matchState.settings.specialRules = { ...matchState.settings.specialRules!, teams: true };
    matchState.players[0]!.team = 'A';
    matchState.players[0]!.score = 40;
    matchState.players[0]!.challengePoints = 20;
    matchState.players[1]!.team = 'B';
    matchState.players[1]!.score = 10;
    matchState.suddenDeath = true;
    const rec = buildMatchRecord(matchState);
    expect(rec.winningTeam).toBe('A');
    expect(rec.teamScores).toEqual({ A: 40, B: 10 });
    expect(rec.suddenDeath).toBe(true);
    expect(rec.standings[0]?.rank).toBe(1);
    expect(rec.standings[0]?.challengePoints).toBe(20);

    // Unexpired AWAITING_PROMPT re-arms its timer cleanly and resolves automatically
    const s4 = mkStarted('RECOVD');
    s4.phase = 'AWAITING_PROMPT';
    s4.pendingPrompt = {
      promptId: 'pr2',
      playerId: 'p1',
      type: 'chameleon',
      title: 'Pick trump',
      options: [{ id: 'yellow', label: 'Yellow' }],
      expiresAt: Date.now() + 120,
      chainDepth: 0,
    };
    await fakeStore.saveRoomSnapshot({
      roomCode: 'RECOVD', state: s4, sessions: [], avatars: [], chatHistory: [], updatedAt: Date.now(),
    });
    const booted2 = await createGameServer({ port: 0, corsOrigin: 'http://localhost:5173', store: fakeStore });
    expect(booted2.rooms.getRoom('RECOVD')!.state.phase).toBe('AWAITING_PROMPT');
    await new Promise((r) => setTimeout(r, 250));
    expect(booted2.rooms.getRoom('RECOVD')!.state.trumpColor).toBe('yellow');
    booted2.io.close();
    booted2.rooms.dispose();
    booted2.auth.dispose();
    await booted2.db.close();

    booted.io.close();
    booted.rooms.dispose();
    booted.auth.dispose();
    await new Promise<void>((resolve) => booted.httpServer.close(() => resolve()));
    await booted.db.close();
  });

  it('Phase 5 security & reliability: /ready, CSRF Origin check, session expiry, retry backoff, host failover, limiter eviction, per-IP room cap, and shared /preview lockout', async () => {
    // 1. /api/v1/ready -> 200 in-memory; 503 when db.ping() returns false
    const readyOk = await fetch(`${baseUrl}/api/v1/ready`);
    expect(readyOk.status).toBe(200);
    const downStore: PersistenceStore = {
      async init() {},
      async ping() { return false; },
      async saveCompletedMatch() {},
      async saveRoomSnapshot() {},
      async deleteRoomSnapshot() {},
      async loadRoomSnapshots() { return []; },
      async close() {},
    };
    const downSrv = await createGameServer({ port: 0, corsOrigin: 'http://localhost:5173', store: downStore });
    await new Promise<void>((resolve) => downSrv.httpServer.listen(0, resolve));
    const downPort = (downSrv.httpServer.address() as AddressInfo).port;
    const readyDown = await fetch(`http://127.0.0.1:${downPort}/api/v1/ready`);
    expect(readyDown.status).toBe(503);
    downSrv.io.close();
    downSrv.rooms.dispose();
    downSrv.auth.dispose();
    await new Promise<void>((resolve) => downSrv.httpServer.close(() => resolve()));

    // 2. CSRF Origin check rejects cross-origin logout & avatar PATCH
    const badLogout = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Origin: 'https://evil.example' },
    });
    expect(badLogout.status).toBe(403);
    const badAvatar = await fetch(`${baseUrl}/api/v1/auth/avatar`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ avatarId: 'trex' }),
    });
    expect(badAvatar.status).toBe(403);

    // 3. auth_sessions TTL expiry + sweepExpiredSessions
    const shortAuth = new AuthService(undefined, 30);
    const reg = await shortAuth.register('ExpireUser', 'password123');
    expect(reg.ok).toBe(true);
    if (reg.ok) {
      expect(await shortAuth.getUserFromToken(reg.token)).not.toBeNull();
      await new Promise((r) => setTimeout(r, 50));
      await shortAuth.sweepExpiredSessions();
      expect(await shortAuth.getUserFromToken(reg.token)).toBeNull();
    }
    shortAuth.dispose();

    // 4. Rate-limiter eviction clears expired buckets
    const rl = createRateLimiter(5, 20);
    const fl = createFailedAttemptLimiter(5, 20);
    fl.recordFailure('1.2.3.4');
    expect(fl.size()).toBe(1);
    fl.sweep(Date.now() + 100);
    expect(fl.size()).toBe(0);
    rl.sweep(Date.now() + 100);
    rl.dispose();
    fl.dispose();

    // 5. saveCompletedMatchWithRetry retries 3 times on transient errors
    let attempts = 0;
    const flakyStore: PersistenceStore = {
      async init() {},
      async ping() { return true; },
      async saveCompletedMatch() {
        attempts += 1;
        if (attempts < 3) throw new Error('transient db blip');
      },
      async saveRoomSnapshot() {},
      async deleteRoomSnapshot() {},
      async loadRoomSnapshots() { return []; },
      async close() {},
    };
    const failoverSrv = await createGameServer({
      port: 0,
      corsOrigin: 'http://localhost:5173',
      store: flakyStore,
      hostFailoverMs: 60,
      retryBackoffsMs: [0, 5, 5],
    });
    await new Promise<void>((resolve) => failoverSrv.httpServer.listen(0, resolve));
    const fPort = (failoverSrv.httpServer.address() as AddressInfo).port;
    const fUrl = `http://127.0.0.1:${fPort}`;

    // Verify retry backoff succeeds on 3rd attempt
    const retryRoom = failoverSrv.rooms.createRoom('Host', 'chameleon', '10.0.0.1');
    if (!retryRoom.ok) throw new Error('create failed');
    await failoverSrv.rooms.saveCompletedMatchWithRetry(failoverSrv.rooms.getRoom(retryRoom.roomCode)!.state);
    expect(attempts).toBe(3);

    // 6. Per-IP active-room cap (5 rooms/IP) on fresh server
    for (let i = 0; i < 4; i++) {
      const r = await fetch(`${fUrl}/api/v1/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: `H${i}` }),
      });
      // First room above was creatorIp '10.0.0.1'; loopback creates 5 allowed
      expect(r.status).toBe(201);
    }
    const room5 = await fetch(`${fUrl}/api/v1/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'H5' }),
    });
    expect(room5.status).toBe(201);
    const room6 = await fetch(`${fUrl}/api/v1/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'H6' }),
    });
    expect(room6.status).toBe(429);

    // 7. Host failover transfers isHost after host disconnect (60ms in test)
    const r5 = (await room5.json()) as RoomCreateResponse;
    const j5 = (await (await fetch(`${fUrl}/api/v1/rooms/${r5.roomCode}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Backup' }),
    })).json()) as RoomJoinResponse;
    const cHost = ioClient(fUrl, { auth: { roomCode: r5.roomCode, sessionToken: r5.sessionToken }, transports: ['websocket'] });
    const cBackup = ioClient(fUrl, { auth: { roomCode: r5.roomCode, sessionToken: j5.sessionToken }, transports: ['websocket'] });
    await Promise.all([
      new Promise<void>((r) => cBackup.once('game:state', () => r())),
      new Promise<void>((r) => cHost.once('game:state', () => r())),
    ]);
    cHost.close();
    await new Promise((r) => setTimeout(r, 140));
    expect(failoverSrv.rooms.getRoom(r5.roomCode)!.state.players.find((p) => p.id === j5.playerId)?.isHost).toBe(true);
    cBackup.close();

    // 8. Shared /preview + /join failure lockout (10/min/IP)
    const previewLockSrv = await createGameServer({ port: 0, corsOrigin: 'http://localhost:5173', databaseUrl: '' });
    await new Promise<void>((resolve) => previewLockSrv.httpServer.listen(0, resolve));
    const pUrl = `http://127.0.0.1:${(previewLockSrv.httpServer.address() as AddressInfo).port}`;
    for (let i = 0; i < 6; i++) {
      expect((await fetch(`${pUrl}/api/v1/rooms/XXXXXX/preview`)).status).toBe(404);
    }
    for (let i = 0; i < 4; i++) {
      expect((await fetch(`${pUrl}/api/v1/rooms/YYYYYY/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: 'Probe' }),
      })).status).toBe(404);
    }
    // 11th request via /preview AND /join must both return 429!
    expect((await fetch(`${pUrl}/api/v1/rooms/ZZZZZZ/preview`)).status).toBe(429);
    expect((await fetch(`${pUrl}/api/v1/rooms/ZZZZZZ/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Probe' }),
    })).status).toBe(429);

    failoverSrv.io.close();
    failoverSrv.rooms.dispose();
    failoverSrv.auth.dispose();
    await new Promise<void>((resolve) => failoverSrv.httpServer.close(() => resolve()));
    previewLockSrv.io.close();
    previewLockSrv.rooms.dispose();
    previewLockSrv.auth.dispose();
    await new Promise<void>((resolve) => previewLockSrv.httpServer.close(() => resolve()));
  });

  it('limits failed join attempts to 10 per minute per IP', async () => {
    // 3 failed attempts already ran in the first test from 127.0.0.1; fill up to 10, then verify 11th is 429.
    let saw429 = false;
    for (let i = 0; i < 12; i++) {
      const r = await fetch(`${baseUrl}/api/v1/rooms/ZZZZZZ/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: 'Tester' }),
      });
      if (r.status === 429) {
        saw429 = true;
        break;
      }
      expect([400, 401, 404]).toContain(r.status);
    }
    expect(saw429).toBe(true);
  });
});
