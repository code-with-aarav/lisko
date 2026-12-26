let ctx: AudioContext | null = null;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

export function playTone(kind: 'card' | 'turn' | 'win' | 'void' | 'chat', muted: boolean): void {
  if (muted) return;
  const audio = ensureCtx();
  if (!audio) return;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.connect(gain);
  gain.connect(audio.destination);
  const now = audio.currentTime;
  const specs = {
    card: { f1: 320, f2: 220, dur: 0.06, vol: 0.05 },
    turn: { f1: 520, f2: 680, dur: 0.14, vol: 0.04 },
    win: { f1: 440, f2: 660, dur: 0.18, vol: 0.05 },
    void: { f1: 220, f2: 120, dur: 0.25, vol: 0.06 },
    chat: { f1: 720, f2: 480, dur: 0.045, vol: 0.045 },
  }[kind];
  osc.type = kind === 'void' ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(specs.f1, now);
  osc.frequency.exponentialRampToValueAtTime(specs.f2, now + specs.dur);
  gain.gain.setValueAtTime(specs.vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + specs.dur);
  osc.start(now);
  osc.stop(now + specs.dur + 0.02);
}
