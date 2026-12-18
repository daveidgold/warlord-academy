/**
 * Plays pre-recorded voice clips. Lines are matched by a hash of the voice and the sentence,
 * so any sentence that was recorded plays as a clip, whatever code produced it.
 * Sentences with numbers that were not recorded whole are stitched from number clips
 * and the words between them. Anything else falls back to the device voice.
 */
import { voiceSpec, VoiceName } from './voices';

/** cyrb53: small, fast 53-bit string hash. Shared with the recording script. */
export function hash(str: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Clip key for a whole sentence. */
export const sentenceKey = (voice: VoiceName, sentence: string) => hash(`${voiceSpec(voice)}|${norm(sentence)}`);
/** Clip key for a number token like "47" or "3s". */
export const numberKey = (voice: VoiceName, token: string) => hash(`${voiceSpec(voice)}|#${token}`);
/** Clip key for the words between numbers. */
export const fragmentKey = (voice: VoiceName, frag: string) => hash(`${voiceSpec(voice)}|~${frag}`);

/** Split already-speakable text into sentences, the same way for recording and playback. */
export const sentences = (text: string): string[] =>
  (text.match(/[^.!?]+[.!?]*/g) ?? [text]).map(norm).filter((s) => /[A-Za-z0-9]/.test(s));

export type Chunk = { num: string } | { frag: string };

/** Break a sentence with numbers into number tokens and the word pieces between them. */
export function chunks(sentence: string): Chunk[] {
  const out: Chunk[] = [];
  for (const part of norm(sentence).replace(/=/g, ' equals ').split(/(\d+(?:s\b)?)/)) {
    if (/^\d/.test(part)) out.push({ num: part });
    else {
      const frag = part.replace(/^[^A-Za-z]+/, '').replace(/[\s,;:(]+$/, '').trim();
      if (/[A-Za-z]/.test(frag)) out.push({ frag });
    }
  }
  return out;
}

export const hasNumber = (s: string) => /\d/.test(s);

// ---------- playback ----------

let manifest: Set<string> | null = null;
/** Published builds pack clips into bundles: key -> [pack, offset, length]. */
let packed: Record<string, [number, number, number]> | null = null;
const packs = new Map<number, Promise<ArrayBuffer>>();
let ctx: AudioContext | null = null;
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let base = 'voice/';

/** Load the clip list. Missing (single-file build, offline before first load) means device voice only. */
export async function loadClips(dir = 'voice/'): Promise<number> {
  base = dir;
  try {
    const r = await fetch(`${base}index.json`);
    if (!r.ok) throw new Error(String(r.status));
    packed = await r.json();
    manifest = new Set(Object.keys(packed!));
  } catch {
    try {
      // Dev server: one file per clip.
      const r = await fetch(`${base}manifest.json`);
      if (!r.ok) throw new Error(String(r.status));
      manifest = new Set<string>(await r.json());
    } catch {
      manifest = new Set();
    }
  }
  return manifest.size;
}

export const clipsReady = () => !!manifest && manifest.size > 0 && !!audioContext();

function audioContext(): AudioContext | null {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

/** iPad and Safari only allow sound after a tap: wake the audio on the first one. */
export function unlockAudio(): void {
  const c = audioContext();
  if (c && c.state !== 'running') void c.resume();
}

/** Which clips play a sentence, or null if it has to use the device voice. */
export function planSentence(voice: VoiceName, sentence: string, have: (k: string) => boolean = (k) => !!manifest?.has(k)): string[] | null {
  const whole = sentenceKey(voice, sentence);
  if (have(whole)) return [whole];
  // Answer choices: the letter, then the choice on its own ("A: castle").
  const choice = /^([A-D]): (.+)$/.exec(sentence);
  if (choice) {
    const letter = fragmentKey(voice, choice[1]);
    const rest = planSentence(voice, choice[2], have);
    return have(letter) && rest ? [letter, ...rest] : null;
  }
  if (!hasNumber(sentence)) return null;
  const keys: string[] = [];
  for (const c of chunks(sentence)) {
    const k = 'num' in c ? numberKey(voice, c.num) : fragmentKey(voice, c.frag);
    if (!have(k)) return null;
    keys.push(k);
  }
  return keys.length ? keys : null;
}

const get = (url: string) => fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))));

/** The mp3 bytes of one clip, from its pack or its own file. */
function bytes(key: string): Promise<ArrayBuffer> {
  const at = packed?.[key];
  if (!at) return get(`${base}${key}.mp3`);
  const [n, off, len] = at;
  let pk = packs.get(n);
  if (!pk) {
    pk = get(`${base}p${n}.mp3`);
    pk.catch(() => packs.delete(n));
    packs.set(n, pk);
  }
  // decodeAudioData takes ownership of its buffer, so hand it a copy of the slice.
  return pk.then((b) => b.slice(off, off + len));
}

function load(key: string): Promise<AudioBuffer | null> {
  let p = buffers.get(key);
  if (!p) {
    const c = audioContext()!;
    p = bytes(key)
      .then((b) => new Promise<AudioBuffer>((res, rej) => c.decodeAudioData(b, res, rej)))
      .catch(() => { buffers.delete(key); return null; });
    buffers.set(key, p);
  }
  return p;
}

/** A sentence played from clips, or on the device voice. `text` is the fallback if a clip can't load. */
export type Step = { clips: string[]; text: string } | { device: string };

let gen = 0;
let current: AudioBufferSourceNode | null = null;

export function stopClips(): void {
  gen++;
  try { current?.stop(); } catch { /* already stopped */ }
  current = null;
}

/** Play steps in order. Device steps call sayOnDevice and wait for it. */
export async function playSteps(steps: Step[], sayOnDevice: (text: string) => Promise<void>, volume = 0.9): Promise<void> {
  stopClips();
  const my = gen;
  const c = audioContext();
  if (!c) return;
  if (c.state !== 'running') await c.resume().catch(() => undefined);
  // Start every download now so there are no gaps between sentences.
  for (const s of steps) if ('clips' in s) s.clips.forEach((k) => void load(k));
  const gain = c.createGain();
  gain.gain.value = volume;
  gain.connect(c.destination);
  for (const s of steps) {
    if (my !== gen) return;
    if ('device' in s) { await sayOnDevice(s.device); continue; }
    const bufs = await Promise.all(s.clips.map(load));
    if (my !== gen) return;
    // A clip that can't load (offline before its pack was fetched) uses the device voice, never silence.
    if (bufs.some((b) => !b)) { await sayOnDevice(s.text); continue; }
    for (const buf of bufs) {
      if (my !== gen) return;
      await new Promise<void>((done) => {
        const src = c.createBufferSource();
        src.buffer = buf;
        src.connect(gain);
        src.onended = () => done();
        current = src;
        src.start();
      });
    }
    await new Promise((r) => setTimeout(r, 140));
  }
}
