import { useEffect, useRef, useState } from 'react';

export type SidebarAction = 'home' | 'learn' | 'preferences' | 'about' | 'play' | 'leaderboard';

interface SidebarProps {
  active: SidebarAction;
  onlineCount: number;
  inRoom: boolean;
  onSelect: (action: SidebarAction) => void;
}

export function Sidebar({ active, onlineCount, inRoom, onSelect }: SidebarProps) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const ref = useRef<HTMLElement | null>(null);

  const expanded = pinned || (hovered && !dismissed);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (pinned && ref.current && !ref.current.contains(e.target as Node)) {
        setPinned(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [pinned]);

  const handleToggle = () => {
    if (expanded) {
      setPinned(false);
      setDismissed(true);
    } else {
      setDismissed(false);
      setPinned(true);
    }
  };

  const pick = (action: SidebarAction) => {
    onSelect(action);
    setPinned(false);
    setDismissed(true);
  };

  return (
    <aside
      ref={ref}
      onMouseEnter={() => {
        setHovered(true);
        setDismissed(false);
      }}
      onMouseLeave={() => {
        setHovered(false);
        setDismissed(false);
      }}
      className={`lisko-sidebar ${expanded ? 'expanded' : ''}`}
    >
      <div className="lisko-sidebar-header">
        <button
          type="button"
          onClick={handleToggle}
          aria-label="Toggle Menu"
          aria-expanded={expanded}
          className="w-6 h-6 flex items-center justify-center text-white opacity-90 hover:opacity-100 cursor-pointer bg-transparent border-0"
        >
          {expanded ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          )}
        </button>
      </div>

      <nav className="flex flex-col pt-2 gap-1.5 flex-1">
        <button type="button" onClick={() => pick('home')} className={`lisko-nav-item ${active === 'home' ? 'active' : ''}`}>
          <span className="w-6 h-6 shrink-0 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </span>
          <span className="lisko-nav-label">Home</span>
        </button>

        <button type="button" onClick={() => pick('learn')} className={`lisko-nav-item ${active === 'learn' ? 'active' : ''}`}>
          <span className="w-6 h-6 shrink-0 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </span>
          <span className="lisko-nav-label">Learn to play</span>
        </button>

        <button type="button" onClick={() => pick('about')} className={`lisko-nav-item ${active === 'about' ? 'active' : ''}`}>
          <span className="w-6 h-6 shrink-0 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </span>
          <span className="lisko-nav-label">About</span>
        </button>

        <button type="button" onClick={() => pick('leaderboard')} className={`lisko-nav-item ${active === 'leaderboard' ? 'active' : ''}`}>
          <span className="w-6 h-6 shrink-0 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
              <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
            </svg>
          </span>
          <span className="lisko-nav-label">Leaderboard</span>
        </button>

        <button
          type="button"
          onClick={() => pick('play')}
          className={`lisko-nav-item mt-1 !h-[52px] font-bold hover:!bg-[#00a800] hover:!text-white ${
            active === 'play' ? 'active' : ''
          }`}
        >
          <span className="w-6 h-6 shrink-0 flex items-center justify-center">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          </span>
          <span className="lisko-nav-label">Play</span>
        </button>

        <div className="h-[44px]" />

        <div className="lisko-nav-item cursor-default hover:bg-transparent">
          <span className="w-6 h-6 shrink-0 flex flex-col items-center justify-center">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#9e9e9e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            <span className="text-[10px] font-bold text-[#00a800] leading-none mt-0.5 tabular">{onlineCount}</span>
          </span>
          <span className="lisko-nav-label text-[#8a8a8a]">
            {inRoom ? 'Online' : 'Rooms'}
          </span>
        </div>

        <button type="button" onClick={() => pick('preferences')} className={`lisko-nav-item ${active === 'preferences' ? 'active' : ''}`}>
          <span className="w-6 h-6 shrink-0 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </span>
          <span className="lisko-nav-label">Preferences</span>
        </button>
      </nav>
    </aside>
  );
}
