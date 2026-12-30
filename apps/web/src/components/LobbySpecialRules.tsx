import {
  CHAOS_TWISTS,
  MAX_RISK_IT_LIMIT,
  normalizeTableOptions,
  type HistoryAccess,
  type RoomSettings,
  type SpecialRulesSettings,
  type TableOptions,
  type TurnTimerSeconds,
} from '@lisko/shared';

function RuleCheckbox({
  checked,
  disabled,
  label,
  badge,
  description,
  indent,
  onToggle,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  badge?: string;
  description: React.ReactNode;
  indent?: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
      className={`w-full flex items-start gap-2.5 text-left bg-transparent border-0 p-0 ${
        indent ? 'pl-[25px]' : ''
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:opacity-95'}`}
    >
      <span className={`pref-check mt-[1px] ${checked ? 'bg-[#00a800]' : disabled ? 'bg-white/35' : 'bg-white'}`}>
        {checked && (
          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="2 6.5 4.8 9.2 10 3" />
          </svg>
        )}
      </span>
      <span className="flex flex-col gap-0.5 min-w-0">
        <span className="flex items-center gap-2 text-[14px] font-bold text-white leading-tight">
          {label}
          {badge && (
            <span className="px-1.5 py-0.5 rounded-[2px] border border-[#00a800] text-[#00c400] text-[10px] font-semibold leading-none">
              {badge}
            </span>
          )}
        </span>
        <span className="block text-[12.5px] leading-snug text-[#b8b8b8]">{description}</span>
      </span>
    </button>
  );
}

interface LobbySpecialRulesProps {
  settings: RoomSettings;
  rules: SpecialRulesSettings;
  isHost: boolean;
  playerCount: number;
  totalDeckSize: number;
  onUpdateSettings: (next: RoomSettings) => void;
  onUpdateRules: (patch: Partial<SpecialRulesSettings>) => void;
}

export function LobbySpecialRules({
  settings,
  rules,
  isHost,
  playerCount,
  totalDeckSize,
  onUpdateSettings,
  onUpdateRules,
}: LobbySpecialRulesProps) {
  const options = normalizeTableOptions(settings.tableOptions);
  const updateOptions = (patch: Partial<TableOptions>) => onUpdateSettings({ ...settings, tableOptions: { ...options, ...patch } });
  const riskLimit = rules.riskItLimit ?? 1;
  const riskDisabled = !isHost || !rules.riskIt || rules.battleRoyale;
  const playerCountSafe = Math.max(1, playerCount);
  const bitterEndRounds = Math.floor(totalDeckSize / playerCountSafe);

  return (
    <section id="lobby-special-rules" className="max-w-[780px] flex flex-col gap-5 border-t border-dotted border-white/25 pt-8">
      <div>
        <h3 className="font-display text-[20px] uppercase text-white leading-tight">Special Rules</h3>
        <p className="text-[13.5px] text-[#c5c5c5] mt-1">
          {isHost ? 'Click on the rules you want to enable for this game.' : 'Only the host can change special rules.'}
        </p>
      </div>

      {/* Host-only Room Controls: Lock Room & Max Players */}
      <div className="rounded-[5px] border border-white/15 bg-white/[0.03] px-4 py-4 flex flex-col">
        <RuleCheckbox
          checked={settings.locked}
          disabled={!isHost}
          label="Lock room"
          description="Prevent new players from joining by code. Players already seated can still reconnect."
          onToggle={() => onUpdateSettings({ ...settings, locked: !settings.locked })}
        />

        <div className="h-px bg-white/10 my-4" />

        <div className="flex flex-wrap items-center justify-between gap-4 pl-[25px]">
          <div className={`flex flex-col gap-0.5 min-w-0 ${!isHost ? 'opacity-50' : ''}`}>
            <div className="text-[14px] font-bold text-white leading-tight">Max players</div>
            <div className="text-[12.5px] leading-snug text-[#b8b8b8]">Cap room size between {Math.max(2, playerCount)} and 6 seats.</div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {[2, 3, 4, 5, 6].map((n) => {
              const active = settings.maxPlayers === n;
              const disabled = !isHost || n < playerCount;
              return (
                <button
                  key={n}
                  type="button"
                  disabled={disabled}
                  onClick={() => onUpdateSettings({ ...settings, maxPlayers: n })}
                  className={`w-8 h-8 rounded-[4px] border text-[12px] font-bold tabular ${
                    active
                      ? 'bg-[#00a800] border-[#00a800] text-white'
                      : 'bg-transparent border-white/25 text-[#d4d4d4] hover:border-white/60'
                  } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-[5px] border border-white/15 bg-white/[0.03] px-4 py-4 flex flex-col gap-4">
        <h4 className="text-[14px] font-bold uppercase text-white">Table options</h4>
        <div className="flex flex-wrap items-center justify-between gap-3 pl-[25px]">
          <div className={`flex flex-col gap-0.5 min-w-0 max-w-[400px] ${!isHost ? 'opacity-50' : ''}`}>
            <div className="text-[14px] font-bold text-white leading-tight">Card history</div>
            <div className="text-[12.5px] leading-snug text-[#b8b8b8]">
              Which rounds players may look back at. &ldquo;All&rdquo; includes the round in play, so it allows card counting.
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {([['off', 'Off'], ['finished', 'Finished'], ['live', 'All']] as Array<[HistoryAccess, string]>).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={options.history === id}
                disabled={!isHost}
                onClick={() => updateOptions({ history: id })}
                className={`px-3 h-8 rounded-[4px] border text-[12px] font-bold ${
                  options.history === id ? 'bg-[#00a800] border-[#00a800] text-white' : 'bg-transparent border-white/25 text-[#d4d4d4] hover:border-white/60'
                } ${isHost ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <RuleCheckbox
          checked={options.botTakeover}
          disabled={!isHost}
          label="Bots cover for players who leave"
          description="A bot plays for anyone who leaves or loses connection, until they come back."
          onToggle={() => updateOptions({ botTakeover: !options.botTakeover })}
        />
        <RuleCheckbox
          checked={options.spectators}
          disabled={!isHost}
          label="Allow spectators"
          description="People with the room code can watch and chat. They never see anyone's hand."
          onToggle={() => updateOptions({ spectators: !options.spectators })}
        />
        <RuleCheckbox
          checked={options.stopwatch}
          disabled={!isHost}
          label="Game stopwatch"
          description="Shows how long the game has been running."
          onToggle={() => updateOptions({ stopwatch: !options.stopwatch })}
        />
      </div>

      <div className="flex flex-col gap-4">
        <RuleCheckbox
          checked={rules.guessRestriction && !rules.secretGuessing}
          disabled={!isHost || rules.secretGuessing}
          label="Guess restriction"
          description={
            <>
              Enabled by default. When enabled, <strong className="text-white">starting with Round 2</strong>, the last guessing player cannot make all guesses sum to the cards dealt.
            </>
          }
          onToggle={() => onUpdateRules({ guessRestriction: !rules.guessRestriction })}
        />

        <RuleCheckbox
          checked={rules.pointsForChallenges}
          disabled={!isHost}
          label="Points for challenges"
          description="Awards bonus points for completing Room Challenges (see the Challenges tab). When off, challenges still complete with no points."
          onToggle={() => onUpdateRules({ pointsForChallenges: !rules.pointsForChallenges })}
        />

        <div className="h-px bg-white/15 my-1" />

        <RuleCheckbox
          checked={rules.battleRoyale}
          disabled={!isHost}
          label="Battle Royale"
          badge="New"
          description={
            <>
              Every player has 3 lives. Wrong guess costs 1 life. <strong className="text-white">Last player standing wins!</strong> (Disables: Teams, Risk It!, Twister, Until The Bitter End)
            </>
          }
          onToggle={() => onUpdateRules({ battleRoyale: !rules.battleRoyale })}
        />

        <RuleCheckbox
          checked={rules.secretGuessing}
          disabled={!isHost}
          label="Secret guessing"
          description="Guesses stay hidden until every player has guessed. Disables guess restriction."
          onToggle={() => onUpdateRules({ secretGuessing: !rules.secretGuessing })}
        />

        <RuleCheckbox
          checked={rules.riskIt}
          disabled={!isHost || rules.battleRoyale}
          label="Risk it!"
          description="Win 2× (or lose 4×) base round points if you are right (or wrong)."
          onToggle={() => onUpdateRules({ riskIt: !rules.riskIt })}
        />

        <div className={`flex flex-wrap items-center justify-between gap-3 pl-[50px] ${riskDisabled ? 'opacity-50' : ''}`}>
          <span className="text-[13.5px] font-bold text-white">Risks per player, per game</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Fewer risks"
              disabled={riskDisabled || riskLimit <= 1}
              onClick={() => onUpdateRules({ riskItLimit: riskLimit - 1 })}
              className="w-8 h-8 rounded-[4px] border border-white/25 text-white font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              −
            </button>
            <span className="w-6 text-center text-[14px] font-bold tabular text-white" aria-label="Risks per player">{riskLimit}</span>
            <button
              type="button"
              aria-label="More risks"
              disabled={riskDisabled || riskLimit >= MAX_RISK_IT_LIMIT}
              onClick={() => onUpdateRules({ riskItLimit: riskLimit + 1 })}
              className="w-8 h-8 rounded-[4px] border border-white/25 text-white font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              +
            </button>
          </div>
        </div>

        <RuleCheckbox
          checked={rules.secretRisking}
          disabled={!isHost || !rules.riskIt || rules.battleRoyale}
          indent
          label="Secret risking"
          description="Hides risks from other players until the round ends."
          onToggle={() => onUpdateRules({ secretRisking: !rules.secretRisking })}
        />

        <RuleCheckbox
          checked={rules.chaosRounds ?? false}
          disabled={!isHost}
          label="Chaos Rounds"
          badge="New"
          description={`Every round draws a random twist: ${Object.values(CHAOS_TWISTS).map((t) => t.name).join(', ')}.`}
          onToggle={() => onUpdateRules({ chaosRounds: !rules.chaosRounds })}
        />

        <RuleCheckbox
          checked={rules.teams}
          disabled={!isHost || rules.battleRoyale}
          label="Teams"
          description="Play balanced 2v2 (4 players) or 3v3 (6 players). Combined team scores win."
          onToggle={() => onUpdateRules({ teams: !rules.teams })}
        />

        <RuleCheckbox
          checked={rules.twister}
          disabled={!isHost || rules.battleRoyale}
          label="Twister"
          description="Trick winners move to the top of the player list (changing guessing/playing order)."
          onToggle={() => onUpdateRules({ twister: !rules.twister })}
        />

        <RuleCheckbox
          checked={rules.untilTheBitterEnd && !rules.battleRoyale}
          disabled={!isHost || rules.battleRoyale}
          label={
            rules.battleRoyale
              ? 'Until The Bitter End (Disabled in Battle Royale)'
              : `Until The Bitter End (${bitterEndRounds} rounds)`
          }
          description={
            <>
              Instead of stopping at Round 10, play until the deck runs out ({totalDeckSize} / {playerCountSafe} ={' '}
              <strong className="text-white">{bitterEndRounds} rounds</strong>).
            </>
          }
          onToggle={() => onUpdateRules({ untilTheBitterEnd: !rules.untilTheBitterEnd })}
        />

        <div className="h-px bg-white/15 my-1" />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className={`flex flex-col gap-0.5 min-w-0 ${!isHost ? 'opacity-50' : ''}`}>
            <div className="text-[14px] font-bold text-white leading-tight">Turn timer</div>
            <p className="text-[12.5px] leading-snug text-[#b8b8b8]">
              Auto-guess or auto-play a legal card if a player runs out of time.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {([0, 30, 45, 60] as TurnTimerSeconds[]).map((secs) => {
              const active = (settings.turnTimerSeconds ?? 0) === secs;
              return (
                <button
                  key={secs}
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ ...settings, turnTimerSeconds: secs })}
                  className={`px-3 h-8 rounded-[4px] border text-[12px] font-bold uppercase tabular ${
                    active
                      ? 'bg-[#00a800] border-[#00a800] text-white'
                      : 'bg-transparent border-white/25 text-[#d4d4d4] hover:border-white/60'
                  } ${isHost ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}
                >
                  {secs === 0 ? 'Off' : `${secs}s`}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
