import type { ReactNode } from 'react';

/** The black strip across the top of every page outside a room. */
export function TopBar({ onHome, children }: { onHome: () => void; children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 flex items-stretch justify-between bg-ink text-white h-[52px]">
      <button
        type="button"
        onClick={onHome}
        aria-label="Lisko home"
        className="px-5 bg-transparent border-0 text-hot text-[26px] font-black cursor-pointer transition-[font-stretch] duration-300 hover:[font-stretch:150%]"
        style={{ fontStretch: '125%' }}
      >
        LISKO
      </button>
      <div className="flex items-stretch">{children}</div>
    </header>
  );
}

export function TopBarButton({ onClick, children, tone = 'sun' }: { onClick: () => void; children: ReactNode; tone?: 'sun' | 'ink' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-5 border-0 text-[16px] font-black cursor-pointer transition-[font-stretch] duration-300 hover:[font-stretch:135%] ${
        tone === 'sun' ? 'bg-sun text-ink' : 'bg-ink text-white'
      }`}
    >
      {children}
    </button>
  );
}
