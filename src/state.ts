import { ensureProgress, newProgress, Progress } from './questions/engine';

export interface Supplies {
  wood: number;
  herbs: number;
  iron: number;
}

export interface Save {
  version: 1;
  name: string;
  party: string[]; // animal ids, in join order
  gold: number;
  supplies: Supplies;
  progress: Progress;
  cleared: string[]; // place ids
  factsSeen: string[]; // species names
  flags?: Record<string, boolean>;
  mp?: Record<string, number>; // current MP by unit id ('hero' or animal id)
  pos?: { x: number; y: number }; // legacy: Ironhold position
  posBy?: Record<string, { x: number; y: number }>; // overworld position per land
  country?: string; // land the player is in
  xp?: Record<string, number>; // XP by unit id
  heroRole?: string; // legacy: hero job id (kept in sync with jobs.hero)
  jobs?: Record<string, string>; // current job by unit id
  jp?: Record<string, Record<string, number>>; // job points by unit id, then job id
  learned?: Record<string, string[]>; // skill and talent ids bought with job points, by unit id
  second?: Record<string, string>; // second job whose skills come along, by unit id
  talents?: Record<string, string[]>; // talents being worn, by unit id
  parent?: import('./parent').ParentSettings; // parent corner settings and custom lists
  log?: import('./parent').LogEntry[]; // recent answers for the parent report
  profiles?: Record<string, import('./tutor/types').LearnerProfile>; // learner profile per player
  activeProfile?: string; // which profile is playing
  team?: string[]; // animals that go into battle (max 4); unset means the first 4 in party
  opened?: string[]; // chests already opened // one-time things like tutorialDone
  inventory?: Record<string, number>; // gear item id -> count in the bag
  equipment?: Record<string, { weapon?: string; armor?: string; charm?: string }>; // by unit id ('hero' or animal id)
}

const KEY = 'warlord-academy-save-v1';

export const newSave = (name: string, starter: string): Save => ({
  version: 1,
  name,
  party: [starter],
  gold: 0,
  supplies: { wood: 0, herbs: 0, iron: 0 },
  progress: newProgress(2),
  cleared: [],
  factsSeen: [],
});

export function load(): Save | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Save;
    if (s.version !== 1) return null;
    s.progress = ensureProgress(s.progress);
    return s;
  } catch {
    return null;
  }
}

export function store(s: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage may be unavailable (private mode, sandboxed frame) */
  }
}

export function wipe(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
