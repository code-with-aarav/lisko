import pg from 'pg';
import { computeStandings } from '@lisko/game-engine';
import { normalizeSpecialRules, type AvatarId, type GameState, type RoomChatMessage } from '@lisko/shared';
import type { AuthRepo } from './auth.js';

export interface RoomSnapshotRecord {
  roomCode: string;
  state: GameState;
  sessions: Array<[string, string]>; // [tokenHash, playerId]
  avatars: Array<[string, AvatarId]>;
  chatHistory: RoomChatMessage[];
  updatedAt: number;
}

export interface PersistenceStore {
  /** True when nothing is persisted (no DATABASE_URL). */
  inMemory?: boolean;
  init(): Promise<void>;
  ping(): Promise<boolean>;
  saveCompletedMatch(state: GameState): Promise<void>;
  saveRoomSnapshot(snapshot: RoomSnapshotRecord): Promise<void>;
  deleteRoomSnapshot(roomCode: string): Promise<void>;
  loadRoomSnapshots(): Promise<RoomSnapshotRecord[]>;
  close(): Promise<void>;
  authRepo?: AuthRepo;
}

const MIGRATIONS: Array<{ version: number; sql: string }> = [
  {
    version: 1,
    sql: `
      CREATE TABLE IF NOT EXISTS matches (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        room_code VARCHAR(6) NOT NULL,
        mode VARCHAR(16) NOT NULL,
        settings_json JSONB NOT NULL,
        standings_json JSONB NOT NULL,
        ended_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(32) PRIMARY KEY,
        username VARCHAR(20) NOT NULL,
        username_lower VARCHAR(20) NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        avatar_id VARCHAR(24) NOT NULL DEFAULT 'chameleon',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS auth_sessions (
        token_hash CHAR(64) PRIMARY KEY,
        user_id VARCHAR(32) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `,
  },
  {
    version: 2,
    sql: `
      CREATE TABLE IF NOT EXISTS room_snapshots (
        room_code VARCHAR(6) PRIMARY KEY,
        state_json JSONB NOT NULL,
        sessions_json JSONB NOT NULL,
        avatars_json JSONB NOT NULL,
        chat_json JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
      ALTER TABLE matches ADD COLUMN IF NOT EXISTS team_scores_json JSONB;
      ALTER TABLE matches ADD COLUMN IF NOT EXISTS winning_team VARCHAR(8);
      ALTER TABLE matches ADD COLUMN IF NOT EXISTS sudden_death BOOLEAN NOT NULL DEFAULT false;
    `,
  },
  {
    version: 3,
    sql: `
      ALTER TABLE auth_sessions ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days');
      CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires_at ON auth_sessions (expires_at);
    `,
  },
];

export function buildMatchRecord(state: GameState) {
  const rules = normalizeSpecialRules(state.settings.specialRules, state.settings.mode);
  const computed = computeStandings(state.players);
  const standings = computed.map((row) => {
    const p = state.players.find((pl) => pl.id === row.playerId);
    return {
      playerId: row.playerId,
      name: row.name,
      rank: row.rank,
      score: row.score,
      exactBids: row.exactBids,
      ...(p?.team ? { team: p.team } : {}),
      challengePoints: p?.challengePoints ?? 0,
      roundScores: p?.roundScores ?? [],
    };
  });
  const teamScores = rules.teams
    ? state.players.reduce(
        (acc, p) => {
          if (p.team === 'A') acc.A += p.score;
          else if (p.team === 'B') acc.B += p.score;
          return acc;
        },
        { A: 0, B: 0 }
      )
    : null;
  const winningTeam = teamScores
    ? teamScores.A > teamScores.B
      ? 'A'
      : teamScores.B > teamScores.A
        ? 'B'
        : 'TIE'
    : null;

  return { standings, teamScores, winningTeam, suddenDeath: Boolean(state.suddenDeath) };
}

/**
 * Optional Supabase / PostgreSQL persistence (ADR-004, DEC-006).
 * ponytail: plain parameterized pg SQL + lightweight schema_migrations table; upgrade to Drizzle/node-pg-migrate if schema outgrows ~6 tables.
 */
export function createPersistenceStore(databaseUrl: string | undefined): PersistenceStore {
  if (!databaseUrl) {
    return {
      inMemory: true,
      async init() {},
      async ping() {
        return true;
      },
      async saveCompletedMatch() {},
      async saveRoomSnapshot() {},
      async deleteRoomSnapshot() {},
      async loadRoomSnapshots() {
        return [];
      },
      async close() {},
    };
  }

  const needsSsl =
    databaseUrl.includes('supabase.co') ||
    databaseUrl.includes('supabase.com') ||
    databaseUrl.includes('sslmode=require') ||
    process.env.DATABASE_SSL === 'true';

  const rejectUnauthorized = process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false';
  const ca = process.env.DATABASE_CA_CERT ? process.env.DATABASE_CA_CERT.replace(/\\n/g, '\n') : undefined;

  const pool = new pg.Pool({
    connectionString: databaseUrl,
    ...(needsSsl ? { ssl: { rejectUnauthorized, ...(ca ? { ca } : {}) } } : {}),
  });

  // An idle pooled connection dropped by the database emits 'error'; unhandled, it would crash the server.
  pool.on('error', (err) => {
    console.error(JSON.stringify({ event: 'db_pool_error', error: err.message }));
  });

  const authRepo: AuthRepo = {
    async createUser(user) {
      const res = await pool.query(
        `INSERT INTO users (id, username, username_lower, password_hash, avatar_id)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (username_lower) DO NOTHING
         RETURNING id`,
        [user.id, user.username, user.username.toLowerCase(), user.passwordHash, user.avatarId]
      );
      return (res.rowCount ?? 0) > 0;
    },
    async findUserByUsernameLower(usernameLower) {
      const res = await pool.query<{ id: string; username: string; password_hash: string; avatar_id: AvatarId }>(
        `SELECT id, username, password_hash, avatar_id FROM users WHERE username_lower = $1 LIMIT 1`,
        [usernameLower]
      );
      const row = res.rows[0];
      return row
        ? { id: row.id, username: row.username, passwordHash: row.password_hash, avatarId: row.avatar_id }
        : null;
    },
    async setUserAvatar(userId, avatarId) {
      const res = await pool.query<{ id: string; username: string; avatar_id: AvatarId }>(
        `UPDATE users SET avatar_id = $2 WHERE id = $1 RETURNING id, username, avatar_id`,
        [userId, avatarId]
      );
      const row = res.rows[0];
      return row ? { id: row.id, username: row.username, avatarId: row.avatar_id } : null;
    },
    async createSession(tokenHash, userId, expiresAtMs) {
      await pool.query(
        `INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, to_timestamp($3 / 1000.0))
         ON CONFLICT (token_hash) DO NOTHING`,
        [tokenHash, userId, expiresAtMs]
      );
    },
    async findUserBySessionHash(tokenHash) {
      const res = await pool.query<{ id: string; username: string; avatar_id: AvatarId }>(
        `SELECT u.id, u.username, u.avatar_id
         FROM auth_sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = $1 AND s.expires_at > now()
         LIMIT 1`,
        [tokenHash]
      );
      const row = res.rows[0];
      return row ? { id: row.id, username: row.username, avatarId: row.avatar_id } : null;
    },
    async deleteSession(tokenHash) {
      await pool.query(`DELETE FROM auth_sessions WHERE token_hash = $1`, [tokenHash]);
    },
    async sweepExpiredSessions() {
      await pool.query(`DELETE FROM auth_sessions WHERE expires_at <= now()`);
    },
  };

  return {
    authRepo,
    async ping() {
      try {
        await pool.query('SELECT 1');
        return true;
      } catch {
        return false;
      }
    },
    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version INT PRIMARY KEY,
          applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      const appliedRes = await pool.query<{ version: number }>(`SELECT version FROM schema_migrations`);
      const applied = new Set(appliedRes.rows.map((r) => r.version));
      for (const m of MIGRATIONS) {
        if (applied.has(m.version)) continue;
        // One multi-statement query runs as a single transaction, so a migration is never half applied.
        await pool.query(`${m.sql}\nINSERT INTO schema_migrations (version) VALUES (${m.version}) ON CONFLICT DO NOTHING;`);
      }
    },
    async saveCompletedMatch(state: GameState) {
      const rec = buildMatchRecord(state);
      await pool.query(
        `INSERT INTO matches (room_code, mode, settings_json, standings_json, team_scores_json, winning_team, sudden_death)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          state.roomCode,
          state.settings.mode,
          JSON.stringify(state.settings),
          JSON.stringify(rec.standings),
          rec.teamScores ? JSON.stringify(rec.teamScores) : null,
          rec.winningTeam,
          rec.suddenDeath,
        ]
      );
    },
    async saveRoomSnapshot(snapshot: RoomSnapshotRecord) {
      await pool.query(
        `INSERT INTO room_snapshots (room_code, state_json, sessions_json, avatars_json, chat_json, updated_at)
         VALUES ($1, $2, $3, $4, $5, to_timestamp($6 / 1000.0))
         ON CONFLICT (room_code) DO UPDATE SET
           state_json = EXCLUDED.state_json,
           sessions_json = EXCLUDED.sessions_json,
           avatars_json = EXCLUDED.avatars_json,
           chat_json = EXCLUDED.chat_json,
           updated_at = EXCLUDED.updated_at
         WHERE room_snapshots.updated_at <= EXCLUDED.updated_at`,
        [
          snapshot.roomCode,
          JSON.stringify(snapshot.state),
          JSON.stringify(snapshot.sessions),
          JSON.stringify(snapshot.avatars),
          JSON.stringify(snapshot.chatHistory),
          snapshot.updatedAt,
        ]
      );
    },
    async deleteRoomSnapshot(roomCode: string) {
      await pool.query(`DELETE FROM room_snapshots WHERE room_code = $1`, [roomCode]);
    },
    async loadRoomSnapshots() {
      const res = await pool.query<{
        room_code: string;
        state_json: GameState;
        sessions_json: Array<[string, string]>;
        avatars_json: Array<[string, AvatarId]>;
        chat_json: RoomChatMessage[];
        updated_at: Date;
      }>(`SELECT room_code, state_json, sessions_json, avatars_json, chat_json, updated_at FROM room_snapshots`);
      return res.rows.map((r) => ({
        roomCode: r.room_code,
        state: r.state_json,
        sessions: Array.isArray(r.sessions_json) ? r.sessions_json : [],
        avatars: Array.isArray(r.avatars_json) ? r.avatars_json : [],
        chatHistory: Array.isArray(r.chat_json) ? r.chat_json : [],
        updatedAt: r.updated_at ? new Date(r.updated_at).getTime() : Date.now(),
      }));
    },
    async close() {
      await pool.end();
    },
  };
}
