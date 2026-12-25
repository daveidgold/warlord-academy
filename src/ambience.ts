import { audio } from './sfx';

/** What the hero can hear right now, each from 0 to 1. */
export interface Heard { wind: number; water: number; rain: number; night: number; birds: number }

/**
 * Soft nature sounds for the world map, made with WebAudio: wind, water that gets louder near the
 * shore, rain, birdsong by day, crickets by night, and thunder. No audio files.
 */
export function createAmbience() {
  let ctx: AudioContext | null = null, master: GainNode | null = null, buf: AudioBuffer | null = null;
  const loops: Record<'wind' | 'water' | 'rain', GainNode | null> = { wind: null, water: null, rain: null };
  let next = 0, quiet = true, nextBird = 2, nextCricket = 0, clock = 0;

  function start(a: AudioContext) {
    ctx = a;
    master = a.createGain(); master.gain.value = 0; master.connect(a.destination);
    const len = a.sampleRate * 4; buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const loop = (type: BiquadFilterType, freq: number, q: number, lfo: number, depth: number) => {
      const src = a.createBufferSource(); src.buffer = buf; src.loop = true;
      const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = a.createGain(); g.gain.value = 0;
      const o = a.createOscillator(), og = a.createGain(); o.frequency.value = lfo; og.gain.value = depth; o.connect(og).connect(f.frequency); o.start();
      src.connect(f).connect(g).connect(master!); src.start(0, Math.random() * 3); nodes.push(src, o);
      return g;
    };
    loops.wind = loop('bandpass', 380, 0.9, 0.11, 190);
    loops.water = loop('bandpass', 900, 0.7, 0.23, 350);
    loops.rain = loop('highpass', 2400, 0.3, 0.05, 300);
  }
  const nodes: AudioScheduledSourceNode[] = [];
  // frames stop while the tab is hidden but audio does not, so go quiet right away; the next tick brings it back
  const onHide = () => { if (document.hidden && ctx && master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.1); };
  document.addEventListener('visibilitychange', onHide);
  function chirp(from: number, to: number, at: number, dur: number, vol: number, pan: number) {
    if (!ctx || !master) return;
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    o.type = 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    p.pan.value = pan; o.connect(g).connect(p).connect(master); o.start(t); o.stop(t + dur + 0.02);
  }

  return {
    tick(dt: number, h: Heard) {
      clock += dt;
      if (clock < next) return;
      next = clock + 0.2;
      const a = audio(); // null while sound is off
      if (a && !ctx) start(a);
      if (!ctx || !master) return;
      const t = ctx.currentTime;
      // step back while someone is talking or a question is open
      const busy = !!document.querySelector('.dialogue, .modal');
      master.gain.setTargetAtTime(a && !document.hidden ? (busy ? 0.3 : 1) : 0, t, 0.4);
      quiet = !a || busy || ctx.state !== 'running';
      loops.wind?.gain.setTargetAtTime(0.02 + h.wind * 0.045, t, 1);
      loops.water?.gain.setTargetAtTime(h.water * 0.05, t, 0.6);
      loops.rain?.gain.setTargetAtTime(h.rain * 0.05, t, 1);
      if (quiet) return;
      if (clock > nextBird) {
        nextBird = clock + 2 + Math.random() * 6;
        if (Math.random() < h.birds) {
          const base = 2300 + Math.random() * 1700, pan = Math.random() * 1.6 - 0.8, n = 2 + Math.floor(Math.random() * 4), up = Math.random() > 0.5 ? 1.25 : 0.8;
          for (let i = 0; i < n; i++) chirp(base * (1 + 0.06 * (i % 2)), base * up, i * 0.13, 0.1, 0.018, pan);
        }
      }
      if (clock > nextCricket && h.night > 0.5) {
        nextCricket = clock + 0.7 + Math.random() * 0.9;
        const pan = Math.random() * 1.6 - 0.8; for (let i = 0; i < 3; i++) chirp(4300, 4400, i * 0.055, 0.04, 0.009 * h.night, pan);
      }
    },
    thunder(after: number) {
      if (!ctx || !master || !buf || quiet) return;
      const t = ctx.currentTime + after, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buf; s.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(320, t); f.frequency.exponentialRampToValueAtTime(60, t + 3);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + 3.3);
    },
    stop() {
      document.removeEventListener('visibilitychange', onHide);
      if (!ctx || !master) return;
      const m = master, t = ctx.currentTime; m.gain.setTargetAtTime(0, t, 0.15);
      for (const n of nodes) n.stop(t + 1);
      setTimeout(() => m.disconnect(), 1200);
      ctx = master = null;
    },
  };
}
