import type { RoomPreviewResponse } from '@lisko/shared';
import type { SavedSession } from './hooks/useGameSocket';

const REJOIN_KEY = 'lisko_rejoin_v1';

/** Seat the player last left. The server keeps it reserved, so its token can reclaim it. */
export function readRejoinSeat(): SavedSession | null {
  try {
    const seat = JSON.parse(localStorage.getItem(REJOIN_KEY) ?? 'null') as Partial<SavedSession> | null;
    return seat?.roomCode && seat.sessionToken ? { displayName: '', ...seat } as SavedSession : null;
  } catch {
    return null;
  }
}

export function saveRejoinSeat(seat: SavedSession | null): void {
  try {
    if (seat) localStorage.setItem(REJOIN_KEY, JSON.stringify(seat));
    else localStorage.removeItem(REJOIN_KEY);
  } catch {}
}

/** True only when the server confirms there is nothing left to rejoin; outages keep the seat. */
export async function isRejoinSeatGone(res: Response): Promise<boolean> {
  const body = (await res.json().catch(() => null)) as (Partial<RoomPreviewResponse> & { code?: string }) | null;
  return body?.code === 'ROOM_NOT_FOUND' || body?.phase === 'GAME_OVER';
}
