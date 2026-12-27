import { randomUUID } from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import {
  ChatMessagePayloadSchema,
  KickPlayerPayloadSchema,
  PlayCardPayloadSchema,
  ReactionPayloadSchema,
  RenamePlayerPayloadSchema,
  ResolvePromptPayloadSchema,
  RoomOnlyPayloadSchema,
  SetAvatarPayloadSchema,
  SetTeamPayloadSchema,
  SocketAuthSchema,
  SubmitBidPayloadSchema,
  UpdateSettingsPayloadSchema,
} from '@lisko/shared';
import { createApp } from './app.js';
import { AuthService } from './auth.js';
import { createPersistenceStore, type PersistenceStore } from './db.js';
import { readIntegrations, type Integrations } from './integrations.js';
import { RoomManager } from './rooms.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3001);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
const STATIC_DIR = process.env.STATIC_DIR ?? path.resolve(__dirname, '../../web/dist');

function createSocketRateLimiter() {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (key: string, maxRequests: number, windowMs: number): boolean => {
    const now = Date.now();
    const b = buckets.get(key);
    if (!b || now >= b.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (b.count >= maxRequests) return false;
    b.count += 1;
    return true;
  };
}

export async function createGameServer(opts?: {
  port?: number;
  corsOrigin?: string;
  databaseUrl?: string;
  staticDir?: string;
  store?: PersistenceStore;
  hostFailoverMs?: number;
  retryBackoffsMs?: number[];
  sessionTtlMs?: number;
  botGraceMs?: number;
  botThinkMs?: number;
  integrations?: Integrations;
}) {
  const corsOrigin = opts?.corsOrigin ?? CORS_ORIGIN;
  const db = opts?.store ?? createPersistenceStore(opts?.databaseUrl ?? process.env.DATABASE_URL);
  await db.init();

  const rooms = new RoomManager(db, {
    hostFailoverMs: opts?.hostFailoverMs,
    retryBackoffsMs: opts?.retryBackoffsMs,
    botGraceMs: opts?.botGraceMs,
    botThinkMs: opts?.botThinkMs,
  });
  const auth = new AuthService(db.authRepo, opts?.sessionTtlMs);
  const app = createApp(rooms, auth, corsOrigin, opts?.staticDir ?? STATIC_DIR, db, opts?.integrations ?? readIntegrations());
  const httpServer = http.createServer(app);

  const io = new Server(httpServer, {
    cors: { origin: corsOrigin, methods: ['GET', 'POST'] },
    maxHttpBufferSize: 16 * 1024,
  });
  rooms.attachIo(io);
  await rooms.hydrateFromStore();

  io.use((socket, next) => {
    const parsed = SocketAuthSchema.safeParse(socket.handshake.auth);
    if (!parsed.success) {
      next(new Error('UNAUTHORIZED'));
      return;
    }
    const authRes = rooms.authenticateSocket(parsed.data.roomCode, parsed.data.sessionToken);
    if (!authRes) {
      next(new Error('UNAUTHORIZED'));
      return;
    }
    socket.data.roomCode = authRes.room.code;
    socket.data.playerId = authRes.playerId;
    next();
  });

  io.on('connection', (socket) => {
    const roomCode = String(socket.data.roomCode);
    const playerId = String(socket.data.playerId);
    const room = rooms.getRoom(roomCode);
    if (!room) {
      socket.disconnect(true);
      return;
    }

    const allow = createSocketRateLimiter();
    socket.join(roomCode);
    rooms.bindSocket(room, playerId, socket.id);

    const handle = <T>(
      schema: { safeParse: (d: unknown) => { success: true; data: T } | { success: false } },
      fn: (data: T) => { ok: boolean; code?: string; message?: string },
      raw: unknown,
      ack?: (res: unknown) => void,
      limit?: { key: string; max: number; windowMs: number }
    ) => {
      try {
        if (limit && !allow(limit.key, limit.max, limit.windowMs)) {
          ack?.({ ok: false, code: 'RATE_LIMITED', message: 'Too many actions, please slow down.' });
          return;
        }
        const parsed = schema.safeParse(raw);
        if (!parsed.success) {
          ack?.({ ok: false, code: 'INVALID_PAYLOAD', message: 'Invalid request payload.' });
          return;
        }
        const result = fn(parsed.data);
        ack?.(result.ok ? { ok: true } : { ok: false, code: result.code, message: result.message });
      } catch (err) {
        console.error('Socket handler error:', err instanceof Error ? err.message : err);
        ack?.({ ok: false, code: 'INVALID_PAYLOAD', message: 'Server could not process action.' });
      }
    };

    socket.on('room:settings', (raw, ack) =>
      handle(UpdateSettingsPayloadSchema, (d) => rooms.applySettings(room, playerId, d.settings), raw, ack, {
        key: 'room:settings',
        max: 20,
        windowMs: 10_000,
      })
    );

    socket.on('room:kick', (raw, ack) =>
      handle(KickPlayerPayloadSchema, (d) => rooms.kickPlayer(room, playerId, d.targetPlayerId), raw, ack)
    );

    socket.on('room:leave', (raw, ack) =>
      handle(RoomOnlyPayloadSchema, () => rooms.leaveRoom(room, playerId), raw, ack)
    );

    socket.on('room:avatar', (raw, ack) =>
      handle(SetAvatarPayloadSchema, (d) => rooms.setAvatar(room, playerId, d.avatarId), raw, ack, {
        key: 'room:avatar',
        max: 10,
        windowMs: 30_000,
      })
    );

    socket.on('room:rename', (raw, ack) =>
      handle(RenamePlayerPayloadSchema, (d) => rooms.renamePlayer(room, playerId, d.displayName), raw, ack, {
        key: 'room:rename',
        max: 5,
        windowMs: 30_000,
      })
    );

    socket.on('room:set_team', (raw, ack) =>
      handle(SetTeamPayloadSchema, (d) => rooms.setTeam(room, playerId, d.team, d.targetPlayerId), raw, ack, {
        key: 'room:set_team',
        max: 15,
        windowMs: 10_000,
      })
    );

    socket.on('game:start', (raw, ack) =>
      handle(RoomOnlyPayloadSchema, () => rooms.startMatch(room, playerId), raw, ack)
    );

    socket.on('game:next_round', (raw, ack) =>
      handle(RoomOnlyPayloadSchema, () => rooms.nextRound(room, playerId), raw, ack)
    );

    socket.on('game:bid', (raw, ack) =>
      handle(SubmitBidPayloadSchema, (d) => rooms.bid(room, playerId, d.bid, d.expectedVersion, d.riskIt), raw, ack)
    );

    socket.on('game:play', (raw, ack) =>
      handle(PlayCardPayloadSchema, (d) => rooms.play(room, playerId, d.cardId, d.expectedVersion), raw, ack)
    );

    socket.on('game:prompt_reply', (raw, ack) =>
      handle(ResolvePromptPayloadSchema, (d) => rooms.answerPrompt(room, playerId, d.promptId, d.optionId), raw, ack)
    );

    socket.on('social:reaction', (raw, ack) => {
      if (!allow('social:reaction', 15, 10_000)) {
        ack?.({ ok: false, code: 'RATE_LIMITED', message: 'Too many reactions, please slow down.' });
        return;
      }
      const senderName = rooms.memberName(room, playerId);
      if (senderName === null) {
        ack?.({ ok: false, code: 'UNAUTHORIZED', message: 'You are no longer in this room.' });
        return;
      }
      const parsed = ReactionPayloadSchema.safeParse(raw);
      if (!parsed.success) {
        ack?.({ ok: false, code: 'INVALID_PAYLOAD', message: 'Invalid reaction.' });
        return;
      }
      io.to(roomCode).emit('social:reaction', {
        id: randomUUID(),
        senderName,
        emoji: parsed.data.emoji,
        cardId: parsed.data.cardId,
      });
      ack?.({ ok: true });
    });

    // Fetched on demand: too large to send with every state update.
    socket.on('game:history', (_raw, ack) => {
      if (!allow('game:history', 20, 10_000)) {
        ack?.({ ok: false, code: 'RATE_LIMITED', message: 'Too many actions, please slow down.' });
        return;
      }
      ack?.({ ok: true, rounds: rooms.history(room) });
    });

    socket.on('room:chat', (raw, ack) => {
      if (!allow('room:chat', 10, 10_000)) {
        ack?.({ ok: false, code: 'RATE_LIMITED', message: 'Sending messages too fast.' });
        return;
      }
      const parsed = ChatMessagePayloadSchema.safeParse(raw);
      if (!parsed.success) {
        ack?.({ ok: false, code: 'INVALID_PAYLOAD', message: parsed.error.issues[0]?.message ?? 'Invalid message.' });
        return;
      }
      const appended = rooms.appendChatMessage(room, playerId, parsed.data.text, parsed.data.gifId);
      if (!appended.ok) {
        ack?.({ ok: false, code: appended.code, message: appended.message });
        return;
      }
      io.to(roomCode).emit('room:chat', appended.message);
      ack?.({ ok: true });
    });

    socket.on('disconnect', () => {
      rooms.unbindSocket(room, playerId, socket.id);
    });
  });

  return { httpServer, io, rooms, auth, db };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  process.on('unhandledRejection', (err) => {
    console.error(
      JSON.stringify({
        event: 'unhandled_rejection',
        error: err instanceof Error ? err.message : String(err),
      })
    );
  });

  const { httpServer, io, rooms, auth, db } = await createGameServer();
  httpServer.listen(PORT, () => {
    console.log(`Lisko server listening on http://localhost:${PORT}`);
  });

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    rooms.clearAllTimers();
    await rooms.flushAllSnapshots();
    rooms.dispose();
    auth.dispose();
    await new Promise<void>((resolve) => io.close(() => resolve()));
    if (httpServer.listening) {
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    }
    await db.close();
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown());
  process.on('SIGINT', () => void shutdown());
}
