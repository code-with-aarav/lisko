import {
  CHALLENGE_META,
  CHAOS_TWISTS,
  MAX_ROUNDS,
  SPECIAL_CARD_IDS,
  SPECIAL_CARD_META,
  SUITS,
  createDefaultDeckSettings,
  createDefaultSpecialRules,
  getMinRequiredDeckSize,
  getTotalDeckSize,
  normalizeSpecialRules,
  type Card,
  type ChallengeId,
  type ChaosTwist,
  type ErrorCode,
  type GameState,
  type HistoryTrick,
  type MatchEventLogEntry,
  type PlayedCard,
  type PlayerState,
  type PromptCardOption,
  type RoomSettings,
  type Suit,
  type TableFx,
  type TeamId,
} from '@lisko/shared';
import { buildDeck, pickRandomTrump } from './deck.js';
import {
  applyHedgehogPass,
  isHedgehog,
  isSafeFromHedgehog,
  isSalamander,
  resolveTrick,
} from './resolver.js';
import { shuffleWithRng, type Rng } from './rng.js';
import { computeRoundDelta, getForbiddenBid, getLegalCardIds, getRisksUsed } from './rules.js';

export type EngineResult =
  | { ok: true; state: GameState }
  | { ok: false; code: ErrorCode; message: string };

const PROMPT_TIMEOUT_MS = 30_000;
const MAX_CHAIN_DEPTH = 5;
/** Oldest rounds are dropped past this, so a long Bitter End match cannot bloat room snapshots. */
const MAX_HISTORY_TRICKS = 500;

function ok(state: GameState): EngineResult {
  return { ok: true, state };
}

function fail(code: ErrorCode, message: string): EngineResult {
  return { ok: false, code, message };
}

function nextId(state: GameState, prefix: string): string {
  state.nextIdCounter += 1;
  return `${prefix}-${state.nextIdCounter}`;
}

function recordPendingDiscard(state: GameState, card: Card): void {
  if (card.isVirtual) return;
  if (!state.pendingDiscardThisRound) state.pendingDiscardThisRound = [];
  state.pendingDiscardThisRound.push(card);
}

function addLog(
  state: GameState,
  type: MatchEventLogEntry['type'],
  message: string,
  nowMs: number,
  fx?: TableFx,
  fxCount?: number
): void {
  state.eventLog.push({
    id: nextId(state, 'log'),
    type,
    message,
    timestamp: nowMs,
    ...(fx ? { fx } : {}),
    ...(fxCount !== undefined ? { fxCount } : {}),
  });
  if (state.eventLog.length > 100) {
    state.eventLog = state.eventLog.slice(-100);
  }
}

export function createDefaultRoomSettings(): RoomSettings {
  return {
    mode: 'classic',
    maxPlayers: 6,
    locked: false,
    deck: createDefaultDeckSettings(),
    specialRules: createDefaultSpecialRules('classic'),
  };
}

export function createLobbyState(
  roomCode: string,
  host: { id: string; name: string },
  settings: RoomSettings = createDefaultRoomSettings()
): GameState {
  const rules = normalizeSpecialRules(settings.specialRules, settings.mode);
  return {
    roomCode,
    stateVersion: 1,
    phase: 'LOBBY',
    settings: structuredClone(settings),
    players: [
      {
        id: host.id,
        name: host.name,
        seatIndex: 0,
        isHost: true,
        connected: true,
        hand: [],
        bid: null,
        tricksWon: 0,
        score: 0,
        roundScores: [],
        ...(rules.teams ? { team: 'A' as const } : {}),
      },
    ],
    roundNumber: 0,
    roundStarterIndex: 0,
    turnIndex: 0,
    deck: [],
    trumpColor: null,
    pile: [],
    discardThisRound: [],
    pendingDiscardThisRound: [],
    swapMode: null,
    snaredCardIds: {},
    pendingPrompt: null,
    lastTrickResult: null,
    maxRounds: MAX_ROUNDS,
    suddenDeath: false,
    lastChallengeAwards: [],
    eventLog: [],
    nextIdCounter: 0,
  };
}

export function addPlayerToLobby(
  prev: GameState,
  player: { id: string; name: string },
  nowMs: number
): EngineResult {
  if (prev.phase !== 'LOBBY') return fail('MATCH_IN_PROGRESS', 'Match has already started.');
  if (prev.players.some((p) => p.id === player.id)) return ok(prev);
  if (prev.players.length >= prev.settings.maxPlayers) return fail('ROOM_FULL', 'Room is full.');

  const state = structuredClone(prev);
  const rules = normalizeSpecialRules(state.settings.specialRules, state.settings.mode);
  const countA = state.players.filter((p, idx) => (p.team ?? (idx % 2 === 0 ? 'A' : 'B')) === 'A').length;
  const countB = state.players.length - countA;
  state.players.push({
    id: player.id,
    name: player.name,
    seatIndex: state.players.length,
    isHost: false,
    connected: true,
    hand: [],
    bid: null,
    tricksWon: 0,
    score: 0,
    roundScores: [],
    ...(rules.teams ? { team: countA <= countB ? 'A' : 'B' } : {}),
  });
  state.stateVersion += 1;
  addLog(state, 'SYSTEM', `${player.name} joined the lobby.`, nowMs);
  return ok(state);
}

export function updateRoomSettings(
  prev: GameState,
  actorId: string,
  settings: RoomSettings
): EngineResult {
  if (prev.phase !== 'LOBBY') return fail('INVALID_PHASE', 'Settings can only be edited in the lobby.');
  const actor = prev.players.find((p) => p.id === actorId);
  if (!actor?.isHost) return fail('FORBIDDEN_NOT_HOST', 'Only the host can update settings.');

  const state = structuredClone(prev);
  const rules = normalizeSpecialRules(settings.specialRules, settings.mode);
  state.settings = {
    ...structuredClone(settings),
    mode: rules.guessRestriction && !rules.secretGuessing ? 'classic' : 'beginner',
    specialRules: rules,
  };
  state.players.forEach((p, idx) => {
    if (rules.teams) {
      if (!p.team) p.team = idx % 2 === 0 ? 'A' : 'B';
    } else {
      p.team = undefined;
    }
  });
  state.stateVersion += 1;
  return ok(state);
}

export function setPlayerTeam(
  prev: GameState,
  actorId: string,
  team: TeamId,
  targetPlayerId?: string
): EngineResult {
  if (prev.phase !== 'LOBBY') return fail('INVALID_PHASE', 'Teams can only be changed in the lobby.');
  const rules = normalizeSpecialRules(prev.settings.specialRules, prev.settings.mode);
  if (!rules.teams) return fail('INVALID_PAYLOAD', 'Teams mode is not enabled.');
  const actor = prev.players.find((p) => p.id === actorId);
  if (!actor) return fail('UNAUTHORIZED', 'Player is not in this room.');
  const targetId = targetPlayerId ?? actorId;
  if (targetId !== actorId && !actor.isHost) {
    return fail('FORBIDDEN_NOT_HOST', 'Only the host can assign another player\'s team.');
  }
  if (!prev.players.some((p) => p.id === targetId)) {
    return fail('INVALID_PAYLOAD', 'Target player not found.');
  }
  const state = structuredClone(prev);
  const target = state.players.find((p) => p.id === targetId)!;
  target.team = team;
  state.stateVersion += 1;
  return ok(state);
}

function getAliveIndices(state: GameState): number[] {
  const out: number[] = [];
  for (let i = 0; i < state.players.length; i++) {
    if (!state.players[i]!.eliminated) out.push(i);
  }
  return out;
}

function getNextAliveIndex(state: GameState, fromIdx: number): number {
  const n = state.players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (fromIdx + offset) % n;
    if (!state.players[idx]!.eliminated) return idx;
  }
  return fromIdx;
}

function awardChallenge(
  state: GameState,
  player: PlayerState,
  challengeId: ChallengeId,
  awardPoints: boolean,
  nowMs: number
): void {
  if (!player.completedChallenges) player.completedChallenges = [];
  if (player.completedChallenges.includes(challengeId)) return;
  player.completedChallenges.push(challengeId);

  const meta = CHALLENGE_META[challengeId];
  const pts = awardPoints ? meta.points : 0;
  player.score += pts;
  player.challengePoints = (player.challengePoints ?? 0) + pts;
  if (!state.lastChallengeAwards) state.lastChallengeAwards = [];
  state.lastChallengeAwards.push({ playerId: player.id, challengeId, points: pts });

  addLog(
    state,
    'SPECIAL',
    awardPoints
      ? `Challenge! ${player.name} completed ${meta.name} (+${pts} pts)!`
      : `Challenge! ${player.name} completed ${meta.name} (points disabled).`,
    nowMs
  );
}

export function startMatch(prev: GameState, actorId: string, rng: Rng, nowMs: number): EngineResult {
  if (prev.phase !== 'LOBBY' && prev.phase !== 'GAME_OVER') {
    return fail('INVALID_PHASE', 'Cannot start right now.');
  }
  const actor = prev.players.find((p) => p.id === actorId);
  if (!actor?.isHost) return fail('FORBIDDEN_NOT_HOST', 'Only the host can start the game.');
  if (prev.players.length < 2) return fail('NOT_ENOUGH_PLAYERS', 'At least 2 players are required.');

  const rules = normalizeSpecialRules(prev.settings.specialRules, prev.settings.mode);
  if (rules.teams && prev.players.length !== 4 && prev.players.length !== 6) {
    return fail('INVALID_PLAYER_COUNT', 'Teams mode requires 4 players (2v2) or 6 players (3v3).');
  }
  if (rules.teams) {
    const resolvedTeams = prev.players.map((p, i) => p.team ?? (i % 2 === 0 ? 'A' : 'B'));
    const teamA = resolvedTeams.filter((t) => t === 'A').length;
    const expected = prev.players.length / 2;
    if (teamA !== expected) {
      return fail(
        'INVALID_PLAYER_COUNT',
        `Teams must be balanced (${expected}v${expected} required; currently ${teamA} vs ${prev.players.length - teamA}).`
      );
    }
  }

  const totalDeck = getTotalDeckSize(prev.settings.deck);
  const minRequired = getMinRequiredDeckSize(prev.players.length, rules.untilTheBitterEnd);
  if (totalDeck < minRequired) {
    return fail(
      'DECK_TOO_SMALL',
      `Deck has ${totalDeck} cards, but ${prev.players.length} players need at least ${minRequired}.`
    );
  }

  const state = structuredClone(prev);
  state.settings.specialRules = rules;
  state.settings.mode = rules.guessRestriction && !rules.secretGuessing ? 'classic' : 'beginner';
  state.maxRounds = rules.untilTheBitterEnd
    ? Math.floor(totalDeck / state.players.length)
    : MAX_ROUNDS;
  state.suddenDeath = false;
  state.lastChallengeAwards = [];

  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i]!;
    p.hand = [];
    p.bid = null;
    p.tricksWon = 0;
    p.score = 0;
    p.roundScores = [];
    p.lives = rules.battleRoyale ? 3 : undefined;
    p.eliminated = false;
    p.team = rules.teams ? (p.team ?? (i % 2 === 0 ? 'A' : 'B')) : undefined;
    p.riskUsed = false;
    p.risksUsed = 0;
    p.specialsPlayed = 0;
    p.riskingThisRound = false;
    p.exactStreak = 0;
    p.completedChallenges = [];
    p.challengePoints = 0;
  }
  state.roundNumber = 0;
  state.history = [];
  state.startedAt = nowMs;
  state.endedAt = undefined;
  setupRound(state, 1, rng, nowMs);
  state.stateVersion += 1;
  return ok(state);
}

export function startNextRound(prev: GameState, rng: Rng, nowMs: number): EngineResult {
  if (prev.phase !== 'ROUND_SCORING') {
    return fail('INVALID_PHASE', 'Not waiting for next round.');
  }
  const state = structuredClone(prev);
  setupRound(state, state.roundNumber + 1, rng, nowMs);
  state.stateVersion += 1;
  return ok(state);
}

/** Draws a twist that makes sense for this round and differs from the previous one. */
function pickChaosTwist(state: GameState, cards: number, battleRoyale: boolean, rng: Rng): ChaosTwist {
  const options = (Object.keys(CHAOS_TWISTS) as ChaosTwist[]).filter((t) => {
    if (t === state.chaosTwist) return false;
    if (t === 'double_points') return !battleRoyale; // lives, not points, decide Battle Royale
    if (t === 'trump_storm') return cards >= 2;
    if (t === 'jackpot') return cards >= 3; // with fewer cards a winner could hardly guess right
    return true;
  });
  return options[rng.nextInt(options.length)]!;
}

function setupRound(state: GameState, roundNumber: number, rng: Rng, nowMs: number): void {
  const rules = normalizeSpecialRules(state.settings.specialRules, state.settings.mode);
  const deck = shuffleWithRng(buildDeck(state.settings.deck), rng);
  const aliveIndices = getAliveIndices(state);
  const aliveCount = Math.max(1, aliveIndices.length);
  const cardsPerPlayer = rules.battleRoyale
    ? Math.min(10, roundNumber, Math.floor(deck.length / aliveCount))
    : roundNumber;

  for (const p of state.players) {
    p.hand = p.eliminated ? [] : deck.splice(0, cardsPerPlayer);
    p.bid = null;
    p.tricksWon = 0;
    p.riskingThisRound = false;
  }

  const starterIndex = rules.twister
    ? (aliveIndices[0] ?? 0)
    : (aliveIndices[(roundNumber - 1) % aliveCount] ?? 0);

  state.roundNumber = roundNumber;
  state.roundStarterIndex = starterIndex;
  state.turnIndex = starterIndex;
  state.deck = deck;
  const twist = rules.chaosRounds ? pickChaosTwist(state, cardsPerPlayer, rules.battleRoyale, rng) : null;
  state.chaosTwist = twist;
  state.trumpColor = twist === 'no_trump' ? null : pickRandomTrump(rng);
  state.trumpQueue = undefined;
  if (twist === 'trump_storm') {
    state.trumpQueue = [];
    let previous = state.trumpColor;
    for (let i = 0; i < cardsPerPlayer; i++) {
      const others = SUITS.filter((s) => s !== previous);
      previous = others[rng.nextInt(others.length)]!;
      state.trumpQueue.push(previous);
    }
  }
  state.pile = [];
  state.discardThisRound = [];
  state.pendingDiscardThisRound = [];
  state.deferredRevealQueue = undefined;
  state.swapMode = null;
  state.snaredCardIds = {};
  state.pendingPrompt = null;
  state.lastTrickResult = null;
  state.lastChallengeAwards = [];
  state.history = (state.history ?? []).filter((r) => r.roundNumber !== roundNumber);
  state.history.push({ roundNumber, trumpColor: state.trumpColor, tricks: [] });
  state.phase = 'CALLING';
  addLog(
    state,
    'ROUND_START',
    `Round ${roundNumber} started (${cardsPerPlayer} card${cardsPerPlayer === 1 ? '' : 's'}). ${state.trumpColor ? `Random trump: ${state.trumpColor.toUpperCase()}.` : 'No trump.'}${twist ? ` Twist: ${CHAOS_TWISTS[twist].name}!` : ''}`,
    nowMs
  );
}

export function submitBid(
  prev: GameState,
  playerId: string,
  bid: number,
  expectedVersion: number,
  nowMs: number,
  riskIt = false
): EngineResult {
  if (expectedVersion !== prev.stateVersion) {
    return fail('STALE_STATE_VERSION', 'State updated; please retry.');
  }
  if (prev.phase !== 'CALLING') return fail('INVALID_PHASE', 'Not in guessing phase.');
  const active = prev.players[prev.turnIndex];
  if (!active || active.id !== playerId || active.eliminated) {
    return fail('NOT_YOUR_TURN', 'Not your turn to guess.');
  }
  const maxAllowedBid = active.hand.length;
  if (!Number.isInteger(bid) || bid < 0 || bid > maxAllowedBid) {
    return fail('INVALID_BID', `Guess must be between 0 and ${maxAllowedBid}.`);
  }
  const forbidden = getForbiddenBid(prev, playerId);
  if (forbidden !== null && bid === forbidden) {
    return fail('BID_RESTRICTED', `Hook rule: you cannot guess ${forbidden}.`);
  }

  const state = structuredClone(prev);
  const rules = normalizeSpecialRules(state.settings.specialRules, state.settings.mode);
  const player = state.players[state.turnIndex]!;
  player.bid = bid;

  const risksUsed = getRisksUsed(player);
  const activatedRisk = Boolean(riskIt && rules.riskIt && !rules.battleRoyale && risksUsed < rules.riskItLimit);
  if (activatedRisk) {
    player.risksUsed = risksUsed + 1;
    player.riskUsed = player.risksUsed >= rules.riskItLimit;
    player.riskingThisRound = true;
  }

  if (rules.secretGuessing) {
    addLog(state, 'BID', `${player.name} locked in a secret guess.`, nowMs);
  } else if (activatedRisk && !rules.secretRisking) {
    addLog(state, 'BID', `${player.name} guessed ${bid} and risked it (2× / −4×)!`, nowMs);
  } else {
    addLog(state, 'BID', `${player.name} guessed ${bid}.`, nowMs);
  }

  const allBid = state.players.every((p) => p.eliminated || p.bid !== null);
  if (allBid) {
    state.phase = 'PLAYING_TRICK';
    state.turnIndex = state.roundStarterIndex;
  } else {
    state.turnIndex = getNextAliveIndex(state, state.turnIndex);
  }
  state.stateVersion += 1;
  return ok(state);
}

function cardDisplayName(card: Card): string {
  if (card.kind === 'number') return `${capitalize(card.color ?? '')} ${card.value}`;
  if (card.kind === 'dragon') return 'Dragon';
  if (card.kind === 'snake') return 'Snake';
  return card.specialId ? SPECIAL_CARD_META[card.specialId].name : 'Special';
}

function capitalize(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : '';
}

function isAnacondaHiddenActive(pile: readonly PlayedCard[]): boolean {
  return pile.some((e) => !e.destroyed && e.card.kind === 'special' && e.card.specialId === 'anaconda');
}

function isDestroyedByPriorHedgehog(pile: readonly PlayedCard[], card: Card): boolean {
  const activeHedgehog = pile.some(
    (e) => !e.destroyed && !e.hiddenByAnaconda && isHedgehog(e.card)
  );
  return activeHedgehog && !isSafeFromHedgehog(card);
}

export function playCard(
  prev: GameState,
  playerId: string,
  cardId: string,
  expectedVersion: number,
  rng: Rng,
  nowMs: number
): EngineResult {
  if (expectedVersion !== prev.stateVersion) {
    return fail('STALE_STATE_VERSION', 'State updated; please retry.');
  }
  if (prev.phase === 'AWAITING_PROMPT') {
    return fail('PROMPT_ACTIVE', 'Waiting for a special card choice.');
  }
  if (prev.phase !== 'PLAYING_TRICK') return fail('INVALID_PHASE', 'Not in trick play phase.');

  const active = prev.players[prev.turnIndex];
  if (!active || active.id !== playerId) return fail('NOT_YOUR_TURN', 'Not your turn to play.');
  if (!active.hand.some((c) => c.id === cardId)) {
    return fail('CARD_NOT_IN_HAND', 'Card is not in your hand.');
  }
  const legal = getLegalCardIds(prev, playerId);
  if (!legal.includes(cardId)) {
    return fail('ILLEGAL_CARD', 'You must follow the led suit or active Squirrel rule.');
  }

  const state = structuredClone(prev);
  const playerIdx = state.turnIndex;
  const player = state.players[playerIdx]!;
  const cardIdx = player.hand.findIndex((c) => c.id === cardId);
  const [card] = player.hand.splice(cardIdx, 1);
  if (card!.kind === 'special') player.specialsPlayed = (player.specialsPlayed ?? 0) + 1;

  resolvePlayedCardIntoPile(state, playerIdx, card!, false, false, false, 0, rng, nowMs);
  if (state.pendingPrompt === null) {
    advanceAfterPlay(state, playerIdx, rng, nowMs);
  }

  state.stateVersion += 1;
  return ok(state);
}

function resolvePlayedCardIntoPile(
  state: GameState,
  playerIdx: number,
  card: Card,
  fromSpecialOrigin: boolean,
  hatchedFromEgg: boolean,
  stolenByRaccoon: boolean,
  chainDepth: number,
  rng: Rng,
  nowMs: number,
  replaceCardId?: string,
  fromReveal = false
): void {
  const player = state.players[playerIdx]!;
  const hiddenByAnaconda = !fromReveal && isAnacondaHiddenActive(state.pile);

  if (hiddenByAnaconda) {
    // Defer croc snare, hedgehog pass, logs, and special effects until trick reveal.
    const hiddenEntry: PlayedCard = {
      playerId: player.id,
      card,
      destroyed: false,
      hiddenByAnaconda: true,
      countsAsSpecialForKomodo: fromSpecialOrigin || card.kind !== 'number',
      ...(hatchedFromEgg ? { hatchedFromEgg: true } : {}),
      ...(stolenByRaccoon ? { stolenByRaccoon: true } : {}),
    };
    state.pile.push(hiddenEntry);
    addLog(state, 'CARD_PLAY', `${player.name} played a hidden card under Anaconda.`, nowMs);
    return;
  }

  const snared = Boolean(state.snaredCardIds[card.id]);
  if (snared) delete state.snaredCardIds[card.id];

  const destroyedByHedgehog = isDestroyedByPriorHedgehog(state.pile, card);
  const destroyed = snared || destroyedByHedgehog;
  const destroyedBy = snared ? 'crocodile' : destroyedByHedgehog ? 'hedgehog' : undefined;

  const entry: PlayedCard = {
    playerId: player.id,
    card,
    destroyed,
    ...(destroyedBy ? { destroyedBy } : {}),
    hiddenByAnaconda: false,
    countsAsSpecialForKomodo: fromSpecialOrigin || card.kind !== 'number',
    ...(hatchedFromEgg ? { hatchedFromEgg: true } : {}),
    ...(stolenByRaccoon ? { stolenByRaccoon: true } : {}),
  };

  if (replaceCardId) {
    const idx = state.pile.findIndex((e) => e.card.id === replaceCardId);
    if (idx !== -1) {
      const old = state.pile[idx]!;
      recordPendingDiscard(state, old.card);
      state.pile[idx] = entry;
    } else {
      state.pile.push(entry);
    }
  } else {
    state.pile.push(entry);
  }

  if (snared) {
    addLog(state, 'DESTROYED', `${player.name}'s ${cardDisplayName(card)} was ambushed by Crocodile!`, nowMs, 'ambush');
  } else if (destroyedByHedgehog) {
    addLog(state, 'DESTROYED', `${player.name}'s ${cardDisplayName(card)} was destroyed by Hedgehog!`, nowMs, 'hedgehog');
  } else {
    const fx = card.kind === 'dragon' ? 'dragon' : card.kind === 'special' ? 'special' : undefined;
    addLog(state, 'CARD_PLAY', `${player.name} played ${cardDisplayName(card)}.`, nowMs, fx);
  }

  if (destroyed || card.kind !== 'special' || !card.specialId) return;
  if (chainDepth >= MAX_CHAIN_DEPTH) {
    addLog(state, 'SPECIAL', `Chain depth limit (${MAX_CHAIN_DEPTH}) reached — ${cardDisplayName(card)} stopped chaining.`, nowMs);
    return;
  }

  triggerSpecialEffect(state, playerIdx, entry, chainDepth, rng, nowMs, fromReveal);
}

function triggerSpecialEffect(
  state: GameState,
  playerIdx: number,
  entry: PlayedCard,
  chainDepth: number,
  rng: Rng,
  nowMs: number,
  fromReveal = false
): void {
  const player = state.players[playerIdx]!;
  const sp = entry.card.specialId!;

  switch (sp) {
    case 'salamander':
    case 'komodo_dragon':
    case 'anaconda':
    case 'hedgehog':
    case 'squirrel':
      // Handled passively by resolver / legality / hide flags.
      return;

    case 'armadillo': {
      const alive = state.players.filter((p) => !p.eliminated);
      const drawCount = Math.min(2, Math.floor(state.deck.length / Math.max(1, alive.length)));
      if (drawCount === 0) {
        addLog(state, 'SPECIAL', `Armadillo played, but deck has fewer than ${alive.length} cards left (0 drawn).`, nowMs);
        return;
      }
      for (const p of alive) {
        p.hand.push(...state.deck.splice(0, drawCount));
      }
      addLog(state, 'SPECIAL', `Armadillo! Every player drew ${drawCount} card${drawCount === 1 ? '' : 's'}.`, nowMs, 'armadillo');
      return;
    }

    case 't_rex': {
      const count = player.hand.length;
      if (count === 0) return;
      state.deck = shuffleWithRng([...state.deck, ...player.hand], rng);
      player.hand = state.deck.splice(0, count);
      addLog(state, 'SPECIAL', `T-Rex! ${player.name} shuffled their hand into the deck and redrew ${player.hand.length} cards.`, nowMs, 't_rex');
      return;
    }

    case 'blizzard': {
      const alive = state.players.filter((p) => !p.eliminated);
      const sizes = alive.map((p) => p.hand.length);
      const pool = shuffleWithRng(alive.flatMap((p) => p.hand), rng);
      for (let i = 0; i < alive.length; i++) {
        alive[i]!.hand = pool.splice(0, sizes[i]!);
      }
      addLog(state, 'SPECIAL', 'Blizzard! All players shuffled hands and redrew.', nowMs, 'blizzard');
      return;
    }

    case 'egg': {
      if (state.deck.length === 0) {
        addLog(state, 'SPECIAL', 'Egg cracked empty — deck is out of cards.', nowMs);
        return;
      }
      const idx = rng.nextInt(state.deck.length);
      const [drawn] = state.deck.splice(idx, 1);
      addLog(state, 'SPECIAL', `${player.name}'s Egg hatched into ${cardDisplayName(drawn!)}!`, nowMs, 'egg');
      resolvePlayedCardIntoPile(state, playerIdx, drawn!, true, true, false, chainDepth + 1, rng, nowMs, entry.card.id, fromReveal);
      return;
    }

    case 'golden_egg': {
      const specialIndices = state.deck
        .map((c, i) => (c.kind === 'special' ? i : -1))
        .filter((i) => i >= 0);
      if (specialIndices.length === 0) {
        addLog(state, 'SPECIAL', 'Golden Egg found no special cards left in the deck.', nowMs);
        return;
      }
      const chosenIdx = specialIndices[rng.nextInt(specialIndices.length)]!;
      const [drawn] = state.deck.splice(chosenIdx, 1);
      addLog(state, 'SPECIAL', `${player.name}'s Golden Egg hatched into ${cardDisplayName(drawn!)}!`, nowMs, 'golden_egg');
      resolvePlayedCardIntoPile(state, playerIdx, drawn!, true, true, false, chainDepth + 1, rng, nowMs, entry.card.id, fromReveal);
      return;
    }

    case 'iguana': {
      const options: PromptCardOption[] = [{ id: '+1', label: 'Increase guess (+1)' }];
      if ((player.bid ?? 0) > 0) {
        options.push({ id: '-1', label: 'Decrease guess (-1)' });
      }
      setPrompt(state, player.id, 'iguana', 'Iguana: Adjust your guess', options, chainDepth, nowMs);
      return;
    }

    case 'chameleon': {
      const options: PromptCardOption[] = SUITS.map((s) => ({
        id: s,
        label: capitalize(s),
      }));
      setPrompt(state, player.id, 'chameleon', 'Chameleon: Pick new trump color', options, chainDepth, nowMs);
      return;
    }

    case 'lizard_wizard': {
      setPrompt(
        state,
        player.id,
        'lizard_wizard',
        'Lizard Wizard: Transform for this round',
        [
          { id: 'dragons_to_snakes', label: 'Turn Dragons into Snakes' },
          { id: 'snakes_to_dragons', label: 'Turn Snakes into Dragons' },
        ],
        chainDepth,
        nowMs
      );
      return;
    }

    case 'crocodile': {
      const candidates: PromptCardOption[] = [];
      for (const opp of state.players) {
        if (opp.id === player.id) continue;
        for (const c of opp.hand) {
          if (state.snaredCardIds[c.id]) continue;
          candidates.push({
            id: c.id,
            label: `${cardDisplayName(c)} (${opp.name})`,
            card: c,
            ownerName: opp.name,
          });
        }
      }
      if (candidates.length === 0) {
        addLog(state, 'SPECIAL', 'Crocodile found no opponent cards to ambush.', nowMs);
        return;
      }
      const picked = shuffleWithRng(candidates, rng).slice(0, 3);
      setPrompt(state, player.id, 'crocodile', 'Crocodile: Secretly ambush 1 card', picked, chainDepth, nowMs);
      return;
    }

    case 'raccoon': {
      const blockAnaconda = state.deferredRevealQueue === undefined && isAnacondaHiddenActive(state.pile);
      const stealable = state.pile.filter(
        (e) =>
          e.card.id !== entry.card.id &&
          e.playerId !== player.id &&
          !e.hiddenByAnaconda &&
          !e.isReplacementRaccoon &&
          !(blockAnaconda && e.card.specialId === 'anaconda')
      );
      if (stealable.length === 0) {
        addLog(state, 'SPECIAL', 'Raccoon had no card on the pile to steal.', nowMs);
        return;
      }
      const options: PromptCardOption[] = stealable.map((e) => {
        const owner = state.players.find((p) => p.id === e.playerId);
        return {
          id: e.card.id,
          label: `${cardDisplayName(e.card)} (${owner?.name ?? 'Player'})`,
          card: e.card,
          ownerName: owner?.name,
        };
      });
      setPrompt(state, player.id, 'raccoon', 'Raccoon: Steal a card from the pile', options, chainDepth, nowMs, entry.card.id);
      return;
    }

    case 'copycat': {
      if (player.hand.length === 0) {
        addLog(state, 'SPECIAL', 'Copycat had no cards left in hand to copy.', nowMs);
        return;
      }
      const picked = shuffleWithRng(player.hand, rng).slice(0, 3);
      const options: PromptCardOption[] = picked.map((c) => ({
        id: c.id,
        label: cardDisplayName(c),
        card: c,
      }));
      setPrompt(state, player.id, 'copycat', 'Copycat: Play a copy from your hand', options, chainDepth, nowMs, entry.card.id);
      return;
    }

    case 'golden_retriever': {
      if (state.discardThisRound.length === 0) {
        addLog(state, 'SPECIAL', 'Golden Retriever found no cards from earlier tricks.', nowMs);
        return;
      }
      const picked = shuffleWithRng(state.discardThisRound, rng).slice(0, 3);
      const options: PromptCardOption[] = picked.map((c) => ({
        id: c.id,
        label: cardDisplayName(c),
        card: c,
      }));
      setPrompt(state, player.id, 'golden_retriever', 'Golden Retriever: Rescue a past card', options, chainDepth, nowMs, entry.card.id);
      return;
    }

    case 'unicorn': {
      const pool = SPECIAL_CARD_IDS.filter((id) => id !== 'unicorn');
      const picked = shuffleWithRng(pool, rng).slice(0, 3);
      const options: PromptCardOption[] = picked.map((id) => ({
        id,
        label: SPECIAL_CARD_META[id].name,
        card: { id: `wish-${id}`, kind: 'special', specialId: id, isVirtual: true },
      }));
      setPrompt(state, player.id, 'unicorn', 'Unicorn: Wish for 1 special card', options, chainDepth, nowMs, entry.card.id);
      return;
    }
  }
}

function setPrompt(
  state: GameState,
  playerId: string,
  type: NonNullable<GameState['pendingPrompt']>['type'],
  title: string,
  options: PromptCardOption[],
  chainDepth: number,
  nowMs: number,
  sourceCardId?: string
): void {
  state.phase = 'AWAITING_PROMPT';
  state.pendingPrompt = {
    promptId: nextId(state, 'prompt'),
    playerId,
    type,
    title,
    options,
    expiresAt: nowMs + PROMPT_TIMEOUT_MS,
    chainDepth,
    ...(sourceCardId ? { sourceCardId } : {}),
  };
}

export function resolvePrompt(
  prev: GameState,
  playerId: string,
  promptId: string,
  optionId: string,
  rng: Rng,
  nowMs: number
): EngineResult {
  if (prev.phase !== 'AWAITING_PROMPT' || !prev.pendingPrompt) {
    return fail('INVALID_PHASE', 'No active prompt.');
  }
  if (prev.pendingPrompt.playerId !== playerId || prev.pendingPrompt.promptId !== promptId) {
    return fail('INVALID_PROMPT_CHOICE', 'Not authorized to answer this prompt.');
  }
  const chosen = prev.pendingPrompt.options.find((o) => o.id === optionId);
  if (!chosen) return fail('INVALID_PROMPT_CHOICE', 'Invalid choice option.');

  const state = structuredClone(prev);
  const prompt = state.pendingPrompt!;
  state.pendingPrompt = null;
  state.phase = 'PLAYING_TRICK';

  const playerIdx = state.players.findIndex((p) => p.id === playerId);
  const player = state.players[playerIdx]!;

  switch (prompt.type) {
    case 'iguana': {
      const delta = optionId === '+1' ? 1 : -1;
      player.bid = Math.max(0, (player.bid ?? 0) + delta);
      addLog(state, 'SPECIAL', `${player.name}'s Iguana changed their guess to ${player.bid}.`, nowMs);
      break;
    }
    case 'chameleon': {
      state.trumpColor = optionId as Suit;
      addLog(state, 'SPECIAL', `${player.name}'s Chameleon set trump to ${capitalize(optionId)}!`, nowMs);
      break;
    }
    case 'lizard_wizard': {
      state.swapMode = optionId as 'dragons_to_snakes' | 'snakes_to_dragons';
      const msg =
        optionId === 'dragons_to_snakes'
          ? 'Dragons turned into Snakes (Komodo immune)!'
          : 'Snakes turned into Dragons!';
      addLog(state, 'SPECIAL', `${player.name}'s Lizard Wizard: ${msg}`, nowMs);
      break;
    }
    case 'crocodile': {
      state.snaredCardIds[optionId] = player.id;
      addLog(state, 'SPECIAL', `${player.name} secretly ambushed a card with Crocodile.`, nowMs);
      break;
    }
    case 'raccoon': {
      const victimIdx = state.pile.findIndex((e) => e.card.id === optionId);
      if (victimIdx !== -1) {
        const victimEntry = state.pile[victimIdx]!;
        if (
          victimEntry.card.specialId === 'anaconda' &&
          state.deferredRevealQueue === undefined &&
          isAnacondaHiddenActive(state.pile)
        ) {
          return fail('INVALID_PROMPT_CHOICE', 'Cannot steal an active Anaconda.');
        }
        const stolenCard = victimEntry.card;
        const sourceId = prompt.sourceCardId ?? state.pile[state.pile.length - 1]?.card.id;
        const raccoonIdx = sourceId ? state.pile.findIndex((e) => e.card.id === sourceId) : -1;
        const raccoonCard = raccoonIdx !== -1 ? state.pile[raccoonIdx]!.card : null;
        if (raccoonCard) {
          recordPendingDiscard(state, stolenCard);
          state.pile[victimIdx] = {
            playerId: victimEntry.playerId,
            // Unique id: sharing the thief's Raccoon id made the stolen card overwrite this slot.
            card: { ...raccoonCard, id: nextId(state, 'swapped'), isVirtual: true },
            destroyed: false,
            hiddenByAnaconda: false,
            countsAsSpecialForKomodo: true,
            isReplacementRaccoon: true,
          };
          addLog(state, 'SPECIAL', `${player.name}'s Raccoon stole ${cardDisplayName(stolenCard)}!`, nowMs);
          resolvePlayedCardIntoPile(
            state,
            playerIdx,
            { ...stolenCard, id: nextId(state, 'stolen'), isVirtual: true },
            true,
            Boolean(victimEntry.hatchedFromEgg),
            true,
            prompt.chainDepth + 1,
            rng,
            nowMs,
            raccoonCard.id,
            state.deferredRevealQueue !== undefined
          );
        }
      }
      break;
    }
    case 'copycat':
    case 'golden_retriever':
    case 'unicorn': {
      const template = chosen.card;
      if (template) {
        const sourceId = prompt.sourceCardId ?? state.pile[state.pile.length - 1]?.card.id;
        const copyCard: Card = {
          ...template,
          id: nextId(state, 'copy'),
          isVirtual: true,
        };
        addLog(state, 'SPECIAL', `${player.name} played ${cardDisplayName(copyCard)} via ${SPECIAL_CARD_META[prompt.type].name}!`, nowMs);
        resolvePlayedCardIntoPile(
          state,
          playerIdx,
          copyCard,
          true,
          false,
          false,
          prompt.chainDepth + 1,
          rng,
          nowMs,
          sourceId,
          state.deferredRevealQueue !== undefined
        );
      }
      break;
    }
  }

  // If the resolved card opened a chained prompt, stay in AWAITING_PROMPT.
  if (state.pendingPrompt === null) {
    if (state.deferredRevealQueue !== undefined) {
      drainDeferredRevealQueue(state, rng, nowMs);
    } else {
      advanceAfterPlay(state, playerIdx, rng, nowMs);
    }
  }
  state.stateVersion += 1;
  return ok(state);
}

/** Deterministic safe timeout auto-resolution so a disconnected player never stalls the table. */
export function resolvePromptTimeout(prev: GameState, rng: Rng, nowMs: number): EngineResult {
  if (prev.phase !== 'AWAITING_PROMPT' || !prev.pendingPrompt) return ok(prev);
  const first = prev.pendingPrompt.options[0];
  if (!first) return fail('INVALID_PROMPT_CHOICE', 'Prompt has no options.');
  return resolvePrompt(prev, prev.pendingPrompt.playerId, prev.pendingPrompt.promptId, first.id, rng, nowMs);
}

function drainDeferredRevealQueue(state: GameState, rng: Rng, nowMs: number): void {
  while (state.deferredRevealQueue && state.deferredRevealQueue.length > 0) {
    const item = state.deferredRevealQueue.shift()!;
    const pIdx = state.players.findIndex((p) => p.id === item.playerId);
    const entry = state.pile.find((e) => e.card.id === item.cardId);
    if (pIdx === -1 || !entry || entry.destroyed || entry.card.kind !== 'special' || !entry.card.specialId) {
      continue;
    }
    if (item.chainDepth >= MAX_CHAIN_DEPTH) {
      addLog(state, 'SPECIAL', `Chain depth limit (${MAX_CHAIN_DEPTH}) reached — ${cardDisplayName(entry.card)} stopped chaining.`, nowMs);
      continue;
    }
    triggerSpecialEffect(state, pIdx, entry, item.chainDepth, rng, nowMs, true);
    if (state.pendingPrompt !== null) return;
  }
  state.deferredRevealQueue = undefined;
  finalizeTrick(state, nowMs);
}

function finalizeTrick(state: GameState, nowMs: number): void {
  const rules = normalizeSpecialRules(state.settings.specialRules, state.settings.mode);
  const result = resolveTrick(state.pile, state.trumpColor, state.swapMode, state.chaosTwist === 'upside_down');
  const jackpot =
    state.chaosTwist === 'jackpot' && Boolean(result.winnerId) && state.players.every((p) => p.eliminated || p.hand.length === 0);
  if (jackpot) result.tricksAwarded += 1;
  state.lastTrickResult = result;
  state.phase = 'TRICK_RESOLUTION';

  if (result.voided) {
    const bySalamander = state.pile.some((e) => !e.destroyed && isSalamander(e.card));
    addLog(
      state,
      'VOIDED',
      bySalamander
        ? 'Salamander voided the pile — nobody wins this trick!'
        : 'Every card was destroyed — nobody wins this trick!',
      nowMs,
      bySalamander ? 'salamander' : undefined
    );
  } else if (result.winnerId) {
    const winner = state.players.find((p) => p.id === result.winnerId);
    const winningEntry = state.pile.find((e) => e.card.id === result.winningCardId);
    if (winner) {
      winner.tricksWon += result.tricksAwarded;
      const via = [result.komodoCount && 'Komodo', jackpot && 'Jackpot'].filter(Boolean).join(' and ');
      const extra = result.tricksAwarded > 1 ? ` (+${result.tricksAwarded} total via ${via}!)` : '';
      addLog(state, 'TRICK_WON', `${winner.name} won the trick${extra}.`, nowMs, result.komodoCount ? 'komodo' : undefined, result.komodoCount);

      // Trick-level Room Challenges
      // Highlander rewards winning with a 1 against the odds, which Upside Down makes the best card.
      if (state.chaosTwist !== 'upside_down' && winningEntry?.card.kind === 'number' && winningEntry.card.value === 1) {
        awardChallenge(state, winner, 'highlander', rules.pointsForChallenges, nowMs);
      }
      if (winningEntry?.stolenByRaccoon && winningEntry?.hatchedFromEgg) {
        awardChallenge(state, winner, 'kidnapper', rules.pointsForChallenges, nowMs);
      }
    }
  }
}

function advanceAfterPlay(state: GameState, lastPlayerIdx: number, rng: Rng, nowMs: number): void {
  const aliveCount = getAliveIndices(state).length;
  if (state.pile.length >= aliveCount) {
    const hiddenEntries = state.pile.filter((e) => e.hiddenByAnaconda);
    if (hiddenEntries.length > 0) {
      // 1. Reveal hidden entries in play order and resolve any Crocodile snares now.
      for (const entry of state.pile) {
        if (!entry.hiddenByAnaconda) continue;
        entry.hiddenByAnaconda = false;
        const owner = state.players.find((p) => p.id === entry.playerId);
        addLog(state, 'CARD_PLAY', `${owner?.name ?? 'Player'}'s hidden card was revealed: ${cardDisplayName(entry.card)}.`, nowMs);
        if (state.snaredCardIds[entry.card.id]) {
          delete state.snaredCardIds[entry.card.id];
          entry.destroyed = true;
          entry.destroyedBy = 'crocodile';
          addLog(state, 'DESTROYED', `${owner?.name ?? 'Player'}'s ${cardDisplayName(entry.card)} was ambushed by Crocodile!`, nowMs, 'ambush');
        }
      }
      // 2. Run Hedgehog destruction pass sequentially across the revealed pile.
      const prevDestroyed = state.pile.map((e) => e.destroyed);
      state.pile = applyHedgehogPass(state.pile);
      for (let i = 0; i < state.pile.length; i++) {
        if (!prevDestroyed[i] && state.pile[i]!.destroyed) {
          const entry = state.pile[i]!;
          const owner = state.players.find((p) => p.id === entry.playerId);
          addLog(state, 'DESTROYED', `${owner?.name ?? 'Player'}'s ${cardDisplayName(entry.card)} was destroyed by Hedgehog!`, nowMs, 'hedgehog');
        }
      }
      // 3. Queue surviving revealed specials in play order, then resolveTrick once drained.
      state.deferredRevealQueue = hiddenEntries
        .map((orig) => state.pile.find((e) => e.card.id === orig.card.id))
        .filter((e): e is PlayedCard => Boolean(e && !e.destroyed && e.card.kind === 'special' && e.card.specialId))
        .map((e) => ({ playerId: e.playerId, cardId: e.card.id, chainDepth: 0 }));
      drainDeferredRevealQueue(state, rng, nowMs);
      return;
    }

    state.pile = applyHedgehogPass(state.pile);
    finalizeTrick(state, nowMs);
    return;
  }
  state.turnIndex = getNextAliveIndex(state, lastPlayerIdx);
}

/** Completes the brief TRICK_RESOLUTION hold, clears the pile, and advances trick or round. */
export function completeTrickHold(prev: GameState, nowMs: number): EngineResult {
  if (prev.phase !== 'TRICK_RESOLUTION') return ok(prev);
  const state = structuredClone(prev);
  const rules = normalizeSpecialRules(state.settings.specialRules, state.settings.mode);

  const originalLeaderId = state.pile[0]?.playerId;
  const result = state.lastTrickResult;

  // Track revealed cards (plus consumed physical specials) from completed trick for Golden Retriever.
  if (state.pendingDiscardThisRound?.length) {
    state.discardThisRound.push(...state.pendingDiscardThisRound);
    state.pendingDiscardThisRound = [];
  }
  for (const e of state.pile) {
    if (!e.card.isVirtual) {
      state.discardThisRound.push(e.card);
    }
  }
  recordTrickHistory(state);
  state.pile = [];
  state.deferredRevealQueue = undefined;

  if (result && !result.voided && result.winnerId) {
    const winnerIdx = state.players.findIndex((p) => p.id === result.winnerId);
    if (rules.twister && winnerIdx > 0) {
      const starterId = state.players[state.roundStarterIndex]?.id;
      const [winnerPlayer] = state.players.splice(winnerIdx, 1);
      state.players.unshift(winnerPlayer!);
      state.players.forEach((p, idx) => {
        p.seatIndex = idx;
      });
      state.roundStarterIndex = Math.max(0, state.players.findIndex((p) => p.id === starterId));
      state.turnIndex = 0;
    } else {
      state.turnIndex = winnerIdx !== -1 ? winnerIdx : 0;
    }
  } else {
    // Owner-locked: original trick leader retains lead after Salamander void.
    const origIdx = state.players.findIndex((p) => p.id === originalLeaderId && !p.eliminated);
    state.turnIndex = origIdx !== -1 ? origIdx : state.roundStarterIndex;
  }

  // Round ends strictly when ALL alive players' hands are empty (handles Armadillo extensions).
  const alivePlayers = state.players.filter((p) => !p.eliminated);
  const roundOver = alivePlayers.every((p) => p.hand.length === 0);
  if (roundOver) {
    const exactPlayers: PlayerState[] = [];
    const newlyEliminated: PlayerState[] = [];

    for (const p of alivePlayers) {
      const bid = p.bid ?? 0;
      const exact = bid === p.tricksWon;
      if (exact) exactPlayers.push(p);

      // Risk it! multiplies ONLY base round delta (never Room Challenge bonuses).
      const baseDelta =
        computeRoundDelta(bid, p.tricksWon, Boolean(p.riskingThisRound)) * (state.chaosTwist === 'double_points' ? 2 : 1);
      p.score += baseDelta;
      p.roundScores.push({
        roundNumber: state.roundNumber,
        bid,
        tricksWon: p.tricksWon,
        delta: baseDelta,
        cumulative: p.score,
        ...(p.riskingThisRound ? { risked: true } : {}),
      });

      p.exactStreak = exact ? (p.exactStreak ?? 0) + 1 : 0;

      if (exact && bid >= 5) {
        awardChallenge(state, p, 'balls_of_steel', rules.pointsForChallenges, nowMs);
      }
      if (p.exactStreak >= 5) {
        awardChallenge(state, p, 'relentless', rules.pointsForChallenges, nowMs);
      }

      if (rules.battleRoyale && !exact) {
        p.lives = (p.lives ?? 3) - 1;
        if (p.lives <= 0) newlyEliminated.push(p);
      }
    }

    if (alivePlayers.length >= 3 && exactPlayers.length === 1) {
      awardChallenge(state, exactPlayers[0]!, 'saboteur', rules.pointsForChallenges, nowMs);
    }

    // Keep roundScores.cumulative synced with any challenge points awarded at end of round.
    for (const award of state.lastChallengeAwards ?? []) {
      const p = state.players.find((pl) => pl.id === award.playerId);
      const last = p?.roundScores[p.roundScores.length - 1];
      if (p && last) last.cumulative = p.score;
    }

    if (rules.battleRoyale) {
      const remaining = alivePlayers.filter((p) => (p.lives ?? 0) > 0);
      if (remaining.length === 0) {
        // Sudden Death: revive all players eliminated this round to 1 life.
        for (const p of newlyEliminated) {
          p.lives = 1;
          p.eliminated = false;
        }
        state.suddenDeath = true;
        state.phase = 'ROUND_SCORING';
        addLog(state, 'ROUND_END', 'Sudden Death! Eliminated players revived with 1 life.', nowMs);
      } else {
        for (const p of newlyEliminated) {
          p.eliminated = true;
          p.hand = [];
          addLog(state, 'SYSTEM', `${p.name} lost their final life and is eliminated!`, nowMs);
        }
        if (remaining.length === 1) {
          state.phase = 'GAME_OVER';
          addLog(state, 'GAME_OVER', `${remaining[0]!.name} is the last player standing!`, nowMs);
        } else {
          state.phase = 'ROUND_SCORING';
          addLog(state, 'ROUND_END', `Round ${state.roundNumber} scored.`, nowMs);
        }
      }
    } else {
      const maxRounds = state.maxRounds ?? MAX_ROUNDS;
      if (state.roundNumber >= maxRounds) {
        state.phase = 'GAME_OVER';
        addLog(state, 'GAME_OVER', 'Final round complete! Check the podium.', nowMs);
      } else {
        state.phase = 'ROUND_SCORING';
        addLog(state, 'ROUND_END', `Round ${state.roundNumber} scored.`, nowMs);
      }
    }
    if (state.phase === 'GAME_OVER') state.endedAt = nowMs;
  } else {
    state.phase = 'PLAYING_TRICK';
    if (state.chaosTwist === 'trump_storm' && state.trumpQueue?.length) {
      const next = state.trumpQueue.shift()!;
      state.trumpQueue.push(next); // Armadillo can add tricks, so the storm loops
      if (next !== state.trumpColor) {
        state.trumpColor = next;
        addLog(state, 'SYSTEM', `Trump Storm! Trump is now ${next.toUpperCase()}.`, nowMs, 'trump_storm');
      }
    }
  }

  state.stateVersion += 1;
  return ok(state);
}

function historyCardCode(card: Card): string {
  if (card.kind === 'number') return `${card.color}:${card.value}`;
  return card.kind === 'special' ? (card.specialId ?? 'special') : card.kind;
}

function recordTrickHistory(state: GameState): void {
  const round = state.history?.find((r) => r.roundNumber === state.roundNumber);
  if (!round) return;
  const result = state.lastTrickResult;
  const trick: HistoryTrick = {
    plays: state.pile.map((e) => ({
      playerId: e.playerId,
      card: historyCardCode(e.card),
      ...(e.destroyed ? { destroyed: true } : {}),
      ...(result?.winningCardId === e.card.id ? { won: true } : {}),
    })),
    winnerId: result?.winnerId ?? null,
    tricksAwarded: result?.tricksAwarded ?? 0,
  };
  round.tricks.push(trick);
  const count = () => state.history!.reduce((n, r) => n + r.tricks.length, 0);
  while (state.history!.length > 1 && count() > MAX_HISTORY_TRICKS) state.history!.shift();
}

/** Undoes what the unfinished round already awarded, so replaying it cannot pay out twice. */
function rollBackRound(state: GameState): void {
  for (const award of state.lastChallengeAwards ?? []) {
    const p = state.players.find((pl) => pl.id === award.playerId);
    if (!p) continue;
    p.score -= award.points;
    p.challengePoints = (p.challengePoints ?? 0) - award.points;
    p.completedChallenges = p.completedChallenges?.filter((id) => id !== award.challengeId);
  }
  for (const p of state.players) {
    if (!p.riskingThisRound) continue;
    p.risksUsed = Math.max(0, getRisksUsed(p) - 1);
    p.riskUsed = false;
  }
}

/**
 * Host removes a player (DEC-019). Mid-round the round is dealt again without them; scores from
 * finished rounds stand. With one player left the room returns to the lobby.
 */
export function removePlayer(
  prev: GameState,
  actorId: string,
  targetId: string,
  rng: Rng,
  nowMs: number
): EngineResult {
  const actor = prev.players.find((p) => p.id === actorId);
  if (!actor?.isHost) return fail('FORBIDDEN_NOT_HOST', 'Only the host can kick players.');
  if (actorId === targetId) return fail('INVALID_PAYLOAD', 'Cannot kick yourself.');
  const target = prev.players.find((p) => p.id === targetId);
  if (!target) return fail('INVALID_PAYLOAD', 'Player not found.');

  const rules = normalizeSpecialRules(prev.settings.specialRules, prev.settings.mode);
  const inMatch = prev.phase !== 'LOBBY' && prev.phase !== 'GAME_OVER';
  if (inMatch && rules.teams) {
    return fail('INVALID_PHASE', 'Teams must stay even, so players cannot be kicked during a Teams match.');
  }

  const state = structuredClone(prev);
  const turnId = state.players[state.turnIndex]?.id;
  const starterId = state.players[state.roundStarterIndex]?.id;
  // An eliminated player holds no cards, so the round goes on without them.
  const redeal = inMatch && state.phase !== 'ROUND_SCORING' && !target.eliminated;
  if (redeal) rollBackRound(state);
  state.players = state.players.filter((p) => p.id !== targetId);
  state.players.forEach((p, idx) => {
    p.seatIndex = idx;
  });
  state.lastChallengeAwards = (state.lastChallengeAwards ?? []).filter((a) => a.playerId !== targetId);
  state.turnIndex = Math.max(0, state.players.findIndex((p) => p.id === turnId));
  state.roundStarterIndex = Math.max(0, state.players.findIndex((p) => p.id === starterId));
  state.stateVersion += 1;
  addLog(state, 'SYSTEM', `${target.name} was removed by the host.`, nowMs);
  if (!inMatch) return ok(state);

  if (state.players.length < 2) {
    resetToLobby(state);
    return ok(state);
  }
  const alive = state.players.filter((p) => !p.eliminated);
  if (rules.battleRoyale && alive.length < 2) {
    clearTable(state);
    state.phase = 'GAME_OVER';
    state.endedAt = nowMs;
    addLog(state, 'GAME_OVER', `${alive[0]?.name ?? 'Nobody'} is the last player standing!`, nowMs);
    return ok(state);
  }
  if (redeal) setupRound(state, state.roundNumber, rng, nowMs);
  return ok(state);
}

function clearTable(state: GameState): void {
  state.deck = [];
  state.pile = [];
  state.discardThisRound = [];
  state.pendingDiscardThisRound = [];
  state.deferredRevealQueue = undefined;
  state.pendingPrompt = null;
  state.lastTrickResult = null;
  state.snaredCardIds = {};
  for (const p of state.players) p.hand = [];
}

function resetToLobby(state: GameState): void {
  clearTable(state);
  state.phase = 'LOBBY';
  state.roundNumber = 0;
  state.turnIndex = 0;
  state.roundStarterIndex = 0;
  state.trumpColor = null;
  state.chaosTwist = null;
  state.trumpQueue = undefined;
  state.swapMode = null;
  state.suddenDeath = false;
  state.lastChallengeAwards = [];
  state.history = [];
  state.startedAt = undefined;
  state.endedAt = undefined;
  for (const p of state.players) {
    Object.assign(p, {
      bid: null,
      tricksWon: 0,
      score: 0,
      roundScores: [],
      lives: undefined,
      eliminated: false,
      riskUsed: false,
      risksUsed: 0,
      riskingThisRound: false,
      specialsPlayed: 0,
      exactStreak: 0,
      completedChallenges: [],
      challengePoints: 0,
    });
  }
}

/** Dev/test invariant assertion helper. */
export function assertStateInvariants(state: GameState): void {
  const physicalIds = new Set<string>();
  const addPhysical = (c: Card) => {
    if (c.isVirtual) return;
    if (physicalIds.has(c.id)) {
      throw new Error(`Invariant violation: duplicate physical card id ${c.id}`);
    }
    physicalIds.add(c.id);
  };
  for (const c of state.deck) addPhysical(c);
  for (const p of state.players) for (const c of p.hand) addPhysical(c);
  for (const e of state.pile) addPhysical(e.card);
  for (const c of state.discardThisRound) addPhysical(c);
  for (const c of state.pendingDiscardThisRound ?? []) addPhysical(c);

  if (state.phase !== 'LOBBY') {
    const expectedTotal = getTotalDeckSize(state.settings.deck);
    if (physicalIds.size !== expectedTotal) {
      throw new Error(`Invariant violation: physical card count ${physicalIds.size} !== expected ${expectedTotal}`);
    }
  }

  if ((state.phase === 'AWAITING_PROMPT') !== (state.pendingPrompt !== null)) {
    throw new Error(`Invariant violation: phase ${state.phase} inconsistent with pendingPrompt`);
  }

  for (const p of state.players) {
    if (p.lives !== undefined && p.lives < 0) {
      throw new Error(`Invariant violation: negative lives (${p.lives}) for ${p.id}`);
    }
    if (p.bid !== null && p.bid < 0) {
      throw new Error(`Invariant violation: negative bid (${p.bid}) for ${p.id}`);
    }
  }

  if (state.phase === 'CALLING' || state.phase === 'PLAYING_TRICK') {
    if (!state.players[state.turnIndex]) {
      throw new Error('Invariant violation: invalid turnIndex');
    }
  }
}
