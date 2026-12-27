import type { AvatarId } from '@lisko/shared';
import { AvatarPicker } from './Avatar';

interface PreferencesModalProps {
  muted: boolean;
  colorblindMode: boolean;
  confettiEnabled: boolean;
  avatarId: AvatarId;
  onToggleMuted: () => void;
  onToggleColorblind: () => void;
  onToggleConfetti: () => void;
  onSelectAvatar: (next: AvatarId) => void;
  /** Absent while in a room, where clearing would lose the player's seat. */
  onClearData?: () => void;
  onClose: () => void;
}

function PrefCheckbox({
  checked,
  label,
  onToggle,
}: {
  checked: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      role="checkbox"
      aria-checked={checked}
      className="flex items-center gap-2.5 text-left text-[13.5px] text-white hover:opacity-90 cursor-pointer bg-transparent border-0 p-0"
    >
      <span className={`pref-check ${checked ? 'bg-[#00a800]' : 'bg-white'}`}>
        {checked && (
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="2 6.5 4.8 9.2 10 3" />
          </svg>
        )}
      </span>
      <span>{label}</span>
    </button>
  );
}

export function PreferencesModal({
  muted,
  colorblindMode,
  confettiEnabled,
  avatarId,
  onToggleMuted,
  onToggleColorblind,
  onToggleConfetti,
  onSelectAvatar,
  onClearData,
  onClose,
}: PreferencesModalProps) {
  return (
    <div
      className="fixed inset-0 z-90 flex items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.9)' }}
      onClick={onClose}
    >
      <div className="w-full max-w-[400px] max-h-[92vh] overflow-y-auto text-left space-y-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display text-[26px] sm:text-[28px] text-white uppercase tracking-[0.5px] leading-none">
          PREFERENCES
        </h2>

        <div className="space-y-3">
          <div className="inline-block bg-white text-black font-display text-[15px] uppercase leading-none px-2 py-1 tracking-[0.3px]">
            AVATAR
          </div>
          <AvatarPicker value={avatarId} onChange={onSelectAvatar} />
        </div>

        <div className="space-y-3">
          <div className="inline-block bg-white text-black font-display text-[15px] uppercase leading-none px-2 py-1 tracking-[0.3px]">
            IN-GAME
          </div>
          <div className="space-y-2.5">
            <PrefCheckbox checked={!muted} label="Play sound effects" onToggle={onToggleMuted} />
            <PrefCheckbox
              checked={colorblindMode}
              label="Colorblind Mode (will show text next to colored cards)"
              onToggle={onToggleColorblind}
            />
            <PrefCheckbox
              checked={confettiEnabled}
              label="Use confetti after winning a round or the game"
              onToggle={onToggleConfetti}
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="inline-block bg-white text-black font-display text-[15px] uppercase leading-none px-2 py-1 tracking-[0.3px]">
            COOKIES &amp; STORAGE
          </div>
          <p className="text-[12.5px] leading-snug text-[#c5c5c5]">
            Lisko keeps one sign-in cookie, plus your name, avatar, preferences and room seats in this browser. Lisko itself has no ads or trackers. Home page videos come from YouTube and chat GIFs from GIPHY, which have their own policies.
          </p>
          {onClearData && (
            <button
              type="button"
              onClick={onClearData}
              className="rounded-[4px] border border-white/40 hover:border-white text-white font-bold text-[12px] px-3.5 py-2 cursor-pointer bg-transparent"
            >
              Sign out and clear this browser
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#363636] hover:bg-[#464646] text-white font-bold text-[12px] tracking-[0.4px] uppercase px-4 py-2.5 cursor-pointer transition-colors"
          >
            <svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="2 6.5 4.8 9.2 10 3" />
            </svg>
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
