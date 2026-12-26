import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import {
  CreateRoomBodySchema,
  JoinRoomBodySchema,
  LoginBodySchema,
  RegisterBodySchema,
  RoomCodeSchema,
  UpdateAvatarBodySchema,
  type RoomPreviewResponse,
} from '@lisko/shared';
import { AUTH_SESSION_TTL_MS, type AuthService } from './auth.js';
import type { PersistenceStore } from './db.js';
import type { RoomManager } from './rooms.js';

const AUTH_COOKIE = 'lisko_auth';
const AUTH_COOKIE_MAX_AGE_SEC = Math.floor(AUTH_SESSION_TTL_MS / 1000);

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function setAuthCookie(res: Response, token: string): void {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${AUTH_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${AUTH_COOKIE_MAX_AGE_SEC}${secure}`
  );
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
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    const b = buckets.get(key);
    if (!b || now >= b.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (b.count >= maxRequests) {
      res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many requests, please wait.' });
      return;
    }
    b.count += 1;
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
  db?: Pick<PersistenceStore, 'ping'>
) {
  const failedJoinLimiter = createFailedAttemptLimiter(10, 60_000);
  const app = express();
  app.disable('x-powered-by');
  const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);
  if (trustProxy !== undefined) {
    app.set('trust proxy', trustProxy);
  }
  app.use(express.json({ limit: '16kb' }));

  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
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
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  const requireSameOrigin = (req: Request, res: Response, next: NextFunction): void => {
    if (!isOriginAllowed(req, corsOrigin)) {
      res.status(403).json({ code: 'UNAUTHORIZED', message: 'Cross-origin request rejected.' });
      return;
    }
    next();
  };

  app.get('/api/v1/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.activeRoomCount() });
  });

  app.get('/api/v1/ready', async (_req, res) => {
    const ok = db ? await db.ping() : true;
    res.status(ok ? 200 : 503).json({ ok, db: ok ? 'ok' : 'unavailable' });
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
    setAuthCookie(res, result.token);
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
    setAuthCookie(res, result.token);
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
  app.post('/api/v1/rooms', createRateLimiter(20, 10 * 60_000), (req, res) => {
    const parsed = CreateRoomBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ code: 'INVALID_PAYLOAD', message: parsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }
    const created = rooms.createRoom(parsed.data.displayName, parsed.data.avatarId, req.ip ?? 'unknown');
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
    const ipKey = req.ip ?? 'unknown';
    if (failedJoinLimiter.isBlocked(ipKey)) {
      res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many failed room lookups. Please wait a minute.' });
      return;
    }
    const codeParsed = RoomCodeSchema.safeParse(req.params.code);
    if (!codeParsed.success) {
      failedJoinLimiter.recordFailure(ipKey);
      res.status(400).json({ code: 'ROOM_NOT_FOUND', message: 'Invalid room code.' });
      return;
    }
    const room = rooms.getRoom(codeParsed.data);
    if (!room) {
      failedJoinLimiter.recordFailure(ipKey);
      res.status(404).json({ code: 'ROOM_NOT_FOUND', message: 'Room not found or expired.' });
      return;
    }
    const preview: RoomPreviewResponse = {
      roomCode: room.code,
      playerCount: room.state.players.length,
      maxPlayers: room.state.settings.maxPlayers,
      locked: room.state.settings.locked,
      phase: room.state.phase,
    };
    res.json(preview);
  });

  app.post('/api/v1/rooms/:code/join', (req, res) => {
    const ipKey = req.ip ?? 'unknown';
    if (failedJoinLimiter.isBlocked(ipKey)) {
      res.status(429).json({ code: 'RATE_LIMITED', message: 'Too many failed join attempts. Please wait a minute.' });
      return;
    }
    const codeParsed = RoomCodeSchema.safeParse(req.params.code);
    if (!codeParsed.success) {
      failedJoinLimiter.recordFailure(ipKey);
      res.status(400).json({ code: 'ROOM_NOT_FOUND', message: 'Room code must be 6 letters (A–Z).' });
      return;
    }
    const bodyParsed = JoinRoomBodySchema.safeParse(req.body);
    if (!bodyParsed.success) {
      failedJoinLimiter.recordFailure(ipKey);
      res.status(400).json({ code: 'INVALID_PAYLOAD', message: bodyParsed.error.issues[0]?.message ?? 'Invalid input' });
      return;
    }
    const joined = rooms.joinRoom(codeParsed.data, bodyParsed.data);
    if (!joined.ok) {
      failedJoinLimiter.recordFailure(ipKey);
      const status = joined.code === 'ROOM_NOT_FOUND' ? 404 : 409;
      res.status(status).json({ code: joined.code, message: joined.message });
      return;
    }
    res.json(joined);
  });

  app.all('/api/{*splat}', (_req, res) => {
    res.status(404).json({ code: 'NOT_FOUND', message: 'API route not found.' });
  });

  if (staticDir) {
    const resolved = path.resolve(staticDir);
    if (fs.existsSync(resolved)) {
      app.use(express.static(resolved));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(resolved, 'index.html'));
      });
    }
  }

  return app;
}
