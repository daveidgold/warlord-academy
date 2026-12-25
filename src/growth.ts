import { ANIMALS, HERO, UnitDef } from './data/units';
import { FAV_BONUS, JOB_MAX, Job, isMagicWeapon, jobById, jobLevelOf, jobsFor } from './data/jobs';
import { Ability, Skill, TALENT_SLOTS, Talent, abilitiesOf, abilityById } from './data/skills';
import { ITEMS } from './gear/items';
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

// ===================== Jobs (hero roles are hero jobs) =====================
export type Role = Job;
/** Hero jobs, kept under the old name. */
export const ROLES: Job[] = jobsFor('hero');

/** The hero grows up after the final battle. */
export const heroEmoji = (s: Save) => (s.flags?.grownUp ? '🧑' : '🧒');

const kindOf = (id: string): 'hero' | 'animal' => (id === 'hero' ? 'hero' : 'animal');
export const jobIdOf = (s: Save, id: string): string =>
  s.jobs?.[id] ?? (id === 'hero' ? s.heroRole ?? 'squire' : 'native');
export const jobOf = (s: Save, id: string): Job => {
  const j = jobById(jobIdOf(s, id));
  return j && j.for === kindOf(id) ? j : jobsFor(kindOf(id))[0];
};
export const roleOf = (s: Save): Job => jobOf(s, 'hero');
export const jpOf = (s: Save, id: string, job: string) => s.jp?.[id]?.[job] ?? 0;
export const jobLevelFor = (s: Save, id: string, job = jobOf(s, id).id) => jobLevelOf(jpOf(s, id, job));

export function jobUnlocked(s: Save, id: string, j: Job): boolean {
  if (j.for !== kindOf(id)) return false;
  if (j.unlock.level && levelFor(s, id) < j.unlock.level) return false;
  if (j.unlock.cleared && !s.cleared.includes(j.unlock.cleared)) return false;
  if (j.unlock.jobs?.some(([jid, lv]) => jobLevelFor(s, id, jid) < lv)) return false;
  return true;
}
export const roleUnlocked = (s: Save, r: Job) => jobUnlocked(s, 'hero', r);
export const unlockedJobs = (s: Save, id: string) => jobsFor(kindOf(id)).filter((j) => jobUnlocked(s, id, j));
/** Jobs this teammate has mastered (top job level). */
export const masteredJobs = (s: Save, id: string) => jobsFor(kindOf(id)).filter((j) => jobLevelFor(s, id, j.id) >= JOB_MAX);

export function setJob(s: Save, id: string, jobId: string): boolean {
  const j = jobById(jobId);
  if (!j || !jobUnlocked(s, id, j)) return false;
  s.jobs = { ...s.jobs, [id]: jobId };
  if (id === 'hero') s.heroRole = jobId;
  return true;
}

function applyJob(def: UnitDef, j: Job, jobLv: number, mastered: Job[]): UnitDef {
  const out = { ...def, role: j.id === 'native' ? def.role : j.name, power: j.power ?? def.power };
  const add = (k: string, v: number) => { const n = out as unknown as Record<string, number>; n[k] = (n[k] ?? 0) + v; };
  for (const [k, v] of Object.entries(j.mods)) add(k, v!);
  add('hp', jobLv - 1); // each job level makes you a little tougher
  if (j.block) out.block = (out.block ?? out.def * 3) + j.block;
  for (const m of mastered) add(m.mastery.stat, m.mastery.amount);
  out.hp = Math.max(10, out.hp);
  out.move = Math.max(2, out.move);
  return out;
}

export interface JobUp { id: string; job: Job; from: number; to: number; newJobs: Job[] }

/** Add job points to each teammate's current job and report job level-ups. */
export function grantJp(s: Save, gains: Record<string, number>): JobUp[] {
  const ups: JobUp[] = [];
  for (const [id, amount] of Object.entries(gains)) {
    if (!amount) continue;
    const job = jobOf(s, id);
    const before = unlockedJobs(s, id).map((j) => j.id);
    const from = jobLevelFor(s, id, job.id);
    s.jp = { ...s.jp, [id]: { ...s.jp?.[id], [job.id]: jpOf(s, id, job.id) + amount } };
    const to = jobLevelFor(s, id, job.id);
    if (to > from) ups.push({ id, job, from, to, newJobs: unlockedJobs(s, id).filter((j) => !before.includes(j.id)) });
  }
  return ups;
}

// ===================== Skills and talents, bought with job points =====================
export const learnedIds = (s: Save, id: string): string[] => s.learned?.[id] ?? [];
export const hasLearned = (s: Save, id: string, ability: string) => learnedIds(s, id).includes(ability);

/** Job points not spent yet. Job levels count every point ever earned, so spending never lowers them. */
export function pointsLeft(s: Save, id: string, job: string): number {
  const spent = abilitiesOf(job).filter((a) => hasLearned(s, id, a.id)).reduce((n, a) => n + a.jp, 0);
  return Math.max(0, jpOf(s, id, job) - spent);
}
export function canLearn(s: Save, id: string, a: Ability): boolean {
  const j = jobById(a.job);
  return !!j && jobUnlocked(s, id, j) && !hasLearned(s, id, a.id) && pointsLeft(s, id, a.job) >= a.jp;
}
/** Everything this teammate could learn right now. */
export const learnable = (s: Save, id: string): Ability[] =>
  jobsFor(kindOf(id)).flatMap((j) => abilitiesOf(j.id)).filter((a) => canLearn(s, id, a));

export function learn(s: Save, id: string, abilityId: string): boolean {
  const a = abilityById(abilityId);
  if (!a || !canLearn(s, id, a)) return false;
  s.learned = { ...s.learned, [id]: [...learnedIds(s, id), a.id] };
  // A first talent goes straight on, so it helps without another step.
  if (a.kind === 'talent' && wornTalents(s, id).length < TALENT_SLOTS) toggleTalent(s, id, a.id);
  return true;
}

export const wornTalents = (s: Save, id: string): Talent[] =>
  (s.talents?.[id] ?? []).filter((t) => hasLearned(s, id, t)).map(abilityById)
    .filter((a): a is Talent => a?.kind === 'talent').slice(0, TALENT_SLOTS);

/** Put a learned talent on or take it off. Returns false when both slots are full. */
export function toggleTalent(s: Save, id: string, talentId: string): boolean {
  const cur = wornTalents(s, id).map((t) => t.id);
  if (cur.includes(talentId)) s.talents = { ...s.talents, [id]: cur.filter((t) => t !== talentId) };
  else if (cur.length >= TALENT_SLOTS || !hasLearned(s, id, talentId) || abilityById(talentId)?.kind !== 'talent') return false;
  else s.talents = { ...s.talents, [id]: [...cur, talentId] };
  return true;
}

const learnedSkills = (s: Save, id: string, job: string): Skill[] =>
  abilitiesOf(job).filter((a): a is Skill => a.kind === 'skill' && hasLearned(s, id, a.id));

/** Jobs that can come along as a second job: any other job with a learned skill. */
export const secondJobs = (s: Save, id: string): Job[] =>
  jobsFor(kindOf(id)).filter((j) => j.id !== jobOf(s, id).id && learnedSkills(s, id, j.id).length > 0);
export const secondJobOf = (s: Save, id: string): Job | undefined => secondJobs(s, id).find((j) => j.id === s.second?.[id]);
export function setSecondJob(s: Save, id: string, job: string | undefined): void {
  const next = { ...s.second };
  if (job) next[id] = job; else delete next[id];
  s.second = next;
}

/** Skills ready to use in battle: the current job's, then the second job's. */
export function battleSkills(s: Save, id: string): Skill[] {
  const second = secondJobOf(s, id);
  return [...learnedSkills(s, id, jobOf(s, id).id), ...(second ? learnedSkills(s, id, second.id) : [])];
}

/** Talent stats, and the bonus for holding the job's favourite kind of weapon. */
function applyExtras(s: Save, id: string, def: UnitDef): UnitDef {
  const out = { ...def };
  const add = (k: string, v: number) => { const n = out as unknown as Record<string, number>; n[k] = (n[k] ?? 0) + v; };
  for (const t of wornTalents(s, id)) {
    for (const [k, v] of Object.entries(t.stats ?? {})) add(k, v!);
    if (t.perk === 'float') out.floats = true;
  }
  if (hasFavWeapon(s, id)) {
    if (isMagicWeapon(jobOf(s, id).fav)) add('mag', FAV_BONUS.mag); else add('atk', FAV_BONUS.atk);
  }
  return out;
}
export const hasFavWeapon = (s: Save, id: string): boolean =>
  ITEMS[s.equipment?.[id]?.weapon ?? '']?.kind === jobOf(s, id).fav;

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
  return applyExtras(s, id, applyGear(baseDefFor(s, id), s.equipment?.[id]));
}

/** Level plus role or colour form, before gear. */
export function baseDefFor(s: Save, id: string): UnitDef {
  const raw = id === 'hero' ? { ...HERO, name: s.name || 'You', emoji: heroEmoji(s) } : applyVariant(ANIMALS[id], variantOf(s, id));
  const job = jobOf(s, id);
  return applyLevel(applyJob(raw, job, jobLevelFor(s, id, job.id), masteredJobs(s, id)), levelFor(s, id));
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
    const rolesBefore = unlockedJobs(s, id).map((r) => r.id);
    const formBefore = variantOf(s, id)?.name;
    s.xp = { ...s.xp, [id]: xpOf(s, id) + amount };
    const to = levelFor(s, id);
    if (to > from) {
      const form = variantOf(s, id);
      ups.push({
        id, from, to,
        newForm: form && form.name !== formBefore ? form : undefined,
        newRoles: unlockedJobs(s, id).filter((r) => !rolesBefore.includes(r.id)),
      });
    }
  }
  return ups;
}
