import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { io as ioClient, type Socket } from 'socket.io-client';
import type { RoomCreateResponse, RoomJoinResponse } from '@lisko/shared';
import { createDefaultRoomSettings, createLobbyState } from '@lisko/game-engine';
import { createPersistenceStore } from './db.js';
import { createGameServer } from './index.js';

const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => {
  for (const fn of cleanups.splice(0).reverse()) await fn();
  vi.unstubAllEnvs();
});

async function start(opts: Parameters<typeof createGameServer>[0] = {}) {
  const srv = await createGameServer({ corsOrigin: 'http://localhost:5173', databaseUrl: '', ...opts });
  await new Promise<void>((resolve) => srv.httpServer.listen(0, resolve));
  cleanups.push(async () => {
    srv.rooms.dispose();
    srv.auth.dispose();
    await new Promise<void>((resolve) => srv.io.close(() => resolve()));
  });
  return { srv, url: `http://127.0.0.1:${(srv.httpServer.address() as AddressInfo).port}` };
}

const post = (url: string, body: string, headers: Record<string, string> = {}) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body });

describe('Audit regressions', () => {
  it('SEC-008: behind Render, limits follow the real player and still cap forged addresses', async () => {
    vi.stubEnv('RENDER', 'true');
    const { url } = await start();
    const preview = (client: string, edge: string, hop: number) =>
      fetch(`${url}/api/v1/rooms/XXXXXX/preview`, {
        headers: { 'X-Forwarded-For': `${client}, 10.0.0.${hop}`, 'CF-Connecting-IP': edge },
      }).then((r) => r.status);

    // Same player through rotating internal proxies is still locked out after 10 failures.
    for (let i = 0; i < 10; i++) expect(await preview('203.0.113.1', '198.51.100.1', i)).toBe(404);
    expect(await preview('203.0.113.1', '198.51.100.1', 99)).toBe(429);
    // Another player sharing the same edge is unaffected.
    expect(await preview('203.0.113.2', '198.51.100.1', 1)).toBe(404);
    // One caller forging a new address every time hits the edge cap (100/min).
    const forged: number[] = [];
    for (let i = 0; i < 101; i++) forged.push(await preview(`192.0.2.${i}`, '198.51.100.9', 1));
    expect(forged.slice(0, 100).every((s) => s === 404)).toBe(true);
    expect(forged[100]).toBe(429);
  });

  it('BE-008: bad JSON and malformed cookies get JSON answers, never an HTML 500', async () => {
    const { url } = await start();
    const badJson = await post(`${url}/api/v1/rooms`, '{bad', { Origin: 'http://localhost:5173' });
    expect(badJson.status).toBe(400);
    expect(badJson.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
    expect(await badJson.json()).toMatchObject({ code: 'INVALID_PAYLOAD' });

    const badCookie = await fetch(`${url}/api/v1/auth/me`, { headers: { Cookie: 'lisko_auth=%E0%A4%A' } });
    expect(badCookie.status).toBe(401);
    expect(badCookie.headers.get('cache-control')).toBe('no-store');
  });

  it('BE-009: /ready says when nothing is persisted', async () => {
    const { url } = await start();
    expect(await (await fetch(`${url}/api/v1/ready`)).json()).toEqual({ ok: true, db: 'memory' });
  });

  it('BE-010: host moves to a returning player when the original host never comes back', async () => {
    const { srv, url } = await start({ hostFailoverMs: 60 });
    const host = (await (await post(`${url}/api/v1/rooms`, '{"displayName":"Host"}')).json()) as RoomCreateResponse;
    const guest = (await (await post(`${url}/api/v1/rooms/${host.roomCode}/join`, '{"displayName":"Guest"}')).json()) as RoomJoinResponse;
    const connect = (sessionToken: string) =>
      new Promise<Socket>((resolve) => {
        const s = ioClient(url, { auth: { roomCode: host.roomCode, sessionToken }, transports: ['websocket'] });
        cleanups.push(() => void s.close());
        s.once('game:state', () => resolve(s));
      });

    (await connect(host.sessionToken)).close();
    await new Promise((r) => setTimeout(r, 150)); // failover fires while nobody is connected
    await connect(guest.sessionToken);
    await vi.waitFor(() => {
      const seat = srv.rooms.getRoom(host.roomCode)!.state.players.find((p) => p.id === guest.playerId);
      expect(seat?.isHost).toBe(true);
    });
  });

  it('BE-012: leaving the lobby frees the seat and hands over host; mid-match seats stay reserved', async () => {
    const { srv } = await start();
    const created = srv.rooms.createRoom('Host', 'chameleon', '10.0.0.1');
    if (!created.ok) throw new Error('create failed');
    const room = srv.rooms.getRoom(created.roomCode)!;
    const join = (displayName: string) => {
      const res = srv.rooms.joinRoom(created.roomCode, { displayName });
      if (!res.ok) throw new Error(res.message);
      return res;
    };
    const second = join('Second');
    srv.rooms.leaveRoom(room, created.playerId);
    expect(room.state.players.map((p) => [p.id, p.seatIndex, p.isHost])).toEqual([[second.playerId, 0, true]]);
    expect(srv.rooms.authenticateSocket(created.roomCode, created.sessionToken)).toBeNull();

    // The last player keeps the room alive and can come back.
    srv.rooms.leaveRoom(room, second.playerId);
    expect(room.state.players).toHaveLength(1);

    const third = join('Third');
    expect(srv.rooms.startMatch(room, second.playerId).ok).toBe(true);
    srv.rooms.leaveRoom(room, third.playerId);
    expect(room.state.players).toHaveLength(2);
    expect(srv.rooms.authenticateSocket(created.roomCode, third.sessionToken)).not.toBeNull();
  });

  it('BE-013: one corrupt snapshot does not stop the server or the other rooms', async () => {
    const good = createLobbyState('GOODAB', { id: 'p1', name: 'P1' }, createDefaultRoomSettings());
    const snap = { sessions: [], avatars: [], chatHistory: [], updatedAt: Date.now() };
    const store = createPersistenceStore(undefined);
    store.loadRoomSnapshots = async () => [
      { ...snap, roomCode: 'BADBAD', state: null as never },
      { ...snap, roomCode: 'GOODAB', state: good },
    ];
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { srv } = await start({ store });
    expect(srv.rooms.getRoom('GOODAB')).toBeDefined();
    expect(srv.rooms.getRoom('BADBAD')).toBeUndefined();
    log.mockRestore();
  });

  it('BE-014: unknown API paths and missing assets are 404, while room links still load the page', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'lisko-static-'));
    cleanups.push(() => rm(dir, { recursive: true, force: true }));
    await writeFile(path.join(dir, 'index.html'), '<title>Lisko</title>');
    const { url } = await start({ staticDir: dir });
    expect((await fetch(`${url}/assets/missing.js`)).status).toBe(404);
    expect((await fetch(`${url}/api/v1/nope`)).status).toBe(404);
    expect((await fetch(`${url}/room/ABCDEF`)).status).toBe(200);
  });

  it('BE-011: a dropped idle database connection does not crash the server', async () => {
    const pg = (await import('pg')).default;
    const on = vi.spyOn(pg.Pool.prototype, 'on');
    const store = createPersistenceStore('postgres://user:pw@127.0.0.1:1/none');
    cleanups.push(() => store.close());
    expect(on.mock.calls.some(([event]) => event === 'error')).toBe(true);
    on.mockRestore();
  });
});
