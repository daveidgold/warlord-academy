import { describe, expect, it } from 'vitest';
import { Battle, Unit, damage, landHit, moveOf, reachable, resolveAttack } from '../src/battle/logic';
import { addStatus, affected, resolveSkill, skillTargets, statusEnd, statusStart, stepBehind } from '../src/battle/skills';
import { JOBS, JP_TO_REACH } from '../src/data/jobs';
import { ABILITIES, Skill, abilitiesOf, abilityById } from '../src/data/skills';
import { ANIMALS, ENEMIES, HERO } from '../src/data/units';
import { ensureGear, equip } from '../src/gear/gear';
import {
  battleSkills, grantJp, jobLevelFor, learn, learnable, pointsLeft, setJob, setSecondJob, toggleTalent, unitDefFor, wornTalents,
} from '../src/growth';
import { newSave } from '../src/state';

const unit = (uid: number, def = HERO, team: 'ally' | 'enemy' = 'ally', x = 0, y = 0): Unit =>
  ({ uid, def, team, x, y, hp: def.hp, maxHp: def.hp, stunned: false, mp: 10, maxMp: 10, fx: 0, fy: team === 'ally' ? -1 : 1 });
const field = (units: Unit[], map = Array(6).fill('........')): Battle => ({ map, units, w: map[0].length, h: map.length });
const sk = (id: string) => abilityById(id) as Skill;
const rng = () => 0.999; // never blocks
const tank = { ...ENEMIES.boar, hp: 200 };

describe('skill catalog', () => {
  it('gives every job 3 skills and a talent, all affordable by the time it is mastered', () => {
    for (const j of JOBS) {
      const list = abilitiesOf(j.id);
      expect(list.filter((a) => a.kind === 'skill').length, j.id).toBe(3);
      expect(list.filter((a) => a.kind === 'talent').length, j.id).toBe(1);
      expect(list.reduce((n, a) => n + a.jp, 0)).toBeLessThanOrEqual(JP_TO_REACH[5]);
    }
    expect(new Set(ABILITIES.map((a) => a.id)).size).toBe(ABILITIES.length);
  });
  it('every job can be reached', () => {
    for (const who of ['hero', 'animal'] as const) {
      const open = new Set(JOBS.filter((j) => j.for === who && !j.unlock.jobs).map((j) => j.id));
      for (let i = 0; i < 6; i++) for (const j of JOBS) if (j.for === who && j.unlock.jobs?.every(([id]) => open.has(id))) open.add(j.id);
      expect(open.size).toBe(JOBS.filter((j) => j.for === who).length);
    }
  });
});

describe('learning', () => {
  it('spends job points without lowering the job level', () => {
    const s = newSave('Gio', 'fox');
    expect(learnable(s, 'hero')).toEqual([]);
    grantJp(s, { hero: 45 });
    const lv = jobLevelFor(s, 'hero', 'squire');
    expect(learn(s, 'hero', 'heros_charge')).toBe(true);
    expect(pointsLeft(s, 'hero', 'squire')).toBe(0);
    expect(jobLevelFor(s, 'hero', 'squire')).toBe(lv);
    expect(learn(s, 'hero', 'shield_wall')).toBe(false);
    expect(learn(s, 'hero', 'heros_charge')).toBe(false);
  });
  it('job points from an old save can be spent', () => {
    const s = newSave('Gio', 'fox');
    s.jp = { fox: { native: 60 } };
    expect(learnable(s, 'fox').map((a) => a.id)).toContain('wild_roar');
  });
  it('brings the current job plus one second job', () => {
    const s = newSave('Gio', 'fox');
    s.jp = { hero: { squire: 10, mage: 10 } };
    learn(s, 'hero', 'shield_wall'); learn(s, 'hero', 'frost_ring');
    expect(battleSkills(s, 'hero').map((k) => k.id)).toEqual(['shield_wall']);
    setSecondJob(s, 'hero', 'mage');
    expect(battleSkills(s, 'hero').map((k) => k.id)).toEqual(['shield_wall', 'frost_ring']);
    setJob(s, 'hero', 'mage'); // the second job is now the current one: no doubles
    expect(battleSkills(s, 'hero').map((k) => k.id)).toEqual(['frost_ring']);
  });
  it('wears at most two talents, in any job', () => {
    const s = newSave('Gio', 'fox');
    s.xp = { hero: 2000 }; s.cleared = ['bamboo'];
    s.jp = { hero: { squire: 200, archer: 200, ninja: 200 } };
    for (const t of ['strike_back', 'hawk_eyes', 'light_feet']) expect(learn(s, 'hero', t)).toBe(true);
    expect(wornTalents(s, 'hero').map((t) => t.id)).toEqual(['strike_back', 'hawk_eyes']);
    expect(toggleTalent(s, 'hero', 'light_feet')).toBe(false);
    const range = unitDefFor(s, 'hero').range;
    toggleTalent(s, 'hero', 'hawk_eyes');
    expect(unitDefFor(s, 'hero').range).toBe(range - 1);
    expect(toggleTalent(s, 'hero', 'light_feet')).toBe(true);
  });
});

describe('wizard start and magic gear', () => {
  it('a new wizard starts with a staff and robe, and the staff suits the job', () => {
    const s = newSave('Gio', 'fox');
    expect(setJob(s, 'hero', 'mage')).toBe(true);
    s.flags = { magicGift: true }; // set by New Game
    ensureGear(s);
    expect(s.inventory!.apprentice_staff).toBeUndefined();
    expect(s.equipment!.hero).toEqual({ weapon: 'apprentice_staff', armor: 'apprentice_robe' });
    expect(unitDefFor(s, 'hero').mag).toBe(4); // staff 2 + favourite 2
    equip(s, 'hero', 'weapon', undefined);
    expect(unitDefFor(s, 'hero').mag ?? 0).toBe(0);
  });
  it('old saves get a staff and robe once', () => {
    const s = newSave('Gio', 'fox');
    s.inventory = {};
    ensureGear(s); ensureGear(s);
    expect(s.inventory).toEqual({ apprentice_staff: 1, apprentice_robe: 1 });
  });
  it('magic adds to spells and not to plain hits', () => {
    const wiz = unit(0, { ...HERO, mag: 5 }), foe = unit(1, tank, 'enemy', 1, 0);
    expect(damage(wiz, foe, 1)).toBe(damage(unit(2), foe, 1));
    expect(damage(wiz, foe, 1, undefined, false, true)).toBeGreaterThan(damage(wiz, foe, 1) + 4);
  });
});

describe('using skills', () => {
  it('area, chain and status hit the right enemies', () => {
    const u = unit(0), a = unit(1, tank, 'enemy', 2, 0), c = unit(2, tank, 'enemy', 3, 0), far = unit(3, tank, 'enemy', 7, 5);
    const b = field([u, a, c, far]);
    expect(affected(b, u, a, sk('frost_ring'))).toEqual([a, c]);
    expect(affected(b, u, a, sk('chain_lightning'))).toEqual([a, c]);
    const r = resolveSkill(b, u, a, sk('frost_ring'), { right: true, rng });
    expect(r.hits.length).toBe(2);
    expect(moveOf(a)).toBe(Math.max(1, a.def.move - 2));
    expect(far.status).toBeUndefined();
  });
  it('a miss is weaker and has no extra effect', () => {
    const go = (right: boolean) => { const u = unit(0), t = unit(1, tank, 'enemy', 1, 0); const r = resolveSkill(field([u, t]), u, t, sk('ember_curse'), { right, rng }); return { t, n: r.hits[0].amount }; };
    expect(go(false).n).toBeLessThan(go(true).n);
    expect(go(false).t.status).toBeUndefined();
    expect(go(true).t.status!.burn).toBe(3);
  });
  it('heals, never past full, and only offers hurt friends', () => {
    const u = unit(0, { ...HERO, mag: 9 }), f = unit(1, ANIMALS.fox, 'ally', 1, 0), b = field([u, f, unit(2, tank, 'enemy', 5, 5)]);
    expect(skillTargets(b, u, sk('mend'))).toEqual([]);
    f.hp = f.maxHp - 2;
    expect(skillTargets(b, u, sk('mend'))).toEqual([f]);
    resolveSkill(b, u, f, sk('mend'), { right: true });
    expect(f.hp).toBe(f.maxHp);
  });
  it('wakes a knocked-out friend from a distance', () => {
    const u = unit(0), f = unit(1, ANIMALS.fox, 'ally', 3, 0), b = field([u, f]);
    f.hp = 0; f.ko = 2;
    expect(skillTargets(b, u, sk('second_dawn'))).toEqual([f]);
    resolveSkill(b, u, f, sk('second_dawn'), { right: true });
    expect(f.hp).toBeGreaterThan(0);
    expect(f.ko).toBeUndefined();
  });
  it('pushes until something is in the way', () => {
    const u = unit(0, HERO, 'ally', 0, 0), t = unit(1, tank, 'enemy', 1, 0), wall = unit(2, tank, 'enemy', 3, 0);
    resolveSkill(field([u, t, wall]), u, t, sk('heros_charge'), { right: true, rng });
    expect(t.x).toBe(2);
  });
  it('steps behind the target', () => {
    const u = unit(0, HERO, 'ally', 2, 4), t = unit(1, tank, 'enemy', 2, 2); // faces down
    expect(stepBehind(field([u, t]), u, t)).toBe(true);
    expect([u.x, u.y]).toEqual([2, 1]);
  });
  it('borrowed time picks a friend, not yourself, and fizzles on a miss', () => {
    const u = unit(0), f = unit(1, ANIMALS.fox, 'ally', 1, 0), b = field([u, f]);
    expect(skillTargets(b, u, sk('borrowed_time'))).toEqual([f]);
    expect(resolveSkill(b, u, f, sk('borrowed_time'), { right: true }).again).toBe(f);
    expect(resolveSkill(b, u, f, sk('borrowed_time'), { right: false }).again).toBeUndefined();
  });
});

describe('a miss is half strength everywhere', () => {
  it('revival, healing magic and piercing', () => {
    const wake = (right: boolean, hinted = false) => { const u = unit(0), f = unit(1, { ...ANIMALS.fox, hp: 100 }, 'ally', 1, 0); f.hp = 0; f.ko = 2; resolveSkill(field([u, f]), u, f, sk('second_dawn'), { right, hinted }); return f.hp; };
    expect([wake(true), wake(true, true), wake(false)]).toEqual([60, 48, 30]);
    const mend = (right: boolean) => { const u = unit(0, { ...HERO, mag: 8 }), f = unit(1, { ...ANIMALS.fox, hp: 100 }, 'ally', 1, 0); f.hp = 1; return resolveSkill(field([u, f]), u, f, sk('mend'), { right }).hits[0].amount; };
    expect([mend(true), mend(false)]).toEqual([54, 27]);
    const u = unit(0), t = unit(1, tank, 'enemy', 1, 0);
    expect(resolveSkill(field([u, t]), u, t, sk('moonbeam'), { right: false, rng: () => 0 }).hits[0].blocked).toBe(true);
  });
  it('the user gets as many turns of an effect as everyone else', () => {
    const u = unit(0), b = field([u]); u.hp = 1;
    resolveSkill(b, u, u, sk('rain_song'), { right: true });
    statusEnd(u);
    let ticks = 0;
    while (u.status?.regen) { ticks += statusStart(u).length; statusEnd(u); }
    expect(ticks).toBe(3);
  });
});

describe('status effects', () => {
  it('ward halves one hit and then breaks', () => {
    const foe = unit(0, tank, 'enemy', 0, 1), h = unit(1, HERO, 'ally', 0, 2), b = field([foe, h]);
    const plain = landHit(b, foe, h, 1, { rng }).amount;
    addStatus(h, 'ward', 3);
    expect(landHit(b, foe, h, 1, { rng }).amount).toBe(Math.floor(plain / 2));
    expect(h.status?.ward).toBeUndefined();
    expect(landHit(b, foe, h, 1, { rng }).amount).toBe(plain);
  });
  it('burn never knocks out, and effects wear off', () => {
    const t = unit(0); t.hp = 2;
    addStatus(t, 'burn', 2);
    statusStart(t); expect(t.hp).toBe(1);
    statusStart(t); expect(t.hp).toBe(1);
    statusEnd(t); statusEnd(t);
    expect(t.status!.burn).toBeUndefined();
  });
  it('dim lowers attack', () => {
    const foe = unit(0, tank, 'enemy', 0, 1), h = unit(1, HERO, 'ally', 0, 2);
    const before = damage(foe, h, 1); addStatus(foe, 'dim', 1);
    expect(damage(foe, h, 1)).toBe(before - 3);
  });
  it('floating crosses water', () => {
    const u = unit(0, { ...HERO, floats: true });
    expect(reachable(field([u], ['.~~..']), u).some((t) => t.x === 3)).toBe(true);
  });
  it('power moves still work as before', () => {
    const u = unit(0), t = unit(1, tank, 'enemy', 1, 0);
    expect(resolveAttack(field([u, t]), u, t, { power: true, correct: true, rng })[0].amount).toBeGreaterThan(0);
    expect(t.stunned).toBe(true);
  });
});
