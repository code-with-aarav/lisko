import {
  MAX_ROUNDS,
  getMinRequiredDeckSize,
  getTotalDeckSize,
  normalizeSpecialRules,
  normalizeTableOptions,
  type Card,
  type GameState,
  type HistoryRound,
  type HistoryTrick,
  type SanitizedGameState,
  type SanitizedPileCard,
} from '@lisko/shared';
import { getLedSuit, isHedgehog, resolveTrick } from './resolver.js';
import { computeStandings, getForbiddenBid, getLegalCardIds, getRisksUsed, isSquirrelActiveOnPile } from './rules.js';

/** Finished rounds are safe to show; the round in play would allow card counting, so the host decides. */
export function getVisibleHistory(state: GameState): HistoryRound[] {
  const access = normalizeTableOptions(state.settings.tableOptions).history;
  if (access === 'off') return [];
  const roundDone = state.phase === 'ROUND_SCORING' || state.phase === 'GAME_OVER';
  return (state.history ?? []).filter((r) => access === 'live' || roundDone || r.roundNumber < state.roundNumber);
}

/** The previous trick, which everyone at the table has already seen. */
function getLastTrick(state: GameState): HistoryTrick | null {
  if (normalizeTableOptions(state.settings.tableOptions).history === 'off') return null;
  return state.history?.find((r) => r.roundNumber === state.roundNumber)?.tricks.at(-1) ?? null;
}

/** Strict outbound privacy boundary: never exposes opponent hands, deck order, or hidden secrets. */
export function projectForSeat(state: GameState, viewerPlayerId: string): SanitizedGameState {
  const rules = normalizeSpecialRules(state.settings.specialRules, state.settings.mode);
  const me = state.players.find((p) => p.id === viewerPlayerId);
  const pile: SanitizedPileCard[] = state.pile.map((entry) => {
    const isHidden = entry.hiddenByAnaconda && state.phase !== 'TRICK_RESOLUTION';
    return {
      playerId: entry.playerId,
      hidden: isHidden,
      destroyed: isHidden ? false : entry.destroyed,
      ...(!isHidden && entry.destroyed && entry.destroyedBy ? { destroyedBy: entry.destroyedBy } : {}),
      card: isHidden ? null : entry.card,
      isReplacementRaccoon: entry.isReplacementRaccoon,
    };
  });

  // Compute live leading card only from visible cards (never reveal hidden Anaconda winner early).
  let leadingCardId: string | null = null;
  if (state.phase === 'PLAYING_TRICK' || state.phase === 'AWAITING_PROMPT' || state.phase === 'TRICK_RESOLUTION') {
    const visiblePile = state.pile.filter((e) => !e.hiddenByAnaconda || state.phase === 'TRICK_RESOLUTION');
    if (visiblePile.length > 0) {
      const preview = resolveTrick(visiblePile, state.trumpColor, state.swapMode, state.chaosTwist === 'upside_down');
      leadingCardId = preview.winningCardId;
    }
  }

  const mySnaredCardIds = Object.entries(state.snaredCardIds)
    .filter(([, casterId]) => casterId === viewerPlayerId)
    .map(([cardId]) => cardId);

  const myHand: Card[] = me ? me.hand.map((c) => ({ ...c })) : [];
  const revealBids = !rules.secretGuessing || state.phase !== 'CALLING';
  const revealRisks = !rules.secretRisking || state.phase === 'ROUND_SCORING' || state.phase === 'GAME_OVER';
  const teamScores = rules.teams
    ? state.players.reduce(
        (acc, p) => {
          if (p.team === 'A') acc.A += p.score;
          else if (p.team === 'B') acc.B += p.score;
          return acc;
        },
        { A: 0, B: 0 }
      )
    : undefined;
  const winningTeam =
    state.phase === 'GAME_OVER' && teamScores
      ? teamScores.A > teamScores.B
        ? 'A'
        : teamScores.B > teamScores.A
          ? 'B'
          : 'TIE'
      : state.phase === 'GAME_OVER'
        ? null
        : undefined;
  const standings = state.phase === 'GAME_OVER' ? computeStandings(state.players) : undefined;

  return {
    roomCode: state.roomCode,
    stateVersion: state.stateVersion,
    phase: state.phase,
    settings: structuredClone(state.settings),
    players: state.players.map((p) => {
      const isMe = p.id === viewerPlayerId;
      const hideBid = !isMe && !revealBids && p.bid !== null;
      const hideRisk = !isMe && !revealRisks;
      const risksUsed = getRisksUsed(p) - (hideRisk && p.riskingThisRound ? 1 : 0);
      return {
        id: p.id,
        name: p.name,
        seatIndex: p.seatIndex,
        isHost: p.isHost,
        connected: p.connected,
        handCount: p.hand.length,
        bid: hideBid ? null : p.bid,
        ...(hideBid ? { bidHidden: true } : {}),
        tricksWon: p.tricksWon,
        score: p.score,
        roundScores: p.roundScores.map((r) => ({ ...r })),
        ...(p.lives !== undefined ? { lives: p.lives } : {}),
        ...(p.eliminated !== undefined ? { eliminated: p.eliminated } : {}),
        ...(p.team !== undefined ? { team: p.team } : {}),
        ...(p.riskUsed !== undefined ? { risksUsed, riskUsed: risksUsed >= rules.riskItLimit } : {}),
        ...(state.phase === 'GAME_OVER' ? { specialsPlayed: p.specialsPlayed ?? 0 } : {}),
        ...(p.riskingThisRound !== undefined ? { riskingThisRound: hideRisk ? false : p.riskingThisRound } : {}),
        ...(p.exactStreak !== undefined ? { exactStreak: p.exactStreak } : {}),
        ...(p.completedChallenges ? { completedChallenges: [...p.completedChallenges] } : {}),
        ...(p.challengePoints !== undefined ? { challengePoints: p.challengePoints } : {}),
      };
    }),
    myId: viewerPlayerId,
    myHand,
    legalCardIds: me ? getLegalCardIds(state, viewerPlayerId) : [],
    forbiddenBid: me ? getForbiddenBid(state, viewerPlayerId) : null,
    roundNumber: state.roundNumber,
    roundStarterPlayerId: state.players[state.roundStarterIndex]?.id ?? null,
    turnPlayerId: state.players[state.turnIndex]?.id ?? null,
    deckCount: state.deck.length,
    totalDeckSize: getTotalDeckSize(state.settings.deck),
    minRequiredDeckSize: getMinRequiredDeckSize(state.players.length, rules.untilTheBitterEnd),
    trumpColor: state.trumpColor,
    chaosTwist: state.chaosTwist ?? null,
    ledSuit: getLedSuit(state.pile),
    pile,
    playedThisRound: [
      ...state.discardThisRound.map((c) => ({ ...c })),
      ...(state.pendingDiscardThisRound ?? []).map((c) => ({ ...c })),
      ...state.pile
        .filter((e) => !e.hiddenByAnaconda || state.phase === 'TRICK_RESOLUTION')
        .map((e) => ({ ...e.card })),
    ],
    leadingCardId,
    swapMode: state.swapMode,
    squirrelActive: isSquirrelActiveOnPile(state),
    hedgehogActive: state.pile.some((e) => !e.destroyed && !e.hiddenByAnaconda && isHedgehog(e.card)),
    mySnaredCardIds,
    pendingPrompt: state.pendingPrompt
      ? {
          promptId: state.pendingPrompt.promptId,
          playerId: state.pendingPrompt.playerId,
          type: state.pendingPrompt.type,
          title: state.pendingPrompt.title,
          expiresAt: state.pendingPrompt.expiresAt,
          ...(state.pendingPrompt.playerId === viewerPlayerId
            ? { options: state.pendingPrompt.options.map((o) => ({ ...o })) }
            : {}),
        }
      : null,
    lastTrickResult: state.lastTrickResult ? { ...state.lastTrickResult } : null,
    maxRounds: state.maxRounds ?? MAX_ROUNDS,
    suddenDeath: Boolean(state.suddenDeath),
    ...(teamScores ? { teamScores } : {}),
    ...(winningTeam !== undefined ? { winningTeam } : {}),
    ...(standings ? { standings } : {}),
    lastChallengeAwards: state.lastChallengeAwards ? [...state.lastChallengeAwards] : [],
    eventLog: state.eventLog.slice(-40),
    lastTrick: getLastTrick(state),
    ...(state.startedAt !== undefined ? { startedAt: state.startedAt } : {}),
    ...(state.endedAt !== undefined ? { endedAt: state.endedAt } : {}),
  };
}
