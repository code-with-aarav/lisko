import { useEffect, useState } from 'react';
import type { GifResult, RoomChatMessage } from '@lisko/shared';
import { useClientConfig } from '../hooks/useClientConfig';

const gifUrl = (id: string) => `https://media.giphy.com/media/${id}/200w.gif`;

export function ChatLine({ message }: { message: Pick<RoomChatMessage, 'senderName' | 'text' | 'gifId' | 'spectator'> }) {
  return (
    <div className="text-ink break-words">
      <strong className="text-ink">{message.senderName}</strong>
      {message.spectator && <span className="text-[10.5px] text-ink/70"> (watching)</span>}
      <strong className="text-ink">:</strong> {message.text}
      {message.gifId && (
        <img src={gifUrl(message.gifId)} alt="GIF" loading="lazy" className="mt-1 max-w-[160px] max-h-[130px] " />
      )}
    </div>
  );
}

/** Button plus search grid. Renders nothing when the server has no GIPHY key. */
export function GifButton({ onPick }: { onPick: (gifId: string) => void }) {
  const { gifs: enabled } = useClientConfig();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GifResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/gifs?q=${encodeURIComponent(query.trim())}`);
        const data = (await res.json()) as { gifs?: GifResult[]; message?: string };
        if (cancelled) return;
        setResults(data.gifs ?? []);
        setError(res.ok ? null : (data.message ?? 'GIF search is not available right now.'));
      } catch {
        if (!cancelled) setError('GIF search is not available right now.');
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  if (!enabled) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Send a GIF"
        aria-expanded={open}
        className="px-1.5 py-1 border border-ink hover:border-ink text-[10px] font-bold leading-none text-ink cursor-pointer bg-transparent"
      >
        GIF
      </button>
      {open && (
        <div role="dialog" aria-label="GIF search" className="absolute bottom-full left-0 right-0 z-50 mb-2 border border-ink bg-white p-2 space-y-2 shadow-[6px_6px_0_#0A0A0A]">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault();
              if (e.key === 'Escape') setOpen(false);
            }}
            maxLength={50}
            placeholder="Search GIFs…"
            aria-label="Search GIFs"
            className="w-full border border-ink bg-ink/70 px-2.5 py-1.5 text-[12.5px] text-ink focus:outline-none focus:border-ink"
          />
          <div className="grid grid-cols-3 gap-1.5 max-h-[190px] overflow-y-auto">
            {results.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  onPick(g.id);
                  setOpen(false);
                }}
                className="cursor-pointer overflow-hidden border-0 p-0 bg-ink/5"
              >
                <img src={gifUrl(g.id)} alt={g.title} loading="lazy" className="w-full h-[70px] object-cover" />
              </button>
            ))}
          </div>
          <p className="text-[10px] text-ink/70">{error ?? 'Powered by GIPHY'}</p>
        </div>
      )}
    </>
  );
}
