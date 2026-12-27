import type { TableFx } from '@lisko/shared';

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

/** [start frequency, end frequency, delay s, duration s, volume, waveform] */
type Note = [from: number, to: number, at: number, dur: number, vol: number, type?: OscillatorType];

/** Everything is synthesised: no audio files to download or license. */
const SOUNDS = {
  card: [[320, 220, 0, 0.06, 0.05]],
  turn: [[520, 680, 0, 0.14, 0.04]],
  win: [[440, 660, 0, 0.18, 0.05]],
  void: [[220, 120, 0, 0.25, 0.06, 'triangle'], [160, 60, 0.12, 0.4, 0.06, 'triangle']],
  chat: [[720, 480, 0, 0.045, 0.045]],
  tick: [[1050, 1000, 0, 0.03, 0.04, 'square']],
  exact: [[523, 523, 0, 0.12, 0.05], [659, 659, 0.1, 0.12, 0.05], [784, 784, 0.2, 0.26, 0.055]],
  miss: [[196, 185, 0, 0.16, 0.04, 'sawtooth'], [147, 131, 0.17, 0.28, 0.04, 'sawtooth']],
  victory: [[523, 523, 0, 0.14, 0.05], [659, 659, 0.13, 0.14, 0.05], [784, 784, 0.26, 0.14, 0.05], [1047, 1047, 0.39, 0.5, 0.06]],
  defeat: [[392, 370, 0, 0.22, 0.045, 'triangle'], [330, 311, 0.22, 0.22, 0.045, 'triangle'], [262, 220, 0.44, 0.5, 0.05, 'triangle']],
  special: [[600, 900, 0, 0.09, 0.035], [900, 1200, 0.07, 0.1, 0.03]],
  dragon: [[90, 55, 0, 0.45, 0.09, 'sawtooth'], [180, 80, 0.05, 0.35, 0.05, 'sawtooth']],
  komodo: [[70, 45, 0, 0.6, 0.1, 'sawtooth'], [440, 880, 0.2, 0.3, 0.04]],
  ambush: [[900, 120, 0, 0.08, 0.07, 'square'], [140, 70, 0.09, 0.16, 0.08, 'square']],
  hedgehog: [[1200, 300, 0, 0.07, 0.04, 'square'], [1000, 250, 0.08, 0.07, 0.04, 'square']],
  egg: [[700, 1100, 0, 0.05, 0.05, 'triangle'], [500, 1000, 0.1, 0.16, 0.045]],
  golden_egg: [[784, 1175, 0, 0.08, 0.05], [988, 1480, 0.1, 0.1, 0.045], [1175, 1760, 0.2, 0.22, 0.045]],
  blizzard: [[1600, 500, 0, 0.5, 0.025, 'sawtooth'], [1300, 400, 0.15, 0.5, 0.025, 'sawtooth']],
  t_rex: [[130, 60, 0, 0.5, 0.09, 'sawtooth'], [65, 50, 0.3, 0.35, 0.09, 'square']],
  trump_storm: [[300, 900, 0, 0.3, 0.05, 'triangle'], [900, 350, 0.25, 0.35, 0.05, 'triangle']],
  chaos: [[196, 392, 0, 0.12, 0.06, 'square'], [392, 784, 0.12, 0.12, 0.05, 'square'], [784, 1568, 0.24, 0.4, 0.05]],
  armadillo: [[300, 600, 0, 0.1, 0.045, 'triangle'], [300, 600, 0.12, 0.1, 0.045, 'triangle']],
} satisfies Record<string, Note[]>;

export type SoundId = keyof typeof SOUNDS;

export function playTone(kind: SoundId, muted: boolean): void {
  if (muted) return;
  const audio = ensureCtx();
  if (!audio) return;
  for (const [from, to, at, dur, vol, type] of SOUNDS[kind] as Note[]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.connect(gain);
    gain.connect(audio.destination);
    const start = audio.currentTime + at;
    osc.type = type ?? 'sine';
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + dur);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }
}

/** A voided trick already has its own sound when the trick ends. */
export function playFx(fx: TableFx, muted: boolean): void {
  if (fx !== 'salamander') playTone(fx, muted);
}
