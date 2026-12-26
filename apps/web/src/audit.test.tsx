import { cleanup, render, screen } from '@testing-library/react';
import type { SanitizedGameState, SanitizedPlayer } from '@lisko/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { RoundScoringModal } from './components/RoundScoringModal';
import { readRejoinSeat } from './rejoin';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
});

describe('Audit regressions', () => {
  it('opening a link to another room follows the link and keeps the old seat for rejoining', async () => {
    const old = { roomCode: 'OLDABC', sessionToken: 'token-old-seat-1234', displayName: 'Ann' };
    localStorage.setItem('lisko_session_v1', JSON.stringify(old));
    window.history.replaceState({}, '', '/room/NEWABC');
    const preview = { roomCode: 'NEWABC', playerCount: 1, maxPlayers: 6, locked: false, phase: 'LOBBY' };
    vi.stubGlobal('fetch', vi.fn(async (url: string) =>
      url.includes('NEWABC') ? Response.json(preview) : new Response('{}', { status: 503 })
    ));
    render(<App />);
    expect(await screen.findByPlaceholderText('New player')).toBeTruthy();
    expect(readRejoinSeat()).toEqual(old);
  });

  it('a temporary server error keeps the saved seat; a missing room forgets it', async () => {
    const seats = { ABCDEF: { roomCode: 'ABCDEF', sessionToken: 'token-seat-12345678', displayName: 'Ann' } };
    for (const [status, code, kept] of [[429, 'RATE_LIMITED', true], [404, 'ROOM_NOT_FOUND', false]] as const) {
      localStorage.setItem('lisko_seat_tokens_v1', JSON.stringify(seats));
      window.history.replaceState({}, '', '/room/ABCDEF');
      vi.stubGlobal('fetch', vi.fn(async () => Response.json({ code, message: `reply ${status}` }, { status })));
      render(<App />);
      expect(await screen.findByText(`reply ${status}`)).toBeTruthy();
      expect('ABCDEF' in JSON.parse(localStorage.getItem('lisko_seat_tokens_v1')!)).toBe(kept);
      cleanup();
    }
  });

  it('eliminated Battle Royale players see neutral results instead of a stale round', () => {
    const player = (id: string, rounds: number[]) =>
      ({ id, name: id, score: 0, roundScores: rounds.map((roundNumber) => ({ roundNumber, bid: 1, tricksWon: 1, delta: 30 })) }) as unknown as SanitizedPlayer;
    const out = player('out', [1]);
    const alive = player('alive', [1, 2]);
    const game = { roundNumber: 2, settings: {}, lastChallengeAwards: [], players: [out, alive] } as unknown as SanitizedGameState;
    const standings = [alive, out].map((p) => ({ ...p, exactBids: 1, rank: 1 }));
    render(<RoundScoringModal game={game} standings={standings} me={out} isHost={false} onNextRound={() => {}} />);
    expect(screen.getByText(/Round 2 Results/)).toBeTruthy();
    expect(screen.getByText('Eliminated')).toBeTruthy();
    expect(screen.queryByText(/Nailed/)).toBeNull();
  });
});
