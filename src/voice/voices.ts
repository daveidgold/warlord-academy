/**
 * Recorded voices. Every spoken line is recorded ahead of time (scripts/record-voices.py)
 * with a free neural voice (Kokoro-82M, Apache 2.0) and shipped as small mp3 files.
 * Each entry names the Kokoro voice, its speed and an optional sound effect.
 * Changing an entry changes its clip keys, so the next recording run re-records those lines.
 */
export interface ClipVoice {
  /** Kokoro voice id, like af_heart. a = American, b = British, f/m = female/male. */
  kokoro: string;
  speed: number;
  /** Post effect: deep/deeper lower the pitch, small raises it, young raises it a little, magic adds an echo, monster is deeper with an echo. */
  fx?: 'deep' | 'deeper' | 'small' | 'young' | 'magic' | 'monster' | 'stone';
}

export const VOICES = {
  narrator: { kokoro: 'af_heart', speed: 0.9 },
  wizard: { kokoro: 'bm_george', speed: 0.85, fx: 'magic' },
  elderWoman: { kokoro: 'bf_alice', speed: 0.85 },
  elderMan: { kokoro: 'bm_fable', speed: 0.85 },
  wolf: { kokoro: 'am_fenrir', speed: 0.95, fx: 'deep' },
  wolfCaptain: { kokoro: 'am_onyx', speed: 0.85, fx: 'deep' },
  bear: { kokoro: 'am_michael', speed: 0.85, fx: 'deep' },
  hero: { kokoro: 'am_echo', speed: 1.08, fx: 'young' },
  squirrel: { kokoro: 'af_bella', speed: 1.05, fx: 'small' },
  trader: { kokoro: 'am_eric', speed: 0.95 },
  stone: { kokoro: 'bm_lewis', speed: 0.8, fx: 'stone' },
  captain: { kokoro: 'af_kore', speed: 0.95 },
  headwoman: { kokoro: 'bf_isabella', speed: 0.85 },
  duck: { kokoro: 'af_nova', speed: 1.0, fx: 'small' },
  trickster: { kokoro: 'am_puck', speed: 1.05 },
  generalBear: { kokoro: 'am_fenrir', speed: 0.85, fx: 'deeper' },
  monkey: { kokoro: 'af_river', speed: 1.05, fx: 'small' },
  deer: { kokoro: 'af_aoede', speed: 0.9 },
  shrine: { kokoro: 'bm_daniel', speed: 0.85, fx: 'magic' },
  senator: { kokoro: 'bf_emma', speed: 0.9 },
  bird: { kokoro: 'af_jessica', speed: 1.05, fx: 'small' },
  rat: { kokoro: 'am_puck', speed: 1.1, fx: 'small' },
  bull: { kokoro: 'am_onyx', speed: 0.8, fx: 'deeper' },
  porcupine: { kokoro: 'af_sarah', speed: 1.0, fx: 'small' },
  ibex: { kokoro: 'am_liam', speed: 1.0 },
  dolphin: { kokoro: 'af_sky', speed: 1.05, fx: 'small' },
  snake: { kokoro: 'am_adam', speed: 0.95 },
  lion: { kokoro: 'am_michael', speed: 0.8, fx: 'deeper' },
  warlord: { kokoro: 'am_onyx', speed: 0.75, fx: 'monster' },
  warlordAngry: { kokoro: 'am_fenrir', speed: 0.8, fx: 'monster' },
  owl: { kokoro: 'bf_lily', speed: 0.95 },
  tortoise: { kokoro: 'bm_lewis', speed: 0.75 },
} satisfies Record<string, ClipVoice>;

export type VoiceName = keyof typeof VOICES;

/** Stable id for a voice: changes whenever its settings change. */
export const voiceSpec = (name: VoiceName): string => {
  const v: ClipVoice = VOICES[name];
  return `${v.kokoro}@${v.speed}${v.fx ? '+' + v.fx : ''}`;
};
