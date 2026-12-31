import { settings } from './settings';

/** Tiny synthesized sound effects with WebAudio: no audio files to download. */
let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  if (!settings().sound) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** The game's audio, or null while sound is off. */
export const audio = ac;

function tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; at?: number; slide?: number } = {}) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + (opts.at ?? 0);
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = opts.type ?? 'square';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.slide) osc.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
  gain.gain.setValueAtTime(opts.vol ?? 0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur: number, vol = 0.12) {
  const a = ac();
  if (!a) return;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource();
  const gain = a.createGain();
  gain.gain.value = vol;
  src.buffer = buf;
  src.connect(gain).connect(a.destination);
  src.start();
}

export const sfx = {
  click: () => tone(660, 0.05, { vol: 0.04 }),
  step: () => tone(300, 0.06, { type: 'triangle', vol: 0.06 }),
  hit: () => { noise(0.12); tone(140, 0.12, { slide: 60 }); },
  bigHit: () => { noise(0.3, 0.2); tone(200, 0.3, { slide: 40, vol: 0.12 }); tone(90, 0.35, { type: 'sawtooth', vol: 0.08 }); },
  heal: () => [523, 659, 784].forEach((f, i) => tone(f, 0.18, { type: 'sine', at: i * 0.08, vol: 0.07 })),
  correct: () => [659, 880, 1175].forEach((f, i) => tone(f, 0.15, { type: 'triangle', at: i * 0.09, vol: 0.09 })),
  wrong: () => tone(330, 0.25, { type: 'sine', slide: 220, vol: 0.07 }),
  shoot: () => { tone(900, 0.07, { type: 'triangle', slide: 300, vol: 0.06 }); noise(0.08, 0.05); },
  swoosh: () => noise(0.14, 0.07),
  power: () => tone(220, 0.4, { type: 'sawtooth', slide: 880, vol: 0.06 }),
  victory: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.22, { type: 'triangle', at: i * 0.14, vol: 0.09 })),
  defeat: () => [392, 330, 262].forEach((f, i) => tone(f, 0.3, { type: 'sine', at: i * 0.2, vol: 0.08 })),
};
