import { useEffect, useRef, useState } from 'react';
import type { RoomPreviewResponse } from '@lisko/shared';

interface JoinCodeScreenProps {
  value: string;
  preview: RoomPreviewResponse | null;
  busy: boolean;
  error: string | null;
  onChange: (next: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  onWatch: () => void;
  onOpenPreferences: () => void;
  onGoHome: () => void;
}

/**
 * Full-screen 6-letter room code entry screen.
 * Uses ONE underlying auto-uppercasing A–Z input so paste, backspace, and mobile keyboards work seamlessly.
 */
export function JoinCodeScreen({
  value,
  preview,
  busy,
  error,
  onChange,
  onSubmit,
  onCancel,
  onWatch,
  onOpenPreferences,
  onGoHome,
}: JoinCodeScreenProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [menuOpen]);
  const clean = value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 6);
  const activeIdx = Math.min(clean.length, 5);
  const canJoin = clean.length === 6 && !busy;

  return (
    <div className="fixed inset-0 z-80 bg-black text-white flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="relative z-20 flex items-center gap-3 px-6 py-4">
        <div ref={menuRef} className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Room Menu"
            aria-expanded={menuOpen}
            className="p-1 text-white/90 hover:text-[#00c400] cursor-pointer bg-transparent border-0"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <span className="font-display text-[20px] sm:text-[22px] tracking-wide uppercase leading-none text-white">
            Private Room
          </span>

          {menuOpen && (
            <div className="absolute top-8 left-0 z-50 min-w-[230px] border border-white bg-[#151515] shadow-[10px_10px_0_rgba(255,255,255,0.1)]">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenPreferences();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-[15px] font-bold text-white bg-[#151515] hover:bg-white hover:text-black transition-none cursor-pointer text-left whitespace-nowrap"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                Preferences
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onCancel();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-[15px] font-bold text-white bg-[#151515] hover:bg-white hover:text-black transition-none cursor-pointer text-left whitespace-nowrap"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                Back to Play Lisko
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onGoHome();
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-[15px] font-bold text-white bg-black hover:bg-white hover:text-black transition-none cursor-pointer text-left whitespace-nowrap"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                Home
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Centered Content (65% scale) */}
      <form
        onSubmit={onSubmit}
        className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 pb-10 gap-4"
      >
        {/* Padlock Divider */}
        <div className="flex items-center gap-3 w-full max-w-[286px]">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/25" />
          <svg width="22" height="25" viewBox="0 0 24 26" fill="currentColor" className="text-white shrink-0" aria-hidden="true">
            <path d="M17 10V7a5 5 0 0 0-10 0v3H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-1Zm-8 0V7a3 3 0 0 1 6 0v3H9Zm3 5a2 2 0 0 1 1 3.73V21a1 1 0 1 1-2 0v-2.27A2 2 0 0 1 12 15Z" />
          </svg>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/25" />
        </div>

        {/* Title & Subtitle */}
        <div className="text-center space-y-1.5">
          <h1 className="font-display text-[21px] sm:text-[27px] leading-none tracking-[0.4px] uppercase text-white">
            Enter Room Code
          </h1>
          <p className="text-[10px] sm:text-[10.5px] text-[#9e9e9e]">
            Enter the 6-letter code to join the room
          </p>
        </div>

        {/* 6 Letter Slots backed by ONE hidden auto-uppercasing A–Z input */}
        <div
          className="relative flex items-center justify-center gap-[5px] sm:gap-[9px] pt-1 cursor-text"
          onClick={() => inputRef.current?.focus()}
        >
          <input
            ref={inputRef}
            type="text"
            value={clean}
            onChange={(e) => onChange(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 6))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            maxLength={6}
            autoFocus
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-label="6-letter room code"
            className="absolute inset-0 w-full h-full opacity-0 cursor-text"
          />

          {Array.from({ length: 6 }, (_, i) => {
            const ch = clean[i] ?? '';
            const isActive = focused && (i === activeIdx && (clean.length < 6 || i === 5));
            return (
              <div
                key={i}
                className={`w-[32px] h-[39px] sm:w-[50px] sm:h-[58px] rounded-[6px] border-[1.5px] flex items-center justify-center font-display text-[17px] sm:text-[25px] uppercase select-none transition-all ${
                  isActive
                    ? 'border-[#00e000] bg-[#141a14] shadow-[0_0_16px_rgba(0,224,0,0.45),inset_0_0_8px_rgba(0,224,0,0.12)]'
                    : ch
                      ? 'border-white/35 bg-[#161616] text-white'
                      : 'border-white/20 bg-[#141414]'
                }`}
              >
                {ch ? (
                  <span>{ch}</span>
                ) : isActive ? (
                  <span className="animate-blink-cursor w-[2px] h-[18px] sm:h-[29px] rounded-full bg-[#39ff14] shadow-[0_0_6px_#39ff14]" />
                ) : null}
              </div>
            );
          })}
        </div>

        {/* Live Preview / Error */}
        <div className="min-h-[16px] text-center text-[10px]">
          {error ? (
            <span className="text-rose-400 font-semibold">{error}</span>
          ) : preview ? (
            <span className="text-[#8ef27b] font-semibold tabular">
              Room {preview.roomCode} found · {preview.playerCount}/{preview.maxPlayers} players
            </span>
          ) : null}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 w-full max-w-[300px]">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-w-[92px] h-[35px] rounded-[5px] border border-white/35 hover:border-white bg-[#141414] hover:bg-[#1f1f1f] text-white text-[10px] font-bold uppercase tracking-[0.4px] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            Cancel
          </button>

          <button
            type="submit"
            disabled={!canJoin}
            className={`flex-1 min-w-[104px] h-[35px] rounded-[5px] text-white text-[10px] font-bold uppercase tracking-[0.4px] inline-flex items-center justify-center gap-1.5 transition-all ${
              canJoin
                ? 'bg-[#00a800] hover:bg-[#00c400] shadow-[0_0_16px_rgba(0,168,0,0.45)] cursor-pointer'
                : 'bg-[#00a800]/45 text-white/75 cursor-not-allowed'
            }`}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M13 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6v-2h6V5h-6V3Zm-1.3 5.3L15.4 12l-3.7 3.7-1.4-1.4 1.3-1.3H3v-2h8.6l-1.3-1.3 1.4-1.4Z" />
            </svg>
            {busy ? 'Checking…' : 'Join Room'}
          </button>
        </div>

        {preview?.spectators && !preview.locked && preview.phase !== 'GAME_OVER' && (
          <button
            type="button"
            onClick={onWatch}
            disabled={busy}
            className="text-[12px] font-bold text-white underline underline-offset-4 hover:text-[#8ef27b] cursor-pointer bg-transparent border-0 disabled:opacity-50"
          >
            {preview.phase === 'LOBBY' ? 'Watch instead' : 'This game has started. Watch it'}
          </button>
        )}

        {/* Bottom Hint Divider */}
        <div className="flex items-center gap-3 w-full max-w-[364px] pt-2.5 text-[9.5px] text-[#9e9e9e]">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/20" />
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
            Make sure the code is correct
          </span>
          <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/20" />
        </div>
      </form>
    </div>
  );
}
