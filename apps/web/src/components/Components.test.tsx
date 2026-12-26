import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
  createDefaultDeckSettings,
  createDefaultSpecialRules,
  type RoomSettings,
  type SanitizedGameState,
} from '@lisko/shared';
import { GameTableView } from './GameTableView';
import { DeckConfigurator } from './DeckConfigurator';
import { LobbyView } from './LobbyView';
import { PodiumModal } from './PodiumModal';
import { PreferencesModal } from './PreferencesModal';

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
