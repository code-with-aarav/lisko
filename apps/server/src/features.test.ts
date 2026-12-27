import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { io as ioClient, type Socket } from 'socket.io-client';
import type { AuthUser, LeaderboardResponse, RoomChatMessage, RoomJoinResponse, SanitizedGameState } from '@lisko/shared';
import { createDefaultRoomSettings, createLobbyState } from '@lisko/game-engine';
import { createGameServer } from './index.js';
import { readIntegrations } from './integrations.js';
import { buildLeaderboard, buildResultRows } from './leaderboard.js';

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const fn of cleanups.splice(0).reverse()) await fn();
});

async function start(opts: Parameters<typeof createGameServer>[0] = {}) {
  const srv = await createGameServer({ corsOrigin: 'http://localhost:5173', databaseUrl: '', botThinkMs: 5, botGraceMs: 40, ...opts });
  await new Promise<void>((resolve) => srv.httpServer.listen(0, resolve));
  cleanups.push(async () => {
    srv.rooms.dispose();
    srv.auth.dispose();
    await new Promise<void>((resolve) => srv.io.close(() => resolve()));
  });
  return { srv, url: `http://127.0.0.1:${(srv.httpServer.address() as AddressInfo).port}` };
}

const send = (url: string, body: unknown, cookie = '', method = 'POST') =>
  fetch(url, { method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) });

const cookieOf = (res: Response) => res.headers.get('set-cookie')!.split(';')[0]!;

async function register(url: string, username: string) {
  const res = await send(`${url}/api/v1/auth/register`, { username, password: 'password123' });
  return { cookie: cookieOf(res), user: ((await res.json()) as { user: AuthUser }).user };
}

async function seat(url: string, code: string | null, displayName: string, cookie = ''): Promise<RoomJoinResponse> {
  const res = await send(code ? `${url}/api/v1/rooms/${code}/join` : `${url}/api/v1/rooms`, { displayName }, cookie);
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return (await res.json()) as RoomJoinResponse;
}

async function connect(url: string, s: RoomJoinResponse) {
  let latest!: SanitizedGameState;
  const socket: Socket = ioClient(url, { auth: { roomCode: s.roomCode, sessionToken: s.sessionToken }, transports: ['websocket'], reconnection: false });
  cleanups.push(() => void socket.close());
  await new Promise<void>((resolve, reject) => {
    socket.on('game:state', (st: SanitizedGameState) => {
      latest = st;
      resolve();
    });
    socket.on('connect_error', reject);
  });
  const emit = <T = { ok: boolean; code?: string }>(event: string, payload: object = {}) =>
    new Promise<T>((resolve) => socket.emit(event, { roomCode: s.roomCode, ...payload }, resolve));
  return { socket, emit, state: () => latest };
}

describe('Bot takeover (FR-046)', () => {
  it('plays for a player who left, stops when they return, and never runs for an empty table', async () => {
    const { srv, url } = await start();
    const a = await seat(url, null, 'Ann');
    const b = await seat(url, a.roomCode, 'Bob');
    const ann = await connect(url, a);
    const bob = await connect(url, b);
    expect((await ann.emit('game:start')).ok).toBe(true);
    await bob.emit('room:leave');
    bob.socket.close();
    const room = srv.rooms.getRoom(a.roomCode)!;

    await ann.emit('game:bid', { bid: 0, expectedVersion: room.state.stateVersion });
    await vi.waitFor(() => expect(ann.state().phase).toBe('PLAYING_TRICK'));
    expect(ann.state().players[1]).toMatchObject({ connected: false, botControlled: true });
    expect(ann.state().players[1]!.bid).not.toBeNull();

    // Ann plays; Bob's bot answers and the round ends.
    await ann.emit('game:play', { cardId: ann.state().myHand[0]!.id, expectedVersion: ann.state().stateVersion });
    await vi.waitFor(() => expect(ann.state().phase).toBe('ROUND_SCORING'), { timeout: 4000 });

    // Round 2 starts with Bob; once he is back, nothing is played for him.
    await connect(url, b);
    await ann.emit('game:next_round');
    await new Promise((r) => setTimeout(r, 120));
    expect(room.state.players[1]!.bid).toBeNull();
    expect(ann.state().players[1]!.botControlled).toBeUndefined();

    ann.socket.close();
    for (const s of [...srv.io.sockets.sockets.values()]) s.disconnect(true);
    await vi.waitFor(() => expect(room.sockets.size).toBe(0));
    const version = room.state.stateVersion;
    await new Promise((r) => setTimeout(r, 150));
    expect(room.state.stateVersion).toBe(version);
  });

  it('waits when the host turned bots off', async () => {
    const { srv, url } = await start();
    const a = await seat(url, null, 'Ann');
    const b = await seat(url, a.roomCode, 'Bob');
    const room = srv.rooms.getRoom(a.roomCode)!;
    room.state.settings.tableOptions = { history: 'finished', spectators: true, stopwatch: true, botTakeover: false };
    const bob = await connect(url, b);
    srv.rooms.startMatch(room, a.playerId);
    await new Promise((r) => setTimeout(r, 150));
    expect(room.state.players[0]!.bid).toBeNull();
    expect(bob.state().players[0]!.botControlled).toBeUndefined();
  });
});

describe('Spectators (FR-044)', () => {
  it('see the table but no hand, cannot act, can chat, and can be removed', async () => {
    const { srv, url } = await start();
    const a = await seat(url, null, 'Ann');
    const ann = await connect(url, a);
    const bob = await connect(url, await seat(url, a.roomCode, 'Bob'));
    await ann.emit('game:start');

    const res = await send(`${url}/api/v1/rooms/${a.roomCode}/spectate`, { displayName: 'Cat' });
    expect(res.status).toBe(200);
    const watcher = (await res.json()) as RoomJoinResponse;
    const cat = await connect(url, watcher);
    const view = cat.state();
    expect(view).toMatchObject({ isSpectator: true, myHand: [], legalCardIds: [], phase: 'CALLING' });
    for (const card of [...ann.state().myHand, ...bob.state().myHand]) expect(JSON.stringify(view)).not.toContain(`"${card.id}"`);

    expect(await cat.emit('game:bid', { bid: 0, expectedVersion: view.stateVersion })).toMatchObject({ ok: false, code: 'NOT_YOUR_TURN' });
    expect((await cat.emit('game:start')).ok).toBe(false);
    expect(await cat.emit('room:kick', { targetPlayerId: a.playerId })).toMatchObject({ code: 'FORBIDDEN_NOT_HOST' });

    const heard = new Promise<RoomChatMessage>((resolve) => ann.socket.once('room:chat', resolve));
    await cat.emit('room:chat', { text: 'hi' });
    expect(await heard).toMatchObject({ senderName: 'Cat', spectator: true });

    // The seat is not a player seat and is not written to snapshots.
    expect(srv.rooms.getRoom(a.roomCode)!.state.players).toHaveLength(2);
    expect(ann.state().spectators).toEqual([{ id: watcher.playerId, name: 'Cat' }]);
    const kicked = new Promise<void>((resolve) => cat.socket.once('room:kicked', () => resolve()));
    expect((await ann.emit('room:kick', { targetPlayerId: watcher.playerId })).ok).toBe(true);
    await kicked;
    expect(ann.state().spectators).toEqual([]);
    expect(srv.rooms.authenticateSocket(a.roomCode, watcher.sessionToken)).toBeNull();
  });

  it('are refused, and sent away, when the host turns them off', async () => {
    const { srv, url } = await start();
    const a = await seat(url, null, 'Ann');
    const ann = await connect(url, a);
    const cat = await connect(url, (await (await send(`${url}/api/v1/rooms/${a.roomCode}/spectate`, { displayName: 'Cat' })).json()) as RoomJoinResponse);
    const kicked = new Promise<void>((resolve) => cat.socket.once('room:kicked', () => resolve()));
    const settings = { ...srv.rooms.getRoom(a.roomCode)!.state.settings, tableOptions: { history: 'off', spectators: false, botTakeover: true, stopwatch: true } };
    expect((await ann.emit('room:settings', { settings })).ok).toBe(true);
    await kicked;
    expect((await send(`${url}/api/v1/rooms/${a.roomCode}/spectate`, { displayName: 'Dan' })).status).toBe(409);
  });
});

describe('Kick mid-match and history (FR-043, FR-045)', () => {
  it('restarts the round for the others and answers history on demand', async () => {
    const { url } = await start();
    const a = await seat(url, null, 'Ann');
    const ann = await connect(url, a);
    const bob = await connect(url, await seat(url, a.roomCode, 'Bob'));
    const c = await seat(url, a.roomCode, 'Cat');
    const cat = await connect(url, c);
    await ann.emit('game:start');
    await ann.emit('game:bid', { bid: 0, expectedVersion: ann.state().stateVersion });

    expect(await bob.emit('room:kick', { targetPlayerId: c.playerId })).toMatchObject({ code: 'FORBIDDEN_NOT_HOST' });
    const kicked = new Promise<void>((resolve) => cat.socket.once('room:kicked', () => resolve()));
    expect((await ann.emit('room:kick', { targetPlayerId: c.playerId })).ok).toBe(true);
    await kicked;
    await vi.waitFor(() => expect(bob.state().players).toHaveLength(2));
    expect(bob.state()).toMatchObject({ phase: 'CALLING', roundNumber: 1 });
    expect(bob.state().players.map((p) => p.bid)).toEqual([null, null]);
    expect(await ann.emit('game:history')).toEqual({ ok: true, rounds: [] });
  });
});

describe('Leaderboard (FR-048)', () => {
  const finished = (rows: Array<[string, number]>) => {
    const s = createLobbyState('ABCDEF', { id: 'x', name: 'x' }, createDefaultRoomSettings());
    s.phase = 'GAME_OVER';
    s.players = rows.map(([id, score], i) => ({ ...s.players[0]!, id, name: id, seatIndex: i, score, roundScores: [{ roundNumber: 1, bid: 0, tricksWon: score > 0 ? 0 : 1, delta: score, cumulative: score }] }));
    return s;
  };

  it('counts only matches between two different accounts', () => {
    const s = finished([['a', 50], ['b', -10], ['c', 20]]);
    expect(buildResultRows(s, new Map([['a', 'u1']]))).toEqual([]);
    expect(buildResultRows(s, new Map([['a', 'u1'], ['c', 'u1']]))).toEqual([]);
    expect(buildResultRows(s, new Map([['a', 'u1'], ['b', 'u2']]))).toEqual([
      { userId: 'u1', rank: 1, won: true, score: 50, exact: 1, rounds: 1 },
      { userId: 'u2', rank: 3, won: false, score: -10, exact: 0, rounds: 1 },
    ]);
  });

  it('ranks players, clans and rivalries', () => {
    const row = (matchId: string, userId: string, rank: number, score: number) => ({ matchId, userId, rank, won: rank === 1, score, exact: 5, rounds: 10 });
    const board = buildLeaderboard(
      [row('m1', 'u1', 1, 90), row('m1', 'u2', 2, 40), row('m2', 'u1', 2, 10), row('m2', 'u2', 1, 60), row('m2', 'u3', 3, 0), row('m3', 'gone', 1, 1)],
      [{ id: 'u1', username: 'Ann', clan: 'Geckos' }, { id: 'u2', username: 'Bob', clan: 'geckos' }, { id: 'u3', username: 'Cat' }],
      'u1'
    );
    expect(board.players.map((p) => [p.username, p.games, p.wins, p.totalScore, p.bestScore, p.exactPct])).toEqual([
      ['Ann', 2, 1, 100, 90, 50], ['Bob', 2, 1, 100, 60, 50], ['Cat', 1, 0, 0, 0, 50],
    ]);
    expect(board.clans).toEqual([{ clan: 'Geckos', members: 2, games: 4, wins: 2, totalScore: 200 }]);
    expect(board.rivals.map((r) => [r.username, r.games, r.ahead, r.behind])).toEqual([['Bob', 2, 1, 1], ['Cat', 1, 1, 0]]);
  });

  it('records a finished match for signed-in seats, is hidden from guests, and shows clans', async () => {
    const { srv, url } = await start();
    const ann = await register(url, 'Ann');
    const bob = await register(url, 'Bob');
    const a = await seat(url, null, 'Ann', ann.cookie);
    const b = await seat(url, a.roomCode, 'Bobby', bob.cookie);
    const room = srv.rooms.getRoom(a.roomCode)!;
    expect([...room.users.values()]).toEqual([ann.user.id, bob.user.id]);
    await srv.rooms.saveCompletedMatchWithRetry(finished([[a.playerId, 70], [b.playerId, 30]]), room.users);

    expect((await send(`${url}/api/v1/auth/clan`, { clan: 'Night Owls' }, ann.cookie, 'PATCH')).status).toBe(200);
    expect((await send(`${url}/api/v1/auth/clan`, { clan: '<b>' }, ann.cookie, 'PATCH')).status).toBe(400);
    expect((await fetch(`${url}/api/v1/leaderboard`)).status).toBe(401);
    const board = (await (await fetch(`${url}/api/v1/leaderboard`, { headers: { Cookie: bob.cookie } })).json()) as LeaderboardResponse;
    expect(board.players.map((p) => [p.username, p.wins])).toEqual([['Ann', 1], ['Bob', 0]]);
    expect(board.clans[0]).toMatchObject({ clan: 'Night Owls', wins: 1 });
    expect(board.rivals).toMatchObject([{ username: 'Ann', behind: 1 }]);
  });
});

describe('Sign-in options and GIFs (FR-049, FR-052)', () => {
  const env = { GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 'sec', PUBLIC_URL: 'https://lisko.example/', GIPHY_API_KEY: 'key' };

  it('are off until configured', async () => {
    const { url } = await start({ integrations: readIntegrations({}) });
    expect(await (await fetch(`${url}/api/v1/config`)).json()).toEqual({ googleSignIn: false, gifs: false });
    expect((await fetch(`${url}/api/v1/auth/google`)).status).toBe(404);
    expect((await fetch(`${url}/api/v1/gifs?q=cat`)).status).toBe(404);
  });

  it('Google sign-in checks state and audience, creates one account per person, and stores no password', async () => {
    let aud = 'cid';
    const outgoing = vi.fn(async (_url: string, _init?: RequestInit) => {
      const claims = { iss: 'https://accounts.google.com', aud, exp: Date.now() / 1000 + 60, sub: '1234', given_name: 'Zoë K' };
      return Response.json({ id_token: `h.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.s` });
    });
    const { url } = await start({ integrations: { ...readIntegrations(env), fetch: outgoing } });
    const begin = async () => {
      const res = await fetch(`${url}/api/v1/auth/google`, { redirect: 'manual' });
      const target = new URL(res.headers.get('location')!);
      expect(target.searchParams.get('redirect_uri')).toBe('https://lisko.example/api/v1/auth/google/callback');
      return { cookie: cookieOf(res), state: target.searchParams.get('state')! };
    };
    const finish = (state: string, cookie: string) =>
      fetch(`${url}/api/v1/auth/google/callback?code=c&state=${state}`, { redirect: 'manual', headers: { Cookie: cookie } });

    const first = await begin();
    expect((await finish('forged', first.cookie)).headers.get('location')).toBe('/?signin=failed');
    expect(outgoing).not.toHaveBeenCalled();

    const ids: string[] = [];
    for (let i = 0; i < 2; i++) {
      const { cookie, state } = await begin();
      const done = await finish(state, cookie);
      expect(done.headers.get('location')).toBe('/?signin=ok');
      const auth = done.headers.getSetCookie().find((c) => c.startsWith('lisko_auth='))!.split(';')[0]!;
      const { user } = (await (await fetch(`${url}/api/v1/auth/me`, { headers: { Cookie: auth } })).json()) as { user: AuthUser };
      expect(user.username).toBe('ZoeK');
      ids.push(user.id);
    }
    expect(ids[0]).toBe(ids[1]);
    expect((await send(`${url}/api/v1/auth/login`, { username: 'ZoeK', password: 'google' })).status).toBe(401);

    aud = 'someone-else';
    const other = await begin();
    expect((await finish(other.state, other.cookie)).headers.get('location')).toBe('/?signin=failed');
  });

  it('"Stay signed in" off gives a cookie that ends with the browser session', async () => {
    const { url } = await start();
    await register(url, 'Ann');
    const login = async (remember?: boolean) =>
      (await send(`${url}/api/v1/auth/login`, { username: 'Ann', password: 'password123', remember })).headers.get('set-cookie')!;
    expect(await login(false)).not.toContain('Max-Age');
    expect(await login()).toContain('Max-Age=2592000');
  });

  it('GIF search keeps the key on the server and chat accepts only a GIF id', async () => {
    const outgoing = vi.fn(async (_url: string) => Response.json({ data: [{ id: 'abc123', title: 'Cat' }, { id: '../evil' }] }));
    const { url } = await start({ integrations: { ...readIntegrations(env), fetch: outgoing } });
    expect(await (await fetch(`${url}/api/v1/gifs?q=cat`)).json()).toEqual({ gifs: [{ id: 'abc123', title: 'Cat' }] });
    expect(outgoing.mock.calls[0]![0]).toContain('api_key=key');

    const ann = await connect(url, await seat(url, null, 'Ann'));
    const heard = new Promise<RoomChatMessage>((resolve) => ann.socket.once('room:chat', resolve));
    expect((await ann.emit('room:chat', { text: '', gifId: 'abc123' })).ok).toBe(true);
    expect(await heard).toMatchObject({ gifId: 'abc123', text: '' });
    expect((await ann.emit('room:chat', { text: '', gifId: 'https://x.test/a.gif' })).ok).toBe(false);
    expect((await ann.emit('room:chat', { text: '  ' })).ok).toBe(false);
  });
});
