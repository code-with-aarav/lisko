import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { isIP } from 'node:net';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import {
  CreateRoomBodySchema,
  JoinRoomBodySchema,
  LoginBodySchema,
  RegisterBodySchema,
  RoomCodeSchema,
  SpectateBodySchema,
  UpdateAvatarBodySchema,
  UpdateClanBodySchema,
  normalizeTableOptions,
  type ClientConfig,
  type RoomPreviewResponse,
} from '@lisko/shared';
import { AUTH_SESSION_TTL_MS, type AuthService } from './auth.js';
import type { PersistenceStore } from './db.js';
import { exchangeGoogleCode, googleAuthUrl, readIntegrations, searchGifs, type Integrations } from './integrations.js';
import { buildLeaderboard } from './leaderboard.js';
import type { RoomManager } from './rooms.js';

const AUTH_COOKIE = 'lisko_auth';
const OAUTH_COOKIE = 'lisko_oauth';
const AUTH_COOKIE_MAX_AGE_SEC = Math.floor(AUTH_SESSION_TTL_MS / 1000);

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const raw = part.slice(idx + 1).trim();
    try {
      out[part.slice(0, idx).trim()] = decodeURIComponent(raw);
    } catch {
      // Malformed cookie: ignore it instead of failing the request.
    }
  }
  return out;
}

/** Without `remember` the cookie has no Max-Age, so the browser drops it when it closes. */
function setAuthCookie(res: Response, token: string, remember = true): void {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  const maxAge = remember ? `; Max-Age=${AUTH_COOKIE_MAX_AGE_SEC}` : '';
  res.append('Set-Cookie', `${AUTH_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/${maxAge}${secure}`);
}

function setOauthCookie(res: Response, state: string): void {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.append('Set-Cookie', `${OAUTH_COOKIE}=${state}; HttpOnly; SameSite=Lax; Path=/api/v1/auth/google; Max-Age=${state ? 600 : 0}${secure}`);
}

function clearAuthCookie(res: Response): void {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${AUTH_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

function isOriginAllowed(req: Request, corsOrigin: string): boolean {
  const rawOrigin = req.headers.origin;
  const rawReferer = req.headers.referer;
  const candidate = rawOrigin ?? (rawReferer ? (() => { try { return new URL(rawReferer).origin; } catch { return 'invalid'; } })() : null);
  if (!candidate) return true; // non-browser clients (same-origin curl/tests)
  const expectedSameOrigin = `${req.protocol}://${req.get('host') ?? ''}`;
  return candidate === corsOrigin || candidate === expectedSameOrigin;
}

/**
 * On Render every request arrives through its edge, so `req.ip` is a rotating internal address.
 * The player's address is the first X-Forwarded-For entry (set by Vercel or by Render's edge).
 * A direct caller can forge that entry, so limiters also cap the unforgeable connecting address.
 */
const EDGE_LIMIT_FACTOR = 10;

function behindRender(): boolean {
  return process.env.RENDER === 'true';
}

export function getClientIp(req: Request): string {
  if (behindRender()) {
    const first = req.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
    if (isIP(first)) return first;
  }
  return req.ip ?? 'unknown';
}

function getEdgeKey(req: Request): string | null {
  const edge = behindRender() ? (req.get('cf-connecting-ip')?.trim() ?? '') : '';
  return isIP(edge) ? `edge:${edge}` : null;
}

interface Bucket {
  count: number;
  resetAt: number;
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, Bucket>();
  const sweep = (now = Date.now()) => {
    for (const [key, b] of buckets.entries()) {
      if (now >= b.resetAt) buckets.delete(key);
    }
  };
  const timer = setInterval(() => sweep(), Math.min(windowMs, 60_000));
  timer.unref();

  const middleware = (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const take = (key: string, max: number): boolean => {
      const b = buckets.get(key);
      if (!b || now >= b.resetAt) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }
      if (b.count >= max) return false;
      b.count += 1;
      return true;
    };
    const edgeKey = getEdgeKey(req);
    if ((edgeKey && !take(edgeKey, maxRequests * EDGE_LIMIT_FACTOR)) || !take(getClientIp(req), maxRequests)) {
      res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many requests, please wait.' });
      return;
    }
    next();
  };

  return Object.assign(middleware, { sweep, size: () => buckets.size, dispose: () => clearInterval(timer) });
}

export function createFailedAttemptLimiter(maxFailures: number, windowMs: number) {
  const buckets = new Map<string, number[]>();
  const prune = (key: string, now: number): number[] => {
    const active = (buckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (active.length > 0) buckets.set(key, active);
    else buckets.delete(key);
    return active;
  };
  const sweep = (now = Date.now()) => {
    for (const key of buckets.keys()) prune(key, now);
  };
  const timer = setInterval(() => sweep(), Math.min(windowMs, 60_000));
  timer.unref();

  return {
    isBlocked(key: string): boolean {
      return prune(key, Date.now()).length >= maxFailures;
    },
    recordFailure(key: string): void {
      const now = Date.now();
      const active = prune(key, now);
      active.push(now);
      buckets.set(key, active);
    },
    sweep,
    size: () => buckets.size,
    dispose: () => clearInterval(timer),
  };
}

function parseTrustProxy(val: string | undefined): boolean | number | string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim().toLowerCase();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  return val.trim();
}

export function createApp(
  rooms: RoomManager,
  auth: AuthService,
  corsOrigin: string,
  staticDir?: string,
  db?: Pick<PersistenceStore, 'ping' | 'inMemory' | 'loadResults'>,
  integrations: Integrations = readIntegrations()
) {
  const failedClientLimiter = createFailedAttemptLimiter(10, 60_000);
  const failedEdgeLimiter = createFailedAttemptLimiter(10 * EDGE_LIMIT_FACTOR, 60_000);
  const failedJoinLimiter = {
    isBlocked(req: Request): boolean {
      const edgeKey = getEdgeKey(req);
      return failedClientLimiter.isBlocked(getClientIp(req)) || (edgeKey !== null && failedEdgeLimiter.isBlocked(edgeKey));
    },
    recordFailure(req: Request): void {
      const edgeKey = getEdgeKey(req);
      failedClientLimiter.recordFailure(getClientIp(req));
      if (edgeKey) failedEdgeLimiter.recordFailure(edgeKey);
    },
  };
  const app = express();
  app.disable('x-powered-by');
  const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);
  if (trustProxy !== undefined) {
    app.set('trust proxy', trustProxy);
  }
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https://*.giphy.com",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
    `connect-src 'self' ws: wss: ${corsOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
  ].join('; ');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', csp);
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    if (corsOrigin && req.headers.origin === corsOrigin) {
      res.setHeader('Access-Control-Allow-Origin', corsOrigin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
    }
    if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  app.use(express.json({ limit: '16kb' }));

  const requireSameOrigin = (req: Request, res: Response, next: NextFunction): void => {
    if (!isOriginAllowed(req, corsOrigin)) {
      res.status(403).json({ code: 'UNAUTHORIZED', message: 'Cross-origin request rejected.' });
      return;
    }
    next();
  };

  const authToken = (req: Request): string | undefined => parseCookies(req.headers.cookie)[AUTH_COOKIE];
  /** Accounts are optional, so an account lookup problem must never stop someone from playing. */
  const seatUserId = (req: Request): Promise<string | undefined> =>
    auth.getUserFromToken(authToken(req)).then((u) => u?.id, () => undefined);

  app.get('/api/v1/config', (_req, res) => {
    const config: ClientConfig = { googleSignIn: Boolean(integrations.google), gifs: Boolean(integrations.giphyApiKey) };
    res.json(config);
  });

  app.get('/api/v1/gifs', createRateLimiter(30, 60_000), async (req, res) => {
    if (!integrations.giphyApiKey) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'GIFs are not set up on this server.' });
      return;
    }
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 50) : '';
    try {
      res.json({ gifs: await searchGifs(integrations.giphyApiKey, q, integrations.fetch) });
    } catch (err) {
      console.error(JSON.stringify({ event: 'gif_search_failed', error: err instanceof Error ? err.message : String(err) }));
      res.status(502).json({ code: 'INTERNAL_ERROR', message: 'GIF search is not available right now.' });
    }
  });

  // Signed-in only: usernames of a private group are not public (DEC-014).
  app.get('/api/v1/leaderboard', createRateLimiter(60, 60_000), async (req, res) => {
    const user = await auth.getUserFromToken(authToken(req));
    if (!user) {
      res.status(401).json({ code: 'UNAUTHORIZED', message: 'Sign in to see the leaderboard.' });
      return;
    }
    const [results, users] = await Promise.all([db?.loadResults?.() ?? [], auth.listUsers()]);
    res.json(buildLeaderboard(results, users, user.id));
  });

  app.get('/api/v1/auth/google', createRateLimiter(20, 10 * 60_000), (_req, res) => {
    if (!integrations.google) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Google sign-in is not set up on this server.' });
      return;
    }
    const state = randomBytes(24).toString('hex');
    setOauthCookie(res, state);
    res.redirect(googleAuthUrl(integrations.google, state));
  });

  app.get('/api/v1/auth/google/callback', createRateLimiter(20, 10 * 60_000), async (req, res) => {
    const expected = parseCookies(req.headers.cookie)[OAUTH_COOKIE];
    setOauthCookie(res, '');
    const { code, state } = req.query;
    let session: Awaited<ReturnType<AuthService['loginWithGoogle']>> = null;
    if (integrations.google && expected && state === expected && typeof code === 'string') {
      try {
        const profile = await exchangeGoogleCode(integrations.google, code, integrations.fetch);
        if (profile) session = await auth.loginWithGoogle(profile.sub, profile.name);
      } catch (err) {
        console.error(JSON.stringify({ event: 'google_sign_in_failed', error: err instanceof Error ? err.message : String(err) }));
      }
    }
    if (session) setAuthCookie(res, session.token);
    res.redirect(session ? '/?signin=ok' : '/?signin=failed');
  });

  app.patch('/api/v1/auth/clan', requireSameOrigin, createRateLimiter(20, 10 * 60_000), async (req, res) => {
    const parsed = UpdateClanBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'INVALID_PAYLOAD', message: parsed.error.issues[0]?.message ?? 'Invalid clan name.' });
      return;
    }
    const user = await auth.updateClan(authToken(req), parsed.data.clan);
    if (!user) {
      res.status(401).json({ code: 'UNAUTHORIZED', message: 'Not signed in.' });
      return;
    }
    res.json({ user });
  });

  app.get('/api/v1/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.activeRoomCount() });
  });

  app.get('/api/v1/ready', async (_req, res) => {
    const ok = db ? await db.ping() : true;
    res.status(ok ? 200 : 503).json({ ok, db: !ok ? 'unavailable' : db?.inMemory ? 'memory' : 'ok' });
  });

  app.post('/api/v1/auth/register', createRateLimiter(15, 10 * 60_000), async (req, res) => {
    const parsed = RegisterBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'INVALID_PAYLOAD', message: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }
    const result = await auth.register(parsed.data.username, parsed.data.password);
    if (!result.ok) {
      res.status(result.status).json({ code: 'INVALID_PAYLOAD', message: result.message });
      return;
    }
    setAuthCookie(res, result.token, parsed.data.remember ?? true);
    res.status(201).json({ user: result.user });
  });

  app.post('/api/v1/auth/login', createRateLimiter(20, 10 * 60_000), async (req, res) => {
    const parsed = LoginBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'INVALID_PAYLOAD', message: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }
    const result = await auth.login(parsed.data.username, parsed.data.password);
    if (!result.ok) {
      res.status(result.status).json({ code: 'UNAUTHORIZED', message: result.message });
      return;
    }
    setAuthCookie(res, result.token, parsed.data.remember ?? true);
    res.json({ user: result.user });
  });

  app.get('/api/v1/auth/me', async (req, res) => {
    const user = await auth.getUserFromToken(parseCookies(req.headers.cookie)[AUTH_COOKIE]);
    if (!user) {
      res.status(401).json({ code: 'UNAUTHORIZED', message: 'Not signed in.' });
      return;
    }
    res.json({ user });
  });

  app.patch('/api/v1/auth/avatar', requireSameOrigin, createRateLimiter(30, 10 * 60_000), async (req, res) => {
    const parsed = UpdateAvatarBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'INVALID_PAYLOAD', message: 'Invalid avatar selection.' });
      return;
    }
    const user = await auth.updateAvatar(parseCookies(req.headers.cookie)[AUTH_COOKIE], parsed.data.avatarId);
    if (!user) {
      res.status(401).json({ code: 'UNAUTHORIZED', message: 'Not signed in.' });
      return;
    }
    res.json({ user });
  });

  app.post('/api/v1/auth/logout', requireSameOrigin, async (req, res) => {
    await auth.logout(parseCookies(req.headers.cookie)[AUTH_COOKIE]);
    clearAuthCookie(res);
    res.status(204).end();
  });

  // Note: NO GET /api/v1/rooms listing endpoint (private-only DEC-014 / DEC-018).
  app.post('/api/v1/rooms', createRateLimiter(20, 10 * 60_000), async (req, res) => {
    const parsed = CreateRoomBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ code: 'INVALID_PAYLOAD', message: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }
    const created = rooms.createRoom(parsed.data.displayName, parsed.data.avatarId, getClientIp(req), await seatUserId(req));
    if (!created.ok) {
      res.status(429).json({ code: created.code, message: created.message });
      return;
    }
    res.status(201).json({
      roomCode: created.roomCode,
      sessionToken: created.sessionToken,
      playerId: created.playerId,
    });
  });

  app.get('/api/v1/rooms/:code/preview', createRateLimiter(60, 60_000), (req, res) => {
    if (failedJoinLimiter.isBlocked(req)) {
      res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many failed room lookups. Please wait a minute.' });
      return;
    }
    const codeParsed = RoomCodeSchema.safeParse(req.params.code);
    if (!codeParsed.success) {
      failedJoinLimiter.recordFailure(req);
      res.status(400).json({ code: 'ROOM_NOT_FOUND', message: 'Invalid room code.' });
      return;
    }
    const room = rooms.getRoom(codeParsed.data);
    if (!room) {
      failedJoinLimiter.recordFailure(req);
      res.status(404).json({ code: 'ROOM_NOT_FOUND', message: 'Room not found or expired.' });
      return;
    }
    const preview: RoomPreviewResponse = {
      roomCode: room.code,
      playerCount: room.state.players.length,
      maxPlayers: room.state.settings.maxPlayers,
      locked: room.state.settings.locked,
      phase: room.state.phase,
      spectators: normalizeTableOptions(room.state.settings.tableOptions).spectators,
    };
    res.json(preview);
  });

  app.post('/api/v1/rooms/:code/join', async (req, res) => {
    if (failedJoinLimiter.isBlocked(req)) {
      res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many failed join attempts. Please wait a minute.' });
      return;
    }
    const codeParsed = RoomCodeSchema.safeParse(req.params.code);
    if (!codeParsed.success) {
      failedJoinLimiter.recordFailure(req);
      res.status(400).json({ code: 'ROOM_NOT_FOUND', message: 'Room code must be 6 letters (A–Z).' });
      return;
    }
    const bodyParsed = JoinRoomBodySchema.safeParse(req.body);
    if (!bodyParsed.success) {
      failedJoinLimiter.recordFailure(req);
      res.status(400).json({ code: 'INVALID_PAYLOAD', message: bodyParsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }
    const joined = rooms.joinRoom(codeParsed.data, { ...bodyParsed.data, userId: await seatUserId(req) });
    if (!joined.ok) {
      failedJoinLimiter.recordFailure(req);
      const status = joined.code === 'ROOM_NOT_FOUND' ? 404 : 409;
      res.status(status).json({ code: joined.code, message: joined.message });
      return;
    }
    res.json(joined);
  });

  app.post('/api/v1/rooms/:code/spectate', createRateLimiter(30, 60_000), (req, res) => {
    if (failedJoinLimiter.isBlocked(req)) {
      res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many failed join attempts. Please wait a minute.' });
      return;
    }
    const code = RoomCodeSchema.safeParse(req.params.code);
    const body = SpectateBodySchema.safeParse(req.body);
    if (!code.success || !body.success) {
      failedJoinLimiter.recordFailure(req);
      res.status(400).json({ code: 'INVALID_PAYLOAD', message: 'Enter a 6-letter room code and a name.' });
      return;
    }
    const watching = rooms.spectateRoom(code.data, body.data.displayName);
    if (!watching.ok) {
      failedJoinLimiter.recordFailure(req);
      res.status(watching.code === 'ROOM_NOT_FOUND' ? 404 : 409).json({ code: watching.code, message: watching.message });
      return;
    }
    res.json(watching);
  });

  app.all('/api/{*splat}', (_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'API route not found.' });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'Not found.' });
  });

  if (staticDir) {
    const resolved = path.resolve(staticDir);
    if (fs.existsSync(resolved)) {
      app.use(express.static(resolved));
      // A missing script must be a 404, not the HTML page.
      app.use('/assets', (_req, res) => {
        res.status(404).type('text/plain').send('Not found');
      });
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(resolved, 'index.html'));
      });
    }
  }

  // Always answer with JSON: the web client cannot read Express's default HTML error page.
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    const status = Number((err as { status?: unknown } | null)?.status);
    if (status >= 400 && status < 500) {
      res.status(status).json({ code: 'INVALID_PAYLOAD', message: 'Request could not be read.' });
      return;
    }
    console.error(JSON.stringify({ event: 'http_error', error: err instanceof Error ? err.message : String(err) }));
    res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Something went wrong on the server. Please try again.' });
  });

  return app;
}
