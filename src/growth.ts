import { ANIMALS, HERO, PowerMove, UnitDef } from './data/units';
import { applyGear } from './gear/gear';
import type { Save } from './state';

// ===================== XP and levels =====================
export const MAX_LEVEL = 10;
/** Total XP needed to reach a level: 0, 30, 90, 180, ... (each level needs 30 more than the last). */
export const xpToReach = (level: number) => 15 * level * (level - 1);

export function levelOf(xp: number): number {
  let lv = 1;
  while (lv < MAX_LEVEL && xp >= xpToReach(lv + 1)) lv++;
  return lv;
}

export const XP = { win: 30, loss: 10, correct: 5, ko: 10 };

export const xpOf = (s: Save, id: string) => s.xp?.[id] ?? 0;
export const levelFor = (s: Save, id: string) => levelOf(xpOf(s, id));

/** Stat growth per level: +2 HP each level, +1 attack every 2, +1 defense every 3. */
export function applyLevel(def: UnitDef, level: number): UnitDef {
  const n = level - 1;
  return { ...def, hp: def.hp + 2 * n, atk: def.atk + Math.floor(n / 2), def: def.def + Math.floor(n / 3) };
}

// ===================== Hero roles =====================
export interface Role {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  unlock: { level?: number; cleared?: string; text: string };
  mods: Partial<Record<'hp' | 'atk' | 'def' | 'move' | 'range' | 'speed', number>>;
  power: PowerMove;
}

export const ROLES: Role[] = [
  { id: 'squire', name: 'Squire', emoji: '🛡️', desc: 'Sturdy fighter up close.', unlock: { text: 'Ready from the start' }, mods: {},
    power: HERO.power },
  { id: 'archer', name: 'Archer', emoji: '🏹', desc: 'Shoots from 3 squares away.', unlock: { level: 2, text: 'Reach level 2' },
    mods: { hp: -4, atk: -1, def: -1, range: 2 },
    power: { name: 'Arrow Rain', desc: 'Hits the target and every enemy next to it.', effect: 'area' } },
  { id: 'healer', name: 'Healer', emoji: '✨', desc: 'Keeps the team healthy.', unlock: { level: 3, text: 'Reach level 3' },
    mods: { hp: -2, atk: -2, range: 1 },
    power: { name: 'Healing Light', desc: 'Zaps the enemy, then heals the whole team.', effect: 'heal' } },
  { id: 'ninja', name: 'Ninja', emoji: '🥷', desc: 'Fast and sneaky.', unlock: { cleared: 'bamboo', text: 'Win at the Bamboo Grove' },
    mods: { hp: -4, def: -1, move: 2, speed: 3 },
    power: { name: 'Smoke Strike', desc: 'Vanishes in smoke and hits right past armor.', effect: 'pierce' } },
];

/** The hero grows up after the final battle. */
export const heroEmoji = (s: Save) => (s.flags?.grownUp ? '🧑' : '🧒');

export const roleOf = (s: Save): Role => ROLES.find((r) => r.id === s.heroRole) ?? ROLES[0];

export function roleUnlocked(s: Save, r: Role): boolean {
  if (r.unlock.level && levelFor(s, 'hero') < r.unlock.level) return false;
  if (r.unlock.cleared && !s.cleared.includes(r.unlock.cleared)) return false;
  return true;
}

function applyRole(def: UnitDef, r: Role): UnitDef {
  const out = { ...def, role: r.name, power: r.power };
  for (const [k, v] of Object.entries(r.mods)) (out as unknown as Record<string, number>)[k] += v!;
  out.hp = Math.max(10, out.hp);
  return out;
}

// ===================== Animal color forms =====================
export type Tier = 'common' | 'rare' | 'legendary';
export type SpecialKind = 'regen' | 'mpRegen' | 'thorns';

export interface Variant {
  name: string;
  tier: Tier;
  level: number;
  /** CSS filter that recolours the emoji. */
  filter?: string;
  bonus?: Partial<Record<'hp' | 'atk' | 'def' | 'speed' | 'move', number>>;
  special?: { kind: SpecialKind; name: string; desc: string };
  fact: string;
}

export const RARE_LEVEL = 4;
export const LEGEND_LEVEL = 7;

/** Real colour forms. The first entry is the usual colour. */
export const VARIANTS: Record<string, Variant[]> = {
  fox: [
    { name: 'Red Fox', tier: 'common', level: 1, fact: 'Most red foxes have orange-red fur with a white-tipped tail.' },
    { name: 'Cross Fox', tier: 'rare', level: RARE_LEVEL, filter: 'saturate(.55) brightness(.8) contrast(1.25)', bonus: { hp: 3, atk: 1 },
      special: { kind: 'mpRegen', name: 'Fox Focus', desc: '+1 MP at the start of each turn' },
      fact: 'A cross fox is a red fox with a dark stripe down its back and across its shoulders, like a cross.' },
    { name: 'Silver Fox', tier: 'legendary', level: LEGEND_LEVEL, filter: 'grayscale(1) brightness(.85) contrast(1.35)', bonus: { hp: 6, atk: 2, speed: 1 },
      special: { kind: 'mpRegen', name: 'Moon Focus', desc: '+1 MP each turn, and extra speed' },
      fact: 'Silver foxes are red foxes with black and silver fur. They are rare in the wild.' },
  ],
  eagle: [
    { name: 'Golden Eagle', tier: 'common', level: 1, fact: 'Golden eagles are named for the golden feathers on the back of their heads.' },
    { name: 'Pale Golden Eagle', tier: 'rare', level: RARE_LEVEL, filter: 'grayscale(.6) brightness(1.4)', bonus: { hp: 3, atk: 1 },
      special: { kind: 'mpRegen', name: 'Sky Focus', desc: '+1 MP at the start of each turn' },
      fact: 'Leucistic animals have pale, washed-out feathers or fur because they have less colour pigment.' },
  ],
  badger: [
    { name: 'Badger', tier: 'common', level: 1, fact: 'Most European badgers have a black-and-white striped face.' },
    { name: 'Ginger Badger', tier: 'rare', level: RARE_LEVEL, filter: 'sepia(1) saturate(2.5) hue-rotate(-15deg)', bonus: { hp: 4, def: 1 },
      special: { kind: 'thorns', name: 'Prickly', desc: 'Enemies that hit it take 2 damage' },
      fact: 'Ginger badgers have reddish fur instead of black and white. They are very rare.' },
    { name: 'Albino Badger', tier: 'legendary', level: LEGEND_LEVEL, filter: 'grayscale(1) brightness(1.7)', bonus: { hp: 8, def: 2 },
      special: { kind: 'regen', name: 'Burrow Rest', desc: 'Heals 3 HP at the start of each turn' },
      fact: 'Albino animals have no dark colour at all, so their fur is white and their eyes look pink.' },
  ],
  bear: [
    { name: 'Brown Bear', tier: 'common', level: 1, fact: 'Brown bears have a big muscle hump on their shoulders for digging.' },
    { name: 'Blond Grizzly', tier: 'rare', level: RARE_LEVEL, filter: 'sepia(.6) brightness(1.35) saturate(1.4)', bonus: { hp: 5, atk: 1 },
      special: { kind: 'thorns', name: 'Tough Hide', desc: 'Enemies that hit it take 2 damage' },
      fact: 'Some grizzly bears have pale, golden-blond fur.' },
  ],
  macaque: [
    { name: 'Japanese Macaque', tier: 'common', level: 1, fact: 'Japanese macaques have red faces and thick, warm fur.' },
  ],
  deer: [
    { name: 'Sika Deer', tier: 'common', level: 1, fact: 'Sika deer have white spots on their summer coats.' },
    { name: 'White Sika Deer', tier: 'rare', level: RARE_LEVEL, filter: 'grayscale(1) brightness(1.8)', bonus: { hp: 3, def: 1 },
      special: { kind: 'mpRegen', name: 'Lucky Spirit', desc: '+1 MP at the start of each turn' },
      fact: 'Very rarely, a sika deer is born pure white. In Japan, white deer were thought to be lucky.' },
  ],
  porcupine: [
    { name: 'Crested Porcupine', tier: 'common', level: 1, fact: 'Crested porcupines have long black-and-white quills on their backs.' },
    { name: 'White Crested Porcupine', tier: 'rare', level: RARE_LEVEL, filter: 'grayscale(1) brightness(1.6)', bonus: { hp: 4, def: 1 },
      special: { kind: 'thorns', name: 'Sharp Quills', desc: 'Enemies that hit it take 2 damage' },
      fact: 'Once in a while, a porcupine is born with white quills and fur. It is very rare.' },
  ],
  ibex: [
    { name: 'Alpine Ibex', tier: 'common', level: 1, fact: 'Ibex have grippy hooves, a bit like rubber shoes, for climbing rocks.' },
  ],
  owl: [
    { name: 'Little Owl', tier: 'common', level: 1, fact: 'Little owls are brown with white spots and bright yellow eyes.' },
    { name: 'Pale Little Owl', tier: 'rare', level: RARE_LEVEL, filter: 'grayscale(.7) brightness(1.5)', bonus: { hp: 3, atk: 1 },
      special: { kind: 'mpRegen', name: 'Wise Eyes', desc: '+1 MP at the start of each turn' },
      fact: 'A leucistic owl has very pale feathers because it has less colour pigment.' },
  ],
  tortoise: [
    { name: "Hermann's Tortoise", tier: 'common', level: 1, fact: "Hermann's tortoises have yellow and black patterns on their shells." },
    { name: 'Albino Tortoise', tier: 'rare', level: RARE_LEVEL, filter: 'sepia(.5) brightness(1.6)', bonus: { hp: 5, def: 1 },
      special: { kind: 'regen', name: 'Sun Nap', desc: 'Heals 3 HP at the start of each turn' },
      fact: 'Albino tortoises have pale yellow shells and pink eyes. They are very rare.' },
  ],
};

export function variantOf(s: Save, id: string): Variant | undefined {
  const list = VARIANTS[id];
  if (!list) return undefined;
  const lv = levelFor(s, id);
  return [...list].reverse().find((v) => v.level <= lv) ?? list[0];
}

function applyVariant(def: UnitDef, v?: Variant): UnitDef {
  if (!v?.bonus) return def;
  const out = { ...def };
  for (const [k, n] of Object.entries(v.bonus)) (out as unknown as Record<string, number>)[k] += n!;
  return out;
}

/** Everything that makes a teammate who they are right now: level, role or colour form, then gear. */
export function unitDefFor(s: Save, id: string): UnitDef {
  return applyGear(baseDefFor(s, id), s.equipment?.[id]);
}

/** Level plus role or colour form, before gear. */
export function baseDefFor(s: Save, id: string): UnitDef {
  const base = id === 'hero' ? applyRole({ ...HERO, name: s.name || 'You', emoji: heroEmoji(s) }, roleOf(s)) : applyVariant(ANIMALS[id], variantOf(s, id));
  return applyLevel(base, levelFor(s, id));
}

export interface LevelUp {
  id: string;
  from: number;
  to: number;
  newForm?: Variant;
  newRoles: Role[];
}

/** Add XP and report level-ups, new colour forms and newly unlocked roles. */
export function grantXp(s: Save, gains: Record<string, number>): LevelUp[] {
  const ups: LevelUp[] = [];
  for (const [id, amount] of Object.entries(gains)) {
    if (!amount) continue;
    const from = levelFor(s, id);
    const rolesBefore = id === 'hero' ? ROLES.filter((r) => roleUnlocked(s, r)).map((r) => r.id) : [];
    const formBefore = variantOf(s, id)?.name;
    s.xp = { ...s.xp, [id]: xpOf(s, id) + amount };
    const to = levelFor(s, id);
    if (to > from) {
      const form = variantOf(s, id);
      ups.push({
        id, from, to,
        newForm: form && form.name !== formBefore ? form : undefined,
        newRoles: id === 'hero' ? ROLES.filter((r) => roleUnlocked(s, r) && !rolesBefore.includes(r.id)) : [],
      });
    }
  }
  return ups;
}
