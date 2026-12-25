import { describe, expect, it } from 'vitest';
import { ANIMALS, HERO } from '../src/data/units';
import { ensureGear } from '../src/gear/gear';
import {
  LEGEND_LEVEL, RARE_LEVEL, ROLES, applyLevel, baseDefFor, grantXp, levelOf, roleOf, roleUnlocked, unitDefFor, variantOf, xpToReach,
} from '../src/growth';
import { newSave } from '../src/state';

const save = () => { const s = newSave('Gio', 'fox'); ensureGear(s); return s; };
const role = (id: string) => ROLES.find((r) => r.id === id)!;

describe('levels', () => {
  it('has rising thresholds', () => {
    expect(levelOf(0)).toBe(1);
    expect(levelOf(xpToReach(2) - 1)).toBe(1);
    expect(levelOf(xpToReach(2))).toBe(2);
    expect(levelOf(xpToReach(7))).toBe(7);
    expect(levelOf(1e9)).toBe(10);
  });
  it('applyLevel grows stats without mutating', () => {
    const d = applyLevel(HERO, 5);
    expect(d.hp).toBe(HERO.hp + 8);
    expect(d.atk).toBe(HERO.atk + 2);
    expect(d.def).toBe(HERO.def + 1);
    expect(applyLevel(HERO, 1)).toEqual(HERO);
  });
});

describe('roles', () => {
  it('unlock by level and by clearing places', () => {
    const s = save();
    expect(roleUnlocked(s, role('squire'))).toBe(true);
    expect(roleUnlocked(s, role('archer'))).toBe(false);
    s.xp = { hero: xpToReach(3) };
    expect(roleUnlocked(s, role('archer'))).toBe(true);
    expect(roleUnlocked(s, role('healer'))).toBe(true);
    expect(roleUnlocked(s, role('ninja'))).toBe(false);
    s.cleared.push('bamboo');
    expect(roleUnlocked(s, role('ninja'))).toBe(true);
  });
  it('change the hero', () => {
    const s = save();
    expect(roleOf(s).id).toBe('squire');
    s.heroRole = 'archer';
    expect(baseDefFor(s, 'hero').range).toBe(HERO.range + 2);
    expect(baseDefFor(s, 'hero').power.effect).toBe('area');
  });
});

describe('colour forms', () => {
  it('change at rare and legendary levels', () => {
    const s = save();
    expect(variantOf(s, 'fox')!.tier).toBe('common');
    s.xp = { fox: xpToReach(RARE_LEVEL) };
    expect(variantOf(s, 'fox')!.tier).toBe('rare');
    s.xp = { fox: xpToReach(LEGEND_LEVEL) };
    expect(variantOf(s, 'fox')!.tier).toBe('legendary');
    expect(variantOf(s, 'fox')!.special).toBeTruthy();
  });
  it('every animal has a common form with a fact', () => {
    const s = save();
    for (const id of Object.keys(ANIMALS)) expect(variantOf(s, id)?.fact.length).toBeGreaterThan(10);
  });
});

describe('grantXp', () => {
  it('reports level-ups, new forms and new roles', () => {
    const s = save();
    const ups = grantXp(s, { hero: xpToReach(2), fox: xpToReach(RARE_LEVEL), bear: 0 });
    const hero = ups.find((u) => u.id === 'hero')!;
    expect(hero.to).toBe(2);
    expect(hero.newRoles.map((r) => r.id)).toEqual(['archer', 'healer']);
    const fox = ups.find((u) => u.id === 'fox')!;
    expect(fox.newForm?.tier).toBe('rare');
    expect(ups.find((u) => u.id === 'bear')).toBeUndefined();
    expect(grantXp(s, { hero: 1 })).toEqual([]);
  });
  it('unitDefFor stacks level, form and gear', () => {
    const s = save();
    s.xp = { fox: xpToReach(RARE_LEVEL) };
    expect(unitDefFor(s, 'fox').hp).toBeGreaterThanOrEqual(baseDefFor(s, 'fox').hp);
    expect(baseDefFor(s, 'fox').hp).toBeGreaterThan(ANIMALS.fox.hp);
  });
});
