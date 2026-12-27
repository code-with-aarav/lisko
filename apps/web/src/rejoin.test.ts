import { beforeEach, describe, expect, it } from 'vitest';
import { isRejoinSeatGone, readRejoinSeat, saveRejoinSeat } from './rejoin';

const seat = { roomCode: 'ABCDEF', sessionToken: 'token-token-token', displayName: 'Bob' };

describe('rejoin seat (AC-019)', () => {
  beforeEach(() => localStorage.clear());

  it('remembers and forgets the seat', () => {
    expect(readRejoinSeat()).toBeNull();
    saveRejoinSeat(seat);
    expect(readRejoinSeat()).toEqual(seat);
    saveRejoinSeat(null);
    expect(readRejoinSeat()).toBeNull();
  });

  it('ignores corrupt or incomplete storage', () => {
    localStorage.setItem('lisko_rejoin_v1', '{oops');
    expect(readRejoinSeat()).toBeNull();
    localStorage.setItem('lisko_rejoin_v1', '{"roomCode":"ABCDEF"}');
    expect(readRejoinSeat()).toBeNull();
  });

  it('drops the seat only when the room is gone or finished', async () => {
    const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
    expect(await isRejoinSeatGone(reply({ code: 'ROOM_NOT_FOUND' }, 404))).toBe(true);
    expect(await isRejoinSeatGone(reply({ phase: 'GAME_OVER' }))).toBe(true);
    expect(await isRejoinSeatGone(reply({ phase: 'PLAYING_TRICK' }))).toBe(false);
    expect(await isRejoinSeatGone(reply({ code: 'RATE_LIMITED' }, 429))).toBe(false);
    expect(await isRejoinSeatGone(new Response('Bad gateway', { status: 502 }))).toBe(false);
  });
});
