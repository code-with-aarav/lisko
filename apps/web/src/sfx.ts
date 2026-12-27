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
  start: [[262, 262, 0, 0.1, 0.05], [392, 392, 0.1, 0.1, 0.05], [523, 1047, 0.2, 0.3, 0.055]],
  slow: [[880, 880, 0, 0.08, 0.04, 'square'], [880, 880, 0.14, 0.08, 0.04, 'square'], [880, 880, 0.28, 0.08, 0.04, 'square']],
  risk: [[200, 800, 0, 0.35, 0.05, 'sawtooth'], [800, 1200, 0.3, 0.2, 0.04]],
  kicked: [[500, 90, 0, 0.45, 0.07, 'square']],
  last: [[330, 311, 0, 0.3, 0.045, 'triangle'], [294, 262, 0.3, 0.3, 0.045, 'triangle'], [220, 110, 0.6, 0.8, 0.05, 'triangle']],
} satisfies Record<string, Note[]>;

export type SoundId = keyof typeof SOUNDS;

export function playTone(kind: SoundId, muted: boolean): void {
  if (muted) return;
  shout(kind);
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

/* ---------- Voices: a spoken line, or the group's own clip, at the big moments ---------- */

/** Short lines the group quotes at each other, read out by the browser's own voice. */
const LINES: Partial<Record<SoundId, string[]>> = {
  win: ['Jalwa hai!', 'Ek number!', 'Bole toh jhakaas!'],
  exact: ['Mogambo khush hua!', 'All is well!', 'Kya baat hai!', "How's the josh? High sir!", 'Bahut hard!', 'Ek dum jhakaas!'],
  miss: ['Moye moye.', 'Arre yaar!', 'Control Uday, control.', 'Ye kya ho gaya?', 'Mujhe ghar jaana hai.'],
  victory: ['Jhukega nahi!', 'Don ko pakadna mushkil hi nahi, namumkin hai.', 'Apna time aa gaya!', 'Miracle, miracle!', 'Flower nahi, fire hai main.'],
  defeat: ['Ye dukh kaahe khatam nahi hota?', 'Haar kar jeetne wale ko baazigar kehte hain.', 'Koi na. Agli baar.'],
  void: ['Aayein?', 'Ye kya bawasir bana diye ho?', 'Sab barbaad!'],
  dragon: ['Rishtey mein toh hum tumhare baap lagte hain.', 'Dragon aa gaya!'],
  komodo: ['Mere paas Komodo hai.', 'Komodo! Bhaago!'],
  t_rex: ['Utha le re baba!', 'T-Rex! Raasta do!'],
  ambush: ['Dhokha!', 'Babu bhaiya!', 'Ye toh cheating hai!'],
  hedgehog: ['Ouch! Kaanta laga!'],
  blizzard: ['Thanda thanda, cool cool.', 'Sab ke patte gaye!'],
  golden_egg: ['Paisa hi paisa hoga!', 'Pachees din mein paisa double!'],
  chaos: ['Ab maza aayega na bhidu!', 'Tension lene ka nahi, dene ka.'],
  start: ['Kaun hai ye log? Kahan se aate hain?', 'Picture abhi shuru hui hai, mere dost.'],
  slow: ['Jaldi bol, kal subah Panvel nikalna hai.', 'Tareekh pe tareekh, tareekh pe tareekh!'],
  risk: ['Ek baar jo maine commitment kar di, phir main apne aap ki bhi nahi sunta.', 'Risk hai toh ishq hai.'],
  kicked: ['Nikal. Pehli fursat mein nikal.'],
  last: ['Kya gunda banega re tu?', 'Itna sannata kyun hai, bhai?', 'Mujhe ghar jaana hai.'],
};
/** How often a moment speaks. Anything not listed always does. */
const CHANCE: Partial<Record<SoundId, number>> = { win: 0.35 };

let voicesOn = true;
let clips: Record<string, string> | null = null;
let clipsAsked = false;

export function setVoices(on: boolean): void {
  voicesOn = on;
  if (!on && typeof window !== 'undefined') window.speechSynthesis?.cancel();
}

/** apps/web/public/sounds/sounds.json maps a moment to a clip the group added themselves. */
function loadClips(): void {
  if (clipsAsked || typeof fetch === 'undefined') return;
  clipsAsked = true;
  fetch('/sounds/sounds.json')
    .then((r) => (r.ok && (r.headers.get('content-type') ?? '').includes('json') ? (r.json() as Promise<Record<string, string>>) : null))
    .then((map) => {
      clips = map ?? {};
    })
    .catch(() => {
      clips = {};
    });
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const all = window.speechSynthesis.getVoices();
  return all.find((v) => v.lang === 'hi-IN') ?? all.find((v) => v.lang === 'en-IN') ?? all.find((v) => v.lang.startsWith('en'));
}

/** Moments with no clip file, so they are only asked for once. */
const noClip = new Set<string>();

function speak(kind: SoundId): void {
  const lines = LINES[kind];
  if (!lines || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
  const say = new SpeechSynthesisUtterance(lines[Math.floor(Math.random() * lines.length)]!);
  const voice = pickVoice();
  if (voice) {
    say.voice = voice;
    say.lang = voice.lang;
  }
  say.rate = 1.08;
  say.pitch = 1.25;
  say.volume = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(say);
}

/**
 * Plays the group's own clip for this moment when there is one, and speaks a line when there is not.
 * A clip is found by name (public/sounds/exact.mp3) or through sounds.json.
 */
function shout(kind: SoundId): void {
  if (!voicesOn || typeof window === 'undefined') return;
  if (Math.random() > (CHANCE[kind] ?? 1)) return;
  loadClips();
  const listed = clips?.[kind];
  const file = listed && /^[\w.-]+$/.test(listed) ? listed : `${kind}.mp3`;
  if (noClip.has(file) || typeof Audio === 'undefined') return speak(kind);
  const el = new Audio(`/sounds/${file}`);
  el.volume = 0.85;
  let spoken = false;
  const fallBack = () => {
    if (spoken) return;
    spoken = true;
    noClip.add(file);
    speak(kind);
  };
  el.addEventListener('error', fallBack, { once: true });
  void el.play().catch(fallBack);
}

/* ---------- Music: a small synthesised loop ---------- */

const BPM = 108;
const STEP = 60 / BPM / 2;
/** Sixteen half-beats. 0 is a rest. */
const BASS = [110, 0, 110, 131, 0, 147, 0, 131, 98, 0, 98, 110, 0, 131, 147, 165];
const LEAD = [0, 0, 440, 0, 523, 0, 0, 440, 0, 0, 392, 0, 440, 0, 330, 0];

let musicTimer: number | null = null;
let musicGain: GainNode | null = null;
let nextStepAt = 0;
let step = 0;

function musicNote(audio: AudioContext, out: GainNode, freq: number, at: number, dur: number, vol: number, type: OscillatorType): void {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
  osc.connect(gain);
  gain.connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

function scheduleMusic(): void {
  const audio = ctx;
  if (!audio || !musicGain) return;
  if (nextStepAt < audio.currentTime) nextStepAt = audio.currentTime + 0.05;
  while (nextStepAt < audio.currentTime + 0.3) {
    const i = step % 16;
    if (BASS[i]) musicNote(audio, musicGain, BASS[i]!, nextStepAt, STEP * 0.9, 0.5, 'triangle');
    if (LEAD[i] && Math.floor(step / 16) % 2 === 1) musicNote(audio, musicGain, LEAD[i]!, nextStepAt, STEP * 0.7, 0.16, 'square');
    if (i % 2 === 1) musicNote(audio, musicGain, 6000, nextStepAt, 0.03, 0.08, 'square');
    if (i % 4 === 0) musicNote(audio, musicGain, 60, nextStepAt, 0.12, 0.7, 'sine');
    nextStepAt += STEP;
    step += 1;
  }
}

/** Browsers only allow sound after a tap or a key press, so call this from one. */
export function setMusic(on: boolean): void {
  if (typeof window === 'undefined') return;
  if (!on) {
    if (musicTimer !== null) window.clearInterval(musicTimer);
    musicTimer = null;
    musicGain?.disconnect();
    musicGain = null;
    return;
  }
  const audio = ensureCtx(); // also wakes a context that was waiting for a tap
  if (!audio || musicTimer !== null) return;
  musicGain = audio.createGain();
  musicGain.gain.value = 0.07;
  musicGain.connect(audio.destination);
  step = 0;
  nextStepAt = 0;
  musicTimer = window.setInterval(scheduleMusic, 100);
}
