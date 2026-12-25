import type { PowerMove } from './units';

/** Stats a job can change. */
export type Stat = 'hp' | 'atk' | 'def' | 'move' | 'range' | 'speed' | 'mag';
/** What kind of weapon it is. Each job is best with one kind. */
export type WeaponKind = 'sword' | 'bow' | 'staff' | 'dagger' | 'claw' | 'bell';

export interface Job {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  for: 'hero' | 'animal';
  magic?: boolean;
  /** Weapon kind this job gets a bonus with (see FAV_BONUS). */
  fav: WeaponKind;
  /** What it takes to open this job. All parts must be met. */
  unlock: { level?: number; cleared?: string; jobs?: [string, number][]; text: string };
  mods: Partial<Record<Stat, number>>;
  /** Extra block chance in %. */
  block?: number;
  /** Animals keep their own power unless the job brings a new one. */
  power?: PowerMove;
  /** Kept forever once the job reaches the top job level. */
  mastery: { stat: Stat; amount: number; text: string };
}

/** Bonus for holding the job's favourite weapon: magic weapons help spells, the rest help attacks. */
export const FAV_BONUS = { atk: 1, mag: 2 };
export const isMagicWeapon = (k?: WeaponKind) => k === 'staff' || k === 'bell';

export const JOB_MAX = 5;
/** Job points needed for each job level: Lv1 0, Lv2 15, Lv3 40, Lv4 80, Lv5 130. */
export const JP_TO_REACH = [0, 0, 15, 40, 80, 130];
export const jobLevelOf = (jp: number) => { let lv = 1; while (lv < JOB_MAX && jp >= JP_TO_REACH[lv + 1]) lv++; return lv; };

export const JOBS: Job[] = [
  // ----- hero -----
  { id: 'squire', name: 'Squire', emoji: '🛡️', for: 'hero', fav: 'sword', desc: 'Sturdy fighter up close. Good at blocking.', unlock: { text: 'Ready from the start' }, mods: {}, block: 15,
    power: { name: 'Shield Bash', desc: 'Strong hit that stuns the enemy for a turn.', effect: 'stun' },
    mastery: { stat: 'hp', amount: 4, text: '+4 HP in every job' } },
  { id: 'archer', name: 'Archer', emoji: '🏹', for: 'hero', fav: 'bow', desc: 'Shoots from 3 squares away.', unlock: { level: 2, text: 'Reach level 2' },
    mods: { hp: -4, atk: -1, def: -1, range: 2 },
    power: { name: 'Arrow Rain', desc: 'Hits the target and every enemy next to it.', effect: 'area' },
    mastery: { stat: 'speed', amount: 1, text: '+1 speed in every job' } },
  { id: 'healer', name: 'Healer', emoji: '✨', for: 'hero', fav: 'staff', magic: true, desc: 'Keeps the team healthy.', unlock: { level: 2, text: 'Reach level 2' },
    mods: { hp: -2, atk: -2, range: 1 },
    power: { name: 'Healing Light', desc: 'Zaps the enemy, then heals the whole team.', effect: 'heal', element: 'light' },
    mastery: { stat: 'def', amount: 1, text: '+1 defense in every job' } },
  { id: 'ninja', name: 'Ninja', emoji: '🥷', for: 'hero', fav: 'dagger', desc: 'Fast and sneaky.', unlock: { cleared: 'bamboo', text: 'Win at the Bamboo Grove' },
    mods: { hp: -4, def: -1, move: 2, speed: 3 },
    power: { name: 'Smoke Strike', desc: 'Vanishes in smoke and hits right past armor.', effect: 'pierce', element: 'shadow' },
    mastery: { stat: 'speed', amount: 1, text: '+1 speed in every job' } },
  { id: 'mage', name: 'Wizard', emoji: '🧙', for: 'hero', fav: 'staff', magic: true, desc: 'Casts fire, ice and falling stars from far away.', unlock: { text: 'Ready from the start' },
    mods: { hp: -6, atk: -2, def: -1, range: 2 },
    power: { name: 'Fireball', desc: 'A ball of fire that hits the target and every enemy next to it.', effect: 'area', element: 'fire' },
    mastery: { stat: 'atk', amount: 1, text: '+1 attack in every job' } },
  { id: 'sage', name: 'Sky Sage', emoji: '⚡', for: 'hero', fav: 'staff', magic: true, desc: 'Calls down thunder that stuns.', unlock: { jobs: [['mage', 3]], text: 'Wizard job level 3' },
    mods: { hp: -4, atk: -1, range: 2, speed: 1, mag: 1 },
    power: { name: 'Thunderclap', desc: 'Lightning strikes and stuns the enemy for a turn.', effect: 'stun', element: 'thunder' },
    mastery: { stat: 'atk', amount: 1, text: '+1 attack in every job' } },
  { id: 'seer', name: 'Star Seer', emoji: '🌌', for: 'hero', fav: 'staff', magic: true, desc: 'Reads the stars and bends time.', unlock: { jobs: [['mage', 2], ['healer', 2]], text: 'Wizard and Healer job level 2' },
    mods: { hp: -4, atk: -2, range: 2, speed: 2, mag: 1 },
    power: { name: 'Starlight', desc: 'A star falls right past armor.', effect: 'pierce', element: 'star' },
    mastery: { stat: 'mag', amount: 2, text: '+2 magic in every job' } },
  { id: 'caller', name: 'Spirit Caller', emoji: '🦣', for: 'hero', fav: 'staff', magic: true, desc: 'Calls the spirits of great animals from long ago.', unlock: { jobs: [['sage', 2], ['seer', 2]], text: 'Sky Sage and Star Seer job level 2' },
    mods: { hp: -3, atk: -2, range: 2, mag: 2 },
    power: { name: 'Dire Wolf Spirit', desc: 'A ghostly dire wolf pounces and stuns the enemy for a turn.', effect: 'stun', element: 'spirit', spirit: '🐺' },
    mastery: { stat: 'mag', amount: 2, text: '+2 magic in every job' } },
  // ----- animals -----
  { id: 'native', name: 'Natural', emoji: '🐾', for: 'animal', fav: 'claw', desc: 'Fights the way this animal does in the wild.', unlock: { text: 'Ready from the start' }, mods: {},
    mastery: { stat: 'hp', amount: 4, text: '+4 HP in every job' } },
  { id: 'swift', name: 'Swiftpaw', emoji: '💨', for: 'animal', fav: 'claw', desc: 'Quick feet, quick turns.', unlock: { level: 2, text: 'Reach level 2' },
    mods: { hp: -3, move: 1, speed: 2 },
    mastery: { stat: 'speed', amount: 1, text: '+1 speed in every job' } },
  { id: 'shield', name: 'Shieldbearer', emoji: '🛡️', for: 'animal', fav: 'claw', desc: 'Wears armor, protects friends, and blocks well.', unlock: { level: 3, text: 'Reach level 3' },
    mods: { hp: 6, def: 2, move: -1, speed: -1 }, block: 25,
    mastery: { stat: 'def', amount: 1, text: '+1 defense in every job' } },
  { id: 'druid', name: 'Druid', emoji: '🌿', for: 'animal', fav: 'bell', magic: true, desc: 'Nature magic that heals.', unlock: { jobs: [['native', 2]], text: 'Natural job level 2' },
    mods: { hp: -2, atk: -1, range: 1, mag: 1 },
    power: { name: "Nature's Gift", desc: 'Vines strike the enemy, then leaves heal the whole team.', effect: 'heal', element: 'nature' },
    mastery: { stat: 'hp', amount: 3, text: '+3 HP in every job' } },
  { id: 'mystic', name: 'Mystic', emoji: '🌙', for: 'animal', fav: 'bell', magic: true, desc: 'Spirit magic from far away.', unlock: { jobs: [['druid', 2]], text: 'Druid job level 2' },
    mods: { hp: -4, def: -1, range: 2, mag: 1 },
    power: { name: 'Spirit Bolt', desc: 'A glowing spirit flies past armor.', effect: 'pierce', element: 'spirit' },
    mastery: { stat: 'atk', amount: 1, text: '+1 attack in every job' } },
];

export const jobById = (id: string) => JOBS.find((j) => j.id === id);
export const jobsFor = (who: 'hero' | 'animal') => JOBS.filter((j) => j.for === who);
