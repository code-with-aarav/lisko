interface NamePromptModalProps {
  title: string;
  subtitle: string;
  value: string;
  busy?: boolean;
  error?: string | null;
  submitLabel: string;
  busyLabel?: string;
  onChange: (next: string) => void;
  onRandomize: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function NamePromptModal({
  title,
  subtitle,
  value,
  busy = false,
  error = null,
  submitLabel,
  busyLabel = 'Joining…',
  onChange,
  onRandomize,
  onSubmit,
  onClose,
}: NamePromptModalProps) {
  return (
    <div className="fixed inset-0 z-80 flex items-center justify-center p-6 bg-black/92 text-white">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="fixed top-4 right-4 w-9 h-9 rounded-full bg-black border border-[#2a2a2a] hover:border-[#00a800] text-white flex items-center justify-center cursor-pointer"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      <form onSubmit={onSubmit} className="w-full max-w-[360px] space-y-5">
        <div className="space-y-1.5">
          <h2 className="font-display text-[36px] leading-none uppercase">{title}</h2>
          <p className="text-[15px] text-[#d4d4d4]">{subtitle}</p>
        </div>

        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={20}
          autoFocus
          placeholder="New player"
          className="w-full rounded-[4px] border-[1.5px] border-[#00a800] bg-[#1a1a1a] px-3.5 py-2.5 text-[15px] text-white placeholder:text-[#8a8a8a] focus:outline-none focus:ring-1 focus:ring-[#00c400]"
        />

        {error && (
          <div className="rounded-[4px] border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs text-rose-400">
            {error}
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRandomize}
            className="inline-flex items-center gap-2 rounded-[4px] bg-[#1e1e1e] hover:bg-[#2c2c2c] text-white text-[13px] font-bold uppercase tracking-[0.4px] px-4 py-2.5 cursor-pointer"
          >
            Make me one
          </button>

          <button
            type="submit"
            disabled={!value.trim() || busy}
            className={`inline-flex items-center gap-1.5 rounded-[4px] text-white text-[13px] font-bold uppercase tracking-[0.4px] px-5 py-2.5 transition-colors ${
              value.trim() && !busy
                ? 'bg-[#00a800] hover:bg-[#00c400] cursor-pointer'
                : 'bg-[#8a8a8a] cursor-not-allowed'
            }`}
          >
            {busy ? busyLabel : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
