import type { ChallengeId, DeckSettings, SpecialCardId, Suit } from './cards.js';

export type TeamId = 'A' | 'B';

export interface ChallengeAward {
  playerId: string;
  challengeId: ChallengeId;
  points: number;
}

export type CardKind = 'number' | 'dragon' | 'snake' | 'special';

export interface Card {
  id: string;
  kind: CardKind;
  color?: Suit;
  value?: number; // 1..13 when kind === 'number'
  specialId?: SpecialCardId;
  isVirtual?: boolean; // Copycat / Golden Retriever / Unicorn / stolen copies
}

export type GameMode = 'classic' | 'beginner';
export type TurnTimerSeconds = 0 | 30 | 45 | 60;

export interface RoomChatMessage {
  id: string;
  senderName: string;
  text: string;
  /** GIPHY id; the client builds the image URL so no arbitrary URL is ever rendered. */
  gifId?: string;
  spectator?: boolean;
  timestamp: number;
}

export interface SpecialRulesSettings {
  guessRestriction: boolean;
  pointsForChallenges: boolean;
  battleRoyale: boolean;
  secretGuessing: boolean;
  riskIt: boolean;
  secretRisking: boolean;
  riskItLimit?: number; // 1..10, default 1
  teams: boolean;
  twister: boolean;
  untilTheBitterEnd: boolean;
  chaosRounds?: boolean; // default false (DEC-020)
}

/** One random twist per round when Chaos Rounds is on (DEC-020). */
export type ChaosTwist = 'double_points' | 'upside_down' | 'no_trump' | 'trump_storm' | 'jackpot';

/** Who may look back at played cards: nobody, finished rounds only, or the current round too. */
export type HistoryAccess = 'off' | 'finished' | 'live';

/** Host-controlled table features (DEC-019). None of them change rules or scoring. */
export interface TableOptions {
  history: HistoryAccess;
  spectators: boolean;
  botTakeover: boolean;
  stopwatch: boolean;
}

export function normalizeTableOptions(input?: Partial<TableOptions>): TableOptions {
  return { history: 'finished', spectators: true, botTakeover: true, stopwatch: true, ...(input ?? {}) };
}

export interface RoomSettings {
  mode: GameMode;
  maxPlayers: number; // 2..6
  locked: boolean;
  deck: DeckSettings;
  specialRules?: SpecialRulesSettings;
  turnTimerSeconds?: TurnTimerSeconds;
  tableOptions?: TableOptions;
}

export type GamePhase =
  | 'LOBBY'
  | 'CALLING'
  | 'PLAYING_TRICK'
  | 'AWAITING_PROMPT'
  | 'TRICK_RESOLUTION'
  | 'ROUND_SCORING'
  | 'GAME_OVER';

export type SwapMode = null | 'dragons_to_snakes' | 'snakes_to_dragons';

export interface PlayedCard {
  playerId: string;
  card: Card;
  destroyed: boolean;
  destroyedBy?: 'hedgehog' | 'crocodile';
  hiddenByAnaconda: boolean;
  /** Owner-locked: Raccoon/Copycat/Egg/Golden Egg/Golden Retriever/Unicorn entries count as special for Komodo even if resolving to numbered. */
  countsAsSpecialForKomodo: boolean;
  isReplacementRaccoon?: boolean;
  hatchedFromEgg?: boolean;
  stolenByRaccoon?: boolean;
}

export interface TrickResult {
  winnerId: string | null;
  winningCardId: string | null;
  tricksAwarded: number;
  voided: boolean;
  komodoCount?: number;
}

export type PromptType =
  | 'iguana'
  | 'chameleon'
  | 'lizard_wizard'
  | 'crocodile'
  | 'raccoon'
  | 'copycat'
  | 'golden_retriever'
  | 'unicorn';

export interface PromptCardOption {
  id: string;
  label: string;
  card?: Card;
  ownerName?: string;
}

export interface PendingPrompt {
  promptId: string;
  playerId: string;
  type: PromptType;
  title: string;
  options: PromptCardOption[];
  expiresAt: number;
  chainDepth: number;
  sourceCardId?: string;
}

export interface PublicPendingPrompt {
  promptId: string;
  playerId: string;
  type: PromptType;
  title: string;
  expiresAt: number;
  options?: PromptCardOption[]; // Only populated for the deciding player
}

export interface RoundScoreRecord {
  roundNumber: number;
  bid: number;
  tricksWon: number;
  delta: number;
  cumulative: number;
  risked?: boolean;
}

/** One play, kept compact because history is stored with every room snapshot. */
export interface HistoryPlay {
  playerId: string;
  /** 'red:12' | 'dragon' | 'snake' | a SpecialCardId */
  card: string;
  destroyed?: boolean;
  won?: boolean;
}

export interface HistoryTrick {
  plays: HistoryPlay[];
  winnerId: string | null;
  tricksAwarded: number;
}

export interface HistoryRound {
  roundNumber: number;
  trumpColor: Suit | null;
  tricks: HistoryTrick[];
}

export interface PlayerState {
  id: string;
  name: string;
  seatIndex: number;
  isHost: boolean;
  connected: boolean;
  hand: Card[];
  bid: number | null;
  tricksWon: number;
  score: number;
  roundScores: RoundScoreRecord[];
  lives?: number;
  eliminated?: boolean;
  team?: TeamId;
  riskUsed?: boolean;
  risksUsed?: number;
  riskingThisRound?: boolean;
  specialsPlayed?: number;
  exactStreak?: number;
  completedChallenges?: ChallengeId[];
  challengePoints?: number;
}

/** Table moments the client celebrates with animation and sound. */
export type TableFx =
  | 'dragon'
  | 'salamander'
  | 'komodo'
  | 'ambush'
  | 'hedgehog'
  | 'egg'
  | 'golden_egg'
  | 'blizzard'
  | 't_rex'
  | 'armadillo'
  | 'trump_storm'
  | 'special';

export interface MatchEventLogEntry {
  id: string;
  type:
    | 'ROUND_START'
    | 'BID'
    | 'CARD_PLAY'
    | 'SPECIAL'
    | 'DESTROYED'
    | 'VOIDED'
    | 'TRICK_WON'
    | 'ROUND_END'
    | 'GAME_OVER'
    | 'SYSTEM';
  message: string;
  timestamp: number;
  fx?: TableFx;
  /** Komodo: tricks awarded. */
  fxCount?: number;
}

export interface DeferredEffectItem {
  playerId: string;
  cardId: string;
  chainDepth: number;
}

export interface GameState {
  roomCode: string;
  stateVersion: number;
  phase: GamePhase;
  settings: RoomSettings;
  players: PlayerState[];
  roundNumber: number;
  roundStarterIndex: number;
  turnIndex: number;
  deck: Card[];
  trumpColor: Suit | null;
  pile: PlayedCard[];
  discardThisRound: Card[]; // Previous tricks' revealed cards for Golden Retriever
  pendingDiscardThisRound?: Card[]; // Consumed physical cards from current trick, flushed at trick end
  deferredRevealQueue?: DeferredEffectItem[]; // Surviving Anaconda-hidden specials awaiting reveal-order execution
  swapMode: SwapMode;
  snaredCardIds: Record<string, string>; // cardId -> casterPlayerId
  pendingPrompt: PendingPrompt | null;
  lastTrickResult: TrickResult | null;
  maxRounds?: number;
  suddenDeath?: boolean;
  chaosTwist?: ChaosTwist | null;
  /** Trump Storm's upcoming trumps. Server-only: players must not see what is next. */
  trumpQueue?: Suit[];
  lastChallengeAwards?: ChallengeAward[];
  eventLog: MatchEventLogEntry[];
  nextIdCounter: number;
  history?: HistoryRound[];
  startedAt?: number;
  endedAt?: number;
}

export const AVATAR_IDS = [
  'chameleon',
  'raccoon',
  'unicorn',
  'wizard',
  'squirrel',
  'trex',
  'copycat',
  'retriever',
  'iguana',
  'crocodile',
  // Friend photo avatars. Names and pictures live only in the encrypted crew vault.
  'crew_01',
  'crew_02',
  'crew_03',
  'crew_04',
  'crew_05',
  'crew_06',
  'crew_07',
  'crew_08',
  'crew_09',
  'crew_10',
  'crew_11',
  'crew_12',
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

export interface SanitizedPlayer {
  id: string;
  name: string;
  seatIndex: number;
  isHost: boolean;
  connected: boolean;
  avatarId?: AvatarId;
  handCount: number;
  bid: number | null;
  bidHidden?: boolean;
  tricksWon: number;
  score: number;
  roundScores: RoundScoreRecord[];
  lives?: number;
  eliminated?: boolean;
  team?: TeamId;
  riskUsed?: boolean;
  risksUsed?: number;
  riskingThisRound?: boolean;
  /** Sent only once the match is over: mid-round it could reveal a card hidden by Anaconda. */
  specialsPlayed?: number;
  /** The seat's player is away and a bot is acting for them. */
  botControlled?: boolean;
  exactStreak?: number;
  completedChallenges?: ChallengeId[];
  challengePoints?: number;
}

export interface SanitizedPileCard {
  playerId: string;
  hidden: boolean;
  destroyed: boolean;
  destroyedBy?: 'hedgehog' | 'crocodile';
  card: Card | null; // Null when hidden by Anaconda during trick play
  isReplacementRaccoon?: boolean;
}

export interface SanitizedGameState {
  roomCode: string;
  stateVersion: number;
  phase: GamePhase;
  settings: RoomSettings;
  players: SanitizedPlayer[];
  myId: string;
  myHand: Card[];
  legalCardIds: string[];
  forbiddenBid: number | null;
  roundNumber: number;
  roundStarterPlayerId: string | null;
  turnPlayerId: string | null;
  deckCount: number;
  totalDeckSize: number;
  minRequiredDeckSize: number;
  trumpColor: Suit | null;
  ledSuit: Suit | null;
  pile: SanitizedPileCard[];
  /** Already-revealed cards from previous tricks + visible pile cards (never includes hidden Anaconda cards). */
  playedThisRound: Card[];
  leadingCardId: string | null;
  swapMode: SwapMode;
  squirrelActive: boolean;
  hedgehogActive: boolean;
  mySnaredCardIds: string[]; // Cards YOU secretly ambushed with Crocodile
  pendingPrompt: PublicPendingPrompt | null;
  turnExpiresAt?: number | null;
  serverNow?: number;
  lastTrickResult: TrickResult | null;
  maxRounds: number;
  suddenDeath: boolean;
  chaosTwist?: ChaosTwist | null;
  teamScores?: { A: number; B: number };
  winningTeam?: 'A' | 'B' | 'TIE' | null;
  standings?: StandingEntry[];
  lastChallengeAwards: ChallengeAward[];
  eventLog: MatchEventLogEntry[];
  lastTrick?: HistoryTrick | null;
  startedAt?: number;
  endedAt?: number;
  spectators?: Array<{ id: string; name: string }>;
  isSpectator?: boolean;
}

export interface StandingEntry {
  playerId: string;
  name: string;
  score: number;
  exactBids: number;
  rank: number; // Shared rank on tie until OBS-034 verified live
}

export interface RoomCreateResponse {
  roomCode: string;
  sessionToken: string;
  playerId: string;
}

export interface RoomJoinResponse {
  roomCode: string;
  sessionToken: string;
  playerId: string;
}

export interface RoomPreviewResponse {
  roomCode: string;
  playerCount: number;
  maxPlayers: number;
  locked: boolean;
  phase: GamePhase;
  spectators?: boolean;
}

export interface AuthUser {
  id: string;
  username: string;
  avatarId?: AvatarId;
  clan?: string | null;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  avatarId?: AvatarId;
  clan?: string | null;
  games: number;
  wins: number;
  totalScore: number;
  bestScore: number;
  exactPct: number;
}

export interface ClanEntry {
  clan: string;
  members: number;
  games: number;
  wins: number;
  totalScore: number;
}

export interface RivalEntry {
  userId: string;
  username: string;
  avatarId?: AvatarId;
  games: number;
  ahead: number;
  behind: number;
}

export interface LeaderboardResponse {
  players: LeaderboardEntry[];
  clans: ClanEntry[];
  rivals: RivalEntry[];
}

export interface GifResult {
  id: string;
  title: string;
}

export interface ClientConfig {
  googleSignIn: boolean;
  gifs: boolean;
}

export type ErrorCode =
  | 'INVALID_PAYLOAD'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'ROOM_LOCKED'
  | 'MATCH_IN_PROGRESS'
  | 'FORBIDDEN_NOT_HOST'
  | 'NOT_ENOUGH_PLAYERS'
  | 'INVALID_PLAYER_COUNT'
  | 'DECK_TOO_SMALL'
  | 'INVALID_PHASE'
  | 'NOT_YOUR_TURN'
  | 'INVALID_BID'
  | 'BID_RESTRICTED'
  | 'ILLEGAL_CARD'
  | 'CARD_NOT_IN_HAND'
  | 'PROMPT_ACTIVE'
  | 'INVALID_PROMPT_CHOICE'
  | 'STALE_STATE_VERSION'
  | 'RATE_LIMITED'
  | 'UNAUTHORIZED';
