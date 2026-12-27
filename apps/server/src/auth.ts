import { randomInt } from 'node:crypto';
import type { AuthUser, AvatarId } from '@lisko/shared';
import { generateToken, hashPasscode, sha256, verifyPasscode } from './crypto.js';

export const AUTH_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  avatarId: AvatarId;
  clan?: string | null;
  googleSub?: string;
}

/** Google accounts have no password; this never matches the `salt:hash` format, so password login fails. */
const NO_PASSWORD = 'google';

function toAuthUser(user: UserRecord): AuthUser {
  return { id: user.id, username: user.username, avatarId: user.avatarId, clan: user.clan ?? null };
}

export interface AuthRepo {
  createUser(user: UserRecord): Promise<boolean>; // false if username already exists
  findUserByUsernameLower(usernameLower: string): Promise<UserRecord | null>;
  setUserAvatar(userId: string, avatarId: AvatarId): Promise<AuthUser | null>;
  setUserClan(userId: string, clan: string | null): Promise<AuthUser | null>;
  findUserByGoogleSub(sub: string): Promise<AuthUser | null>;
  listUsers(): Promise<AuthUser[]>;
  createSession(tokenHash: string, userId: string, expiresAtMs: number): Promise<void>;
  findUserBySessionHash(tokenHash: string): Promise<AuthUser | null>;
  deleteSession(tokenHash: string): Promise<void>;
  sweepExpiredSessions?(): Promise<void>;
}

/**
 * Lightweight username+password auth (no email) using async scrypt + SHA-256 session tokens (30-day TTL).
 * Uses PostgreSQL via AuthRepo when DATABASE_URL is set, otherwise falls back to in-memory Maps.
 */
export class AuthService {
  private readonly usersById = new Map<string, UserRecord>();
  private readonly idByLower = new Map<string, string>();
  private readonly sessions = new Map<string, { userId: string; expiresAt: number }>();
  private readonly repo: AuthRepo;
  private readonly sessionTtlMs: number;
  private readonly sweepTimer: NodeJS.Timeout;

  constructor(repo?: AuthRepo, sessionTtlMs = AUTH_SESSION_TTL_MS) {
    this.sessionTtlMs = sessionTtlMs;
    this.repo = repo ?? {
      createUser: async (user) => {
        const key = user.username.toLowerCase();
        if (this.idByLower.has(key)) return false;
        if (user.googleSub && [...this.usersById.values()].some((u) => u.googleSub === user.googleSub)) return false;
        this.usersById.set(user.id, user);
        this.idByLower.set(key, user.id);
        return true;
      },
      findUserByUsernameLower: async (usernameLower) => {
        const id = this.idByLower.get(usernameLower);
        return id ? (this.usersById.get(id) ?? null) : null;
      },
      setUserAvatar: async (userId, avatarId) => {
        const user = this.usersById.get(userId);
        if (!user) return null;
        user.avatarId = avatarId;
        return toAuthUser(user);
      },
      setUserClan: async (userId, clan) => {
        const user = this.usersById.get(userId);
        if (!user) return null;
        user.clan = clan;
        return toAuthUser(user);
      },
      findUserByGoogleSub: async (sub) => {
        const user = [...this.usersById.values()].find((u) => u.googleSub === sub);
        return user ? toAuthUser(user) : null;
      },
      listUsers: async () => [...this.usersById.values()].map(toAuthUser),
      createSession: async (tokenHash, userId, expiresAtMs) => {
        this.sessions.set(tokenHash, { userId, expiresAt: expiresAtMs });
      },
      findUserBySessionHash: async (tokenHash) => {
        const entry = this.sessions.get(tokenHash);
        if (!entry) return null;
        if (entry.expiresAt <= Date.now()) {
          this.sessions.delete(tokenHash);
          return null;
        }
        const user = this.usersById.get(entry.userId);
        return user ? toAuthUser(user) : null;
      },
      deleteSession: async (tokenHash) => {
        this.sessions.delete(tokenHash);
      },
      sweepExpiredSessions: async () => {
        const now = Date.now();
        for (const [hash, entry] of this.sessions.entries()) {
          if (entry.expiresAt <= now) this.sessions.delete(hash);
        }
      },
    };
    this.sweepTimer = setInterval(() => void this.sweepExpiredSessions(), 60 * 60_000);
    this.sweepTimer.unref();
  }

  async sweepExpiredSessions(): Promise<void> {
    await this.repo.sweepExpiredSessions?.().catch(() => {});
  }

  dispose(): void {
    clearInterval(this.sweepTimer);
  }

  async register(username: string, password: string, avatarId: AvatarId = 'chameleon') {
    const user: UserRecord = {
      id: `u-${generateToken(6)}`,
      username,
      passwordHash: await hashPasscode(password),
      avatarId,
    };
    const created = await this.repo.createUser(user);
    if (!created) {
      return { ok: false as const, status: 409, message: 'Username is already taken.' };
    }
    const token = generateToken(24);
    await this.repo.createSession(sha256(token), user.id, Date.now() + this.sessionTtlMs);
    return {
      ok: true as const,
      token,
      user: toAuthUser(user),
    };
  }

  async login(username: string, password: string) {
    const user = await this.repo.findUserByUsernameLower(username.toLowerCase());
    if (!user || !(await verifyPasscode(password, user.passwordHash))) {
      return { ok: false as const, status: 401, message: 'Invalid username or password.' };
    }
    const token = generateToken(24);
    await this.repo.createSession(sha256(token), user.id, Date.now() + this.sessionTtlMs);
    return {
      ok: true as const,
      token,
      user: toAuthUser(user),
    };
  }

  /** Signs in with a verified Google account id, creating the player on first use. Only the id is stored. */
  async loginWithGoogle(sub: string, name: string): Promise<{ token: string; user: AuthUser } | null> {
    let user = await this.repo.findUserByGoogleSub(sub);
    const base = name.normalize('NFKD').replace(/[^A-Za-z0-9]/g, '').slice(0, 14) || 'Player';
    for (let attempt = 0; !user && attempt < 5; attempt++) {
      const username = attempt === 0 && base.length >= 2 ? base : `${base}${randomInt(1000, 1_000_000)}`;
      const record: UserRecord = {
        id: `u-${generateToken(6)}`,
        username,
        passwordHash: NO_PASSWORD,
        avatarId: 'chameleon',
        googleSub: sub,
      };
      // A failed insert is a taken name, or the same person signing in twice at once.
      user = (await this.repo.createUser(record)) ? toAuthUser(record) : await this.repo.findUserByGoogleSub(sub);
    }
    if (!user) return null;
    const token = generateToken(24);
    await this.repo.createSession(sha256(token), user.id, Date.now() + this.sessionTtlMs);
    return { token, user };
  }

  async updateClan(token: string | undefined, clan: string | null): Promise<AuthUser | null> {
    const current = await this.getUserFromToken(token);
    return current ? this.repo.setUserClan(current.id, clan) : null;
  }

  listUsers(): Promise<AuthUser[]> {
    return this.repo.listUsers();
  }

  async getUserFromToken(token: string | undefined): Promise<AuthUser | null> {
    if (!token) return null;
    return this.repo.findUserBySessionHash(sha256(token));
  }

  async updateAvatar(token: string | undefined, avatarId: AvatarId): Promise<AuthUser | null> {
    const current = await this.getUserFromToken(token);
    if (!current) return null;
    return this.repo.setUserAvatar(current.id, avatarId);
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.repo.deleteSession(sha256(token));
  }
}
