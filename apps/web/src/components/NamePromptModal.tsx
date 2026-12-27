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
    <div className="fixed inset-0 z-80 flex items-center justify-center p-6 bg-sun text-ink overflow-hidden">
      <div aria-hidden="true" className="lk-sunrays" style={{ ['--rays' as string]: '#FFD000' }} />
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="fixed top-4 right-4 w-9 h-9 rounded-full bg-white border border-ink hover:border-ink text-ink flex items-center justify-center cursor-pointer"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      <form onSubmit={onSubmit} className="lk-pop relative w-full max-w-[400px] space-y-5 -rotate-1 border-[6px] border-ink bg-white p-6 shadow-[10px_10px_0_#0A0A0A]">
        <div className="space-y-1.5">
          <h2 className="font-display text-[56px] leading-none ">{title}</h2>
          <p className="text-[15px] text-ink/70">{subtitle}</p>
        </div>

        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={20}
          autoFocus
          placeholder="New player"
          className="w-full border-[1.5px] border-ink bg-white px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink/70 focus:outline-none focus:ring-1 focus:ring-ink"
        />

        {error && (
          <div className=" border border-ink bg-sun px-3 py-2 text-xs text-ink">
            {error}
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRandomize}
            className="inline-flex items-center gap-2 bg-white hover:bg-[#2c2c2c] text-ink text-[13px] font-bold px-4 py-2.5 cursor-pointer"
          >
            Make me one
          </button>

          <button
            type="submit"
            disabled={!value.trim() || busy}
            className={`inline-flex items-center gap-1.5  text-white text-[13px] font-bold uppercase tracking-[0.4px] px-5 py-2.5 transition-colors ${
              value.trim() && !busy
                ? 'bg-hot hover:bg-hot cursor-pointer'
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
