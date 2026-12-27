import { z } from 'zod';
import { FIXED_DRAGON_COUNT, FIXED_SNAKE_COUNT, MAX_RISK_IT_LIMIT, SPECIAL_CARD_IDS, SPECIAL_CARD_META } from './cards.js';
import { AVATAR_IDS } from './types.js';

export const AvatarIdSchema = z.enum(AVATAR_IDS);

export const DisplayNameSchema = z
  .string()
  .trim()
  .min(1, 'Name is required')
  .max(20, 'Name must be 20 characters or fewer');

export const UsernameSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{2,20}$/, '2–20 letters or numbers, no spaces or special characters');

export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long');

export const RegisterBodySchema = z.object({
  username: UsernameSchema,
  password: PasswordSchema,
  remember: z.boolean().optional(),
});

export const LoginBodySchema = z.object({
  username: z.string().trim().min(1, 'Username is required').max(20),
  password: z.string().min(1, 'Password is required').max(128),
  /** false: the cookie ends with the browser session. */
  remember: z.boolean().optional(),
});

export const UpdateClanBodySchema = z.object({
  clan: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9 ]{2,16}$/, 'Clan names are 2–16 letters, numbers or spaces')
    .nullable(),
});

export const UpdateAvatarBodySchema = z.object({
  avatarId: AvatarIdSchema,
});

export const RoomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{6}$/, 'Room code must be 6 letters (A–Z)');

const FixedPowerCardSchema = z.object({
  enabled: z.literal(true),
  count: z.number().int(),
});

const specialsShape = Object.fromEntries(
  SPECIAL_CARD_IDS.map((id) => [
    id,
    z.object({
      enabled: z.boolean(),
      count: z.number().int().min(0).max(SPECIAL_CARD_META[id].defaultCount),
    }),
  ])
) as Record<
  (typeof SPECIAL_CARD_IDS)[number],
  z.ZodObject<{ enabled: z.ZodBoolean; count: z.ZodNumber }>
>;

export const DeckSettingsSchema = z.object({
  dragon: FixedPowerCardSchema.extend({ count: z.literal(FIXED_DRAGON_COUNT) }),
  snake: FixedPowerCardSchema.extend({ count: z.literal(FIXED_SNAKE_COUNT) }),
  specials: z.object(specialsShape),
});

export const SpecialRulesSettingsSchema = z.object({
  guessRestriction: z.boolean(),
  pointsForChallenges: z.boolean(),
  battleRoyale: z.boolean(),
  secretGuessing: z.boolean(),
  riskIt: z.boolean(),
  secretRisking: z.boolean(),
  riskItLimit: z.number().int().min(1).max(MAX_RISK_IT_LIMIT).optional(),
  teams: z.boolean(),
  twister: z.boolean(),
  untilTheBitterEnd: z.boolean(),
  chaosRounds: z.boolean().optional(),
});

export const TableOptionsSchema = z.object({
  history: z.enum(['off', 'finished', 'live']),
  spectators: z.boolean(),
  botTakeover: z.boolean(),
  stopwatch: z.boolean(),
});

export const RoomSettingsSchema = z.object({
  mode: z.enum(['classic', 'beginner']),
  maxPlayers: z.number().int().min(2).max(6),
  locked: z.boolean(),
  deck: DeckSettingsSchema,
  specialRules: SpecialRulesSettingsSchema.optional(),
  turnTimerSeconds: z.union([z.literal(0), z.literal(30), z.literal(45), z.literal(60)]).optional(),
  tableOptions: TableOptionsSchema.optional(),
});

export const CreateRoomBodySchema = z.object({
  displayName: DisplayNameSchema.optional(),
  avatarId: AvatarIdSchema.optional(),
});

export const JoinRoomBodySchema = z.object({
  displayName: DisplayNameSchema,
  sessionToken: z.string().min(16).max(128).optional(),
  avatarId: AvatarIdSchema.optional(),
});

export const SpectateBodySchema = z.object({
  displayName: DisplayNameSchema,
});

export const SetAvatarPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  avatarId: AvatarIdSchema,
});

export const RenamePlayerPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  displayName: DisplayNameSchema,
});

export const SetTeamPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  team: z.enum(['A', 'B']),
  targetPlayerId: z.string().min(1).optional(),
});

export const SocketAuthSchema = z.object({
  roomCode: RoomCodeSchema,
  sessionToken: z.string().min(16).max(128),
});

export const UpdateSettingsPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  settings: RoomSettingsSchema,
});

export const KickPlayerPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  targetPlayerId: z.string().min(1),
});

export const SubmitBidPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  bid: z.number().int().min(0).max(100),
  expectedVersion: z.number().int().min(0),
  riskIt: z.boolean().optional(),
});

export const PlayCardPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  cardId: z.string().min(1),
  expectedVersion: z.number().int().min(0),
});

export const ResolvePromptPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  promptId: z.string().min(1),
  optionId: z.string().min(1),
});

export const RoomOnlyPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
});

export const REACTION_EMOJIS = ['🔥', '😂', '😱', '👏', '💀', '🦎'] as const;
export const QUICK_PHRASES = ['Calculated.', 'No way!', 'RIP', 'Hold my Dragon', 'Nice one!', 'Oops…'] as const;

export const ReactionPayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  emoji: z.enum([...REACTION_EMOJIS, ...QUICK_PHRASES]),
  cardId: z.string().optional(),
});

export const ChatMessagePayloadSchema = z.object({
  roomCode: RoomCodeSchema,
  text: z.string().trim().max(300, 'Message too long'),
  gifId: z.string().regex(/^[A-Za-z0-9]{1,40}$/, 'Invalid GIF').optional(),
}).refine((m) => m.text.length > 0 || m.gifId !== undefined, { message: 'Message cannot be empty' });
