import { computeStandings } from '@lisko/game-engine';
import type { AuthUser, ClanEntry, GameState, LeaderboardResponse, RivalEntry } from '@lisko/shared';
import { buildMatchRecord } from './db.js';

/** One signed-in player's result in one finished match. */
export interface ResultRow {
  userId: string;
  rank: number;
  won: boolean;
  score: number;
  exact: number;
  rounds: number;
}

export interface StoredResult extends ResultRow {
  matchId: string;
}

/** A match is ranked only when two different accounts played it, so nobody can farm wins alone. */
export function buildResultRows(state: GameState, users: ReadonlyMap<string, string>): ResultRow[] {
  const { winningTeam } = buildMatchRecord(state);
  const rows = new Map<string, ResultRow>();
  for (const s of computeStandings(state.players)) {
    const userId = users.get(s.playerId);
    if (!userId || rows.has(userId)) continue; // one account in two seats counts once, with its better seat
    const player = state.players.find((p) => p.id === s.playerId)!;
    rows.set(userId, {
      userId,
      rank: s.rank,
      won: winningTeam ? player.team === winningTeam : s.rank === 1,
      score: s.score,
      exact: s.exactBids,
      rounds: player.roundScores.length,
    });
  }
  return rows.size >= 2 ? [...rows.values()] : [];
}

/** Aggregated in memory: fine for a private group's few thousand rows; move to SQL if it outgrows that. */
export function buildLeaderboard(results: readonly StoredResult[], users: readonly AuthUser[], viewerId: string): LeaderboardResponse {
  const byId = new Map(users.map((u) => [u.id, u]));
  const byUser = new Map<string, StoredResult[]>();
  const byMatch = new Map<string, StoredResult[]>();
  for (const r of results) {
    if (!byId.has(r.userId)) continue;
    byUser.set(r.userId, [...(byUser.get(r.userId) ?? []), r]);
    byMatch.set(r.matchId, [...(byMatch.get(r.matchId) ?? []), r]);
  }

  const players = [...byUser].map(([userId, rows]) => {
    const { username, avatarId, clan } = byId.get(userId)!;
    const rounds = rows.reduce((n, r) => n + r.rounds, 0);
    return {
      userId,
      username,
      avatarId,
      clan: clan ?? null,
      games: rows.length,
      wins: rows.filter((r) => r.won).length,
      totalScore: rows.reduce((n, r) => n + r.score, 0),
      bestScore: Math.max(...rows.map((r) => r.score)),
      exactPct: rounds ? Math.round((100 * rows.reduce((n, r) => n + r.exact, 0)) / rounds) : 0,
    };
  });
  players.sort((a, b) => b.wins - a.wins || b.totalScore - a.totalScore || a.username.localeCompare(b.username));

  const clans = new Map<string, ClanEntry>();
  for (const p of players) {
    if (!p.clan) continue;
    const key = p.clan.toLowerCase();
    const c = clans.get(key) ?? { clan: p.clan, members: 0, games: 0, wins: 0, totalScore: 0 };
    c.members += 1;
    c.games += p.games;
    c.wins += p.wins;
    c.totalScore += p.totalScore;
    clans.set(key, c);
  }

  const rivals = new Map<string, RivalEntry>();
  for (const mine of byUser.get(viewerId) ?? []) {
    for (const other of byMatch.get(mine.matchId) ?? []) {
      if (other.userId === viewerId) continue;
      const { username, avatarId } = byId.get(other.userId)!;
      const rival = rivals.get(other.userId) ?? { userId: other.userId, username, avatarId, games: 0, ahead: 0, behind: 0 };
      rival.games += 1;
      if (mine.rank < other.rank) rival.ahead += 1;
      else if (mine.rank > other.rank) rival.behind += 1;
      rivals.set(other.userId, rival);
    }
  }

  return {
    players,
    clans: [...clans.values()].sort((a, b) => b.wins - a.wins || b.totalScore - a.totalScore || a.clan.localeCompare(b.clan)),
    rivals: [...rivals.values()].sort((a, b) => b.games - a.games || a.username.localeCompare(b.username)),
  };
}
