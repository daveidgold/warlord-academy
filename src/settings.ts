export interface Settings {
  sound: boolean;
  autoRead: boolean;
  /** Character voices in story scenes. */
  voiceDialogue: boolean;
  /** Voice chosen for reading questions; empty means pick the calmest automatically. */
  voiceName: string;
  /** Recorded neural voices, or the device's own voices. */
  voiceMode: 'recorded' | 'device';
  /** How clever enemies are. */
  aiLevel: 'smart' | 'easy';
  /** fancy: the 3D board; classic: the older tilted board; simple: flat board for old devices. */
  graphics: 'fancy' | 'classic' | 'simple';
  camera: boolean;
}

const KEY = 'warlord-academy-settings';
const defaults: Settings = { sound: true, autoRead: false, voiceDialogue: true, voiceName: '', voiceMode: 'recorded', aiLevel: 'smart', graphics: 'fancy', camera: true };

let current: Settings = (() => {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...defaults };
  }
})();

export const settings = (): Settings => current;

export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]): void {
  current = { ...current, [k]: v };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* storage unavailable */
  }
}

export const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
