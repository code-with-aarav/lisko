import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  createDefaultDeckSettings,
  createDefaultSpecialRules,
  type Card,
  type RoomSettings,
  type SanitizedGameState,
} from '@lisko/shared';
import { recapText } from '../podiumShare';
import { ChaosReveal } from './ChaosReveal';
import { CardZoomLayer } from './CardZoomLayer';
import { CardView } from './CardView';
import { GameTableView, sortHand } from './GameTableView';
import { DeckConfigurator } from './DeckConfigurator';
import { LobbyView } from './LobbyView';
import { exactStreak, targetState } from './playerStatus';
import { PodiumModal } from './PodiumModal';
import { PreferencesModal } from './PreferencesModal';
import { RoundScoringModal } from './RoundScoringModal';
import { formatDuration } from './Stopwatch';

function makeGame(overrides?: Partial<SanitizedGameState>): SanitizedGameState {
  const settings: RoomSettings = {
    mode: 'classic',
    maxPlayers: 4,
    locked: false,
    deck: createDefaultDeckSettings(),
    specialRules: createDefaultSpecialRules('classic'),
  };
  return {
    roomCode: 'ABCDEF',
    stateVersion: 1,
    phase: 'LOBBY',
    settings,
    players: [
      {
        id: 'p1',
        name: 'Alice',
        seatIndex: 0,
        isHost: true,
        connected: true,
        avatarId: 'chameleon',
        handCount: 0,
        bid: null,
        tricksWon: 0,
        score: 0,
        roundScores: [],
      },
      {
        id: 'p2',
        name: 'Bob',
        seatIndex: 1,
        isHost: false,
        connected: true,
        avatarId: 'raccoon',
        handCount: 0,
        bid: null,
        tricksWon: 0,
        score: 0,
        roundScores: [],
      },
      {
        id: 'p3',
        name: 'Cara',
        seatIndex: 2,
        isHost: false,
        connected: true,
        avatarId: 'unicorn',
        handCount: 0,
        bid: null,
        tricksWon: 0,
        score: 0,
        roundScores: [],
      },
    ],
    myId: 'p1',
    myHand: [],
    legalCardIds: [],
    forbiddenBid: null,
    roundNumber: 0,
    roundStarterPlayerId: 'p1',
    turnPlayerId: 'p1',
    deckCount: 60,
    totalDeckSize: 60,
    minRequiredDeckSize: 30,
    trumpColor: 'red',
    ledSuit: null,
    pile: [],
    playedThisRound: [],
    leadingCardId: null,
    swapMode: null,
    squirrelActive: false,
    hedgehogActive: false,
    mySnaredCardIds: [],
    pendingPrompt: null,
    turnExpiresAt: null,
    lastTrickResult: null,
    maxRounds: 10,
    suddenDeath: false,
    lastChallengeAwards: [],
    eventLog: [],
    ...overrides,
  };
}

describe('Phase 5 Web Component Tests', () => {
  it('LobbyView: detects battleRoyale & teams modes, exposes Lock Room, Max Players (disabled < count), and team switcher', () => {
    const onUpdateSettings = vi.fn();
    const onSetTeam = vi.fn();

    const brGame = makeGame();
    brGame.settings.specialRules = { ...createDefaultSpecialRules('classic'), battleRoyale: true };
    const { rerender } = render(
      <LobbyView
        game={brGame}
        connected
        isHost
        chatMessages={[]}
        copiedCode={false}
        copiedLink={false}
        onCopyCode={vi.fn()}
        onCopyLink={vi.fn()}
        onLeave={vi.fn()}
        onKick={vi.fn()}
        onUpdateSettings={onUpdateSettings}
        onSetTeam={onSetTeam}
        onStartGame={vi.fn()}
        onSendChat={vi.fn()}
        onOpenRules={vi.fn()}
        onOpenPreferences={vi.fn()}
        onChangeNickname={vi.fn()}
      />
    );

    // Battle Royale button highlighted green, Until The Bitter End disabled
    expect(screen.getByRole('button', { name: /Battle Royale \(Random\)/i }).className).toContain('bg-[#00a800]');
    expect(screen.getByRole('checkbox', { name: /Until The Bitter End \(Disabled in Battle Royale\)/i })).toBeDisabled();

    // Lock room toggle emits locked: true
    fireEvent.click(screen.getByRole('checkbox', { name: /Lock room/i }));
    expect(onUpdateSettings).toHaveBeenCalledWith(expect.objectContaining({ locked: true }));

    // Max players button "2" is disabled when 3 players are seated; "6" is clickable
    expect(screen.getByRole('button', { name: '2' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '6' }));
    expect(onUpdateSettings).toHaveBeenCalledWith(expect.objectContaining({ maxPlayers: 6 }));

    // Switch to Teams mode -> Team buttons appear & trigger onSetTeam
    const teamGame = makeGame();
    teamGame.settings.specialRules = { ...createDefaultSpecialRules('classic'), teams: true };
    teamGame.players[0]!.team = 'A';
    teamGame.players[1]!.team = 'B';
    teamGame.players[2]!.team = 'A';
    rerender(
      <LobbyView
        game={teamGame}
        connected
        isHost
        chatMessages={[]}
        copiedCode={false}
        copiedLink={false}
        onCopyCode={vi.fn()}
        onCopyLink={vi.fn()}
        onLeave={vi.fn()}
        onKick={vi.fn()}
        onUpdateSettings={onUpdateSettings}
        onSetTeam={onSetTeam}
        onStartGame={vi.fn()}
        onSendChat={vi.fn()}
        onOpenRules={vi.fn()}
        onOpenPreferences={vi.fn()}
        onChangeNickname={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /^Teams\s+Hard/i }).className).toContain('bg-[#00a800]');
    fireEvent.click(screen.getAllByRole('button', { name: 'Team B' })[0]!);
    expect(onSetTeam).toHaveBeenCalledWith('B', undefined);
  });

  it('GameTableView: shows Ambush vs Ouch! labels, Squirrel hint on illegal card, and integrated Room Chat', () => {
    const onEmit = vi.fn();
    const onToast = vi.fn();
    const game = makeGame({
      phase: 'PLAYING_TRICK',
      roundNumber: 2,
      squirrelActive: true,
      myHand: [
        { id: 'red-5', kind: 'number', color: 'red', value: 5 },
        { id: 'dragon-1', kind: 'dragon' },
      ],
      legalCardIds: ['dragon-1'],
      pile: [
        { playerId: 'p2', hidden: false, destroyed: true, destroyedBy: 'hedgehog', card: { id: 'blue-9', kind: 'number', color: 'blue', value: 9 } },
        { playerId: 'p3', hidden: false, destroyed: true, destroyedBy: 'crocodile', card: { id: 'yellow-8', kind: 'number', color: 'yellow', value: 8 } },
      ],
    });
    const { rerender } = render(
      <GameTableView
        game={game}
        connected
        muted
        colorblindMode={false}
        clockOffsetMs={0}
        chatMessages={[]}
        floatingReactions={[]}
        rulesDrawerOpen={false}
        onSetRulesDrawerOpen={vi.fn()}
        onEmit={onEmit}
        onToast={onToast}
        onLeave={vi.fn()}
      />
    );

    expect(screen.getByText('Ouch!')).toBeInTheDocument();
    expect(screen.getByText('Ambush')).toBeInTheDocument();

    // Clicking illegal numbered card under active Squirrel triggers updated Dragon/Snake/special toast
    fireEvent.click(screen.getByRole('button', { name: 'Red 5' }));
    expect(onToast).toHaveBeenCalledWith('Squirrel active: play a Dragon, Snake, or special card if you have one.');

    // Integrated ROOM CHAT displays live messages and emits room:chat
    rerender(
      <GameTableView
        game={game}
        connected
        muted
        colorblindMode={false}
        clockOffsetMs={0}
        chatMessages={[{ id: 'm1', senderName: 'Bob', text: 'nice play', timestamp: 1 }]}
        floatingReactions={[]}
        rulesDrawerOpen={false}
        onSetRulesDrawerOpen={vi.fn()}
        onEmit={onEmit}
        onToast={onToast}
        onLeave={vi.fn()}
      />
    );
    expect(screen.getByText('nice play')).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('Type a message…'), { target: { value: 'gg' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onEmit).toHaveBeenCalledWith('room:chat', { roomCode: 'ABCDEF', text: 'gg' });
  });

  it('PodiumModal: renders server standings and winningTeam banner', () => {
    const game = makeGame({
      phase: 'GAME_OVER',
      roundNumber: 10,
      teamScores: { A: 120, B: 90 },
      winningTeam: 'A',
      standings: [
        { playerId: 'p1', name: 'Alice', score: 80, exactBids: 6, rank: 1 },
        { playerId: 'p2', name: 'Bob', score: 50, exactBids: 4, rank: 2 },
        { playerId: 'p3', name: 'Cara', score: 40, exactBids: 3, rank: 3 },
      ],
    });
    render(
      <PodiumModal game={game} fallbackStandings={[]} isHost onLeave={vi.fn()} onRematch={vi.fn()} />
    );
    expect(screen.getByText('Team A Wins!')).toBeInTheDocument();
    expect(screen.getByText('6/10 exact')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rematch' })).toBeInTheDocument();
  });

  it('PreferencesModal: renders AvatarPicker and calls onSelectAvatar', () => {
    const onSelectAvatar = vi.fn();
    render(
      <PreferencesModal
        muted={false}
        colorblindMode={false}
        confettiEnabled
        avatarId="chameleon"
        onToggleMuted={vi.fn()}
        onToggleColorblind={vi.fn()}
        onToggleConfetti={vi.fn()}
        onSelectAvatar={onSelectAvatar}
        onClose={vi.fn()}
      />
    );
    fireEvent.click(screen.getByRole('radio', { name: 'T-Rex' }));
    expect(onSelectAvatar).toHaveBeenCalledWith('trex');
  });

  it('DeckConfigurator: selecting a card defaults to 1 and stepper cannot drop below 1', () => {
    const onChange = vi.fn();
    const deck = createDefaultDeckSettings();
    const { rerender } = render(<DeckConfigurator deck={deck} isHost onChange={onChange} />);

    // Selecting Egg (max 8) defaults count to 1
    fireEvent.click(screen.getByRole('button', { name: 'Egg' }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        specials: expect.objectContaining({ egg: { enabled: true, count: 1 } }),
      })
    );

    // At count 1, decrement button is disabled; increment sets count to 2
    const deckWithOneEgg = createDefaultDeckSettings();
    deckWithOneEgg.specials.egg = { enabled: true, count: 1 };
    rerender(<DeckConfigurator deck={deckWithOneEgg} isHost onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Decrease Egg count' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Increase Egg count' }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        specials: expect.objectContaining({ egg: { enabled: true, count: 2 } }),
      })
    );

    // Deselecting Egg resets count to 0
    fireEvent.click(screen.getByRole('button', { name: 'Egg' }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        specials: expect.objectContaining({ egg: { enabled: false, count: 0 } }),
      })
    );
  });
});

describe('Table features (FR-050 to FR-058)', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  const num = (color: 'red' | 'blue' | 'yellow' | 'green', value: number): Card => ({ id: `${color}-${value}`, kind: 'number', color, value });
  const dragon: Card = { id: 'd', kind: 'dragon' };
  const egg: Card = { id: 'e', kind: 'special', specialId: 'egg' };

  function table(game: SanitizedGameState, extra: { onLoadHistory?: () => Promise<[]> } = {}) {
    const onEmit = vi.fn();
    const onToast = vi.fn();
    const ui = (g: SanitizedGameState) => (
      <GameTableView
        game={g}
        connected
        muted
        colorblindMode={false}
        clockOffsetMs={0}
        chatMessages={[]}
        floatingReactions={[]}
        rulesDrawerOpen={false}
        onSetRulesDrawerOpen={() => {}}
        onEmit={onEmit}
        onToast={onToast}
        onLeave={() => {}}
        {...extra}
      />
    );
    const view = render(ui(game));
    return { onEmit, onToast, update: (g: SanitizedGameState) => view.rerender(ui(g)) };
  }
  const withHand = (count: number, over: Partial<SanitizedGameState>) => {
    const g = makeGame({ roundNumber: count, ...over });
    g.players[0]!.handCount = count;
    return g;
  };

  it('sorts the hand by color, trump first, or specials first', () => {
    const hand = [egg, num('green', 2), num('red', 9), dragon, num('red', 1)];
    const ids = (cards: Card[]) => cards.map((c) => c.id);
    expect(ids(sortHand(hand, 'trump', 'green'))[0]).toBe('green-2');
    expect(ids(sortHand(hand, 'specials')).slice(0, 2)).toEqual(['d', 'e']);
    const byColor = ids(sortHand(hand));
    expect(byColor.indexOf('red-1')).toBe(byColor.indexOf('red-9') - 1);
  });

  it('number keys guess, wait for a second digit only when 10 is possible, and respect the forbidden guess', () => {
    const { onEmit, onToast } = table(withHand(10, { phase: 'CALLING', forbiddenBid: 3 }));
    fireEvent.keyDown(document.body, { key: '1' });
    expect(onEmit).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: '0' });
    expect(onEmit).toHaveBeenLastCalledWith('game:bid', expect.objectContaining({ bid: 10 }));
    fireEvent.keyDown(document.body, { key: '1' });
    act(() => void vi.advanceTimersByTime(800));
    expect(onEmit).toHaveBeenLastCalledWith('game:bid', expect.objectContaining({ bid: 1 }));
    fireEvent.keyDown(document.body, { key: '3' });
    expect(onEmit).toHaveBeenCalledTimes(2);
    expect(onToast).toHaveBeenCalled();
    fireEvent.keyDown(screen.getByPlaceholderText(/Type a message/), { key: '5' });
    expect(onEmit).toHaveBeenCalledTimes(2);
  });

  it('arrow keys move over playable cards and Enter plays one', () => {
    const { onEmit } = table(
      withHand(3, { phase: 'PLAYING_TRICK', myHand: [num('red', 1), num('blue', 4), num('red', 8)], legalCardIds: ['red-1', 'red-8'] })
    );
    fireEvent.keyDown(document.body, { key: 'Enter' });
    expect(onEmit).not.toHaveBeenCalled();
    for (const key of ['ArrowRight', 'ArrowRight', 'Enter']) fireEvent.keyDown(document.body, { key });
    expect(onEmit).toHaveBeenCalledWith('game:play', expect.objectContaining({ cardId: 'red-8' }));
  });

  it('shows a moment only for new special events, with the Komodo count', () => {
    const base = withHand(1, { phase: 'TRICK_RESOLUTION' });
    const entry = (n: number, fx: 'komodo' | 'blizzard', fxCount?: number) => ({ id: `ev-${n}`, timestamp: 1, type: 'SPECIAL' as const, message: 'x', fx, fxCount });
    const { update } = table({ ...base, eventLog: [entry(1, 'blizzard')] });
    expect(screen.queryByText('Blizzard!')).toBeNull();
    update({ ...base, stateVersion: 2, eventLog: [entry(1, 'blizzard'), entry(2, 'komodo', 3)] });
    expect(screen.getByText('+3 tricks')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(1200));
    expect(screen.queryByText('+3 tricks')).toBeNull();
  });

  it('asks before kicking, and hides card history when the host turned it off', () => {
    const game = withHand(1, { phase: 'CALLING' });
    const { onEmit, update } = table(game, { onLoadHistory: async () => [] });
    fireEvent.click(screen.getByRole('button', { name: 'Kick Bob' }));
    expect(onEmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Kick' }));
    expect(onEmit).toHaveBeenCalledWith('room:kick', { roomCode: 'ABCDEF', targetPlayerId: 'p2' });

    fireEvent.click(screen.getByRole('button', { name: 'Room Menu' }));
    expect(screen.getByRole('button', { name: 'Card history' })).toBeTruthy();
    update({ ...game, settings: { ...game.settings, tableOptions: { history: 'off', spectators: true, botTakeover: true, stopwatch: true } } });
    expect(screen.queryByRole('button', { name: 'Card history' })).toBeNull();
  });

  it('hovering a card shows it large with its effect', () => {
    render(<><CardView card={egg} /><CardZoomLayer /></>);
    fireEvent(screen.getByRole('img', { name: /^Egg/ }), new MouseEvent('pointerover', { bubbles: true }));
    act(() => void vi.advanceTimersByTime(400));
    expect(screen.getByRole('tooltip').textContent).toMatch(/Egg:/);
    fireEvent.scroll(document);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('round results no longer cover the table in green or red', () => {
    const game = withHand(1, { phase: 'ROUND_SCORING' });
    game.players[0]!.roundScores = [{ roundNumber: 1, bid: 0, tricksWon: 0, delta: 20, cumulative: 20 }];
    const { container } = render(<RoundScoringModal game={game} standings={[]} me={game.players[0]!} isHost onNextRound={() => {}} />);
    expect((container.firstChild as HTMLElement).className).not.toMatch(/00a800|f20601/);
  });

  it('writes a shareable recap', () => {
    const text = recapText({
      heading: 'Alice won',
      rows: [{ rank: 1, name: 'Alice', score: 90, exactBids: 7 }, { rank: 4, name: 'Dan', score: -5, exactBids: 1 }],
      rounds: 10,
      duration: formatDuration(3_725_000),
      awards: [{ id: 'risk_taker', title: 'Risk Taker', names: ['Alice', 'Dan'], detail: '2 risks' }],
    });
    expect(text).toBe('🦎 Lisko — Alice won\n🥇 Alice: 90 pts (7/10 exact)\n#4 Dan: -5 pts (1/10 exact)\n\n🏅 Risk Taker: Alice & Dan (2 risks)\n\n⏱ 1:02:05');
  });

  it('shows where players stand against their guess, but never a hidden one (FR-060)', () => {
    expect(targetState({ bid: 2, tricksWon: 2 })).toEqual({ kind: 'on' });
    expect(targetState({ bid: 2, tricksWon: 0 })).toEqual({ kind: 'need', count: 2 });
    expect(targetState({ bid: 0, tricksWon: 3 })).toEqual({ kind: 'over', by: 3 });
    expect(targetState({ bid: null, tricksWon: 0 })).toBeNull();
    expect(targetState({ bid: 1, bidHidden: true, tricksWon: 0 })).toBeNull();
    const round = (bid: number, tricksWon: number) => ({ roundNumber: 1, bid, tricksWon, delta: 0, cumulative: 0 });
    expect(exactStreak([round(1, 1), round(0, 1), round(2, 2), round(0, 0)])).toBe(2);
    expect(exactStreak([])).toBe(0);
  });

  it('reveals the round twist once, then leaves a banner (FR-059)', () => {
    const game = withHand(1, { phase: 'CALLING', chaosTwist: 'jackpot', trumpColor: null });
    const reveal = render(<ChaosReveal game={game} muted />);
    act(() => void vi.advanceTimersByTime(1200));
    expect(screen.getByRole('status').textContent).toContain('Jackpot');
    act(() => void vi.advanceTimersByTime(2500));
    reveal.rerender(<ChaosReveal game={{ ...game, stateVersion: 9 }} muted />);
    act(() => void vi.advanceTimersByTime(1200));
    expect(screen.queryByRole('status')).toBeNull();
    reveal.unmount();
    table(game);
    expect(screen.getByText('Jackpot.')).toBeTruthy();
    expect(screen.getByText('No trump')).toBeTruthy();
  });

  it('Total Chaos turns on every special card and Chaos Rounds', () => {
    const onUpdateSettings = vi.fn();
    const game = makeGame();
    render(
      <LobbyView
        game={game}
        connected
        isHost
        chatMessages={[]}
        copiedCode={false}
        copiedLink={false}
        onCopyCode={vi.fn()}
        onCopyLink={vi.fn()}
        onLeave={vi.fn()}
        onKick={vi.fn()}
        onUpdateSettings={onUpdateSettings}
        onSetTeam={vi.fn()}
        onStartGame={vi.fn()}
        onSendChat={vi.fn()}
        onOpenRules={vi.fn()}
        onOpenPreferences={vi.fn()}
        onChangeNickname={vi.fn()}
      />
    );
    fireEvent.click(screen.getByText('Total Chaos'));
    const next = onUpdateSettings.mock.calls[0]![0] as RoomSettings;
    expect(next.specialRules).toMatchObject({ chaosRounds: true, riskIt: true, riskItLimit: 3 });
    expect(Object.values(next.deck.specials).every((c) => c.enabled)).toBe(true);
  });
});
