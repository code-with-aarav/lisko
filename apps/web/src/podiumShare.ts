import type { Superlative } from '@lisko/shared';

export interface PodiumRecap {
  heading: string;
  rows: Array<{ rank: number; name: string; score: number; exactBids: number }>;
  rounds: number;
  duration: string | null;
  awards: Superlative[];
}

const MEDALS = ['🥇', '🥈', '🥉'];

export function recapText(r: PodiumRecap): string {
  return [
    `🦎 Lisko — ${r.heading}`,
    ...r.rows.map((p) => `${MEDALS[p.rank - 1] ?? `#${p.rank}`} ${p.name}: ${p.score} pts (${p.exactBids}/${r.rounds} exact)`),
    ...(r.awards.length ? ['', ...r.awards.map((a) => `🏅 ${a.title}: ${a.names.join(' & ')} (${a.detail})`)] : []),
    ...(r.duration ? ['', `⏱ ${r.duration}`] : []),
  ].join('\n');
}

/** Shortens with an ellipsis so long names never run into the score. */
function fit(c: CanvasRenderingContext2D, text: string, max: number): string {
  if (c.measureText(text).width <= max) return text;
  let cut = text;
  while (cut && c.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut}…`;
}

export async function recapImage(r: PodiumRecap): Promise<Blob | null> {
  await document.fonts?.ready;
  const W = 1000;
  const H = 210 + r.rows.length * 84 + (r.awards.length ? 60 + r.awards.length * 46 : 0) + 50;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.fillStyle = '#151515';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#00a800';
  c.fillRect(0, 0, W, 12);
  c.textBaseline = 'middle';
  c.fillStyle = '#fff';
  c.font = '48px Bungee, sans-serif';
  c.fillText('LISKO', 50, 78);
  c.font = '28px "Miriam Libre", sans-serif';
  c.fillStyle = '#c5c5c5';
  c.fillText(fit(c, r.duration ? `${r.heading} · ${r.duration}` : r.heading, W - 100), 50, 135);
  let y = 210;
  for (const p of r.rows) {
    c.fillStyle = p.rank === 1 ? '#5a4d00' : '#242424';
    c.fillRect(50, y - 34, W - 100, 70);
    c.fillStyle = '#fff';
    c.font = 'bold 32px "Miriam Libre", sans-serif';
    c.fillText(`#${p.rank}`, 74, y);
    c.fillText(fit(c, p.name, 440), 150, y);
    c.textAlign = 'right';
    c.fillText(`${p.score}`, W - 74, y);
    c.font = '22px "Miriam Libre", sans-serif';
    c.fillStyle = '#c5c5c5';
    c.fillText(`${p.exactBids}/${r.rounds} exact`, W - 200, y);
    c.textAlign = 'left';
    y += 84;
  }
  if (r.awards.length) {
    y += 10;
    for (const a of r.awards) {
      c.font = 'bold 25px "Miriam Libre", sans-serif';
      c.fillStyle = '#ffdd00';
      c.fillText(a.title, 50, y);
      c.fillStyle = '#fff';
      c.font = '25px "Miriam Libre", sans-serif';
      c.fillText(fit(c, `${a.names.join(' & ')} — ${a.detail}`, W - 350), 300, y);
      y += 46;
    }
  }
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/** Phones open the share sheet; elsewhere the image is downloaded. */
export async function shareRecapImage(r: PodiumRecap): Promise<'shared' | 'downloaded' | 'failed'> {
  const blob = await recapImage(r);
  if (!blob) return 'failed';
  const file = new File([blob], 'lisko-podium.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: recapText(r) });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'shared'; // closed by the player
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}
