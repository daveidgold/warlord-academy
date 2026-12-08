import { describe, expect, it } from 'vitest';
import { Battle, Unit, blockChance, damage, resolveAttack, sideOf } from '../src/battle/logic';
import { ENEMIES, HERO } from '../src/data/units';

const unit = (uid: number, def = HERO, team: 'ally' | 'enemy' = 'ally', x = 0, y = 0, fx = 0, fy = -1): Unit =>
  ({ uid, def, team, x, y, hp: def.hp, maxHp: def.hp, stunned: false, fx, fy, mp: 10, maxMp: 10 });
const field = (units: Unit[]): Battle => ({ map: ['...', '...', '...'], units, w: 3, h: 3 });

describe('facing and blocking', () => {
  it('knows front, side and back', () => {
    const t = unit(0, HERO, 'ally', 1, 1, 0, -1); // facing up
    expect(sideOf(t, { x: 1, y: 0 })).toBe('front');
    expect(sideOf(t, { x: 0, y: 1 })).toBe('side');
    expect(sideOf(t, { x: 1, y: 2 })).toBe('back');
  });
  it('hits from behind hurt more, and cannot be blocked', () => {
    const wolf = unit(1, ENEMIES.wolf, 'enemy', 1, 2, 0, -1);
    const hero = unit(0, HERO, 'ally', 1, 1, 0, -1);
    const b = field([hero, wolf]);
    expect(blockChance(hero, 'back')).toBe(0);
    const r = resolveAttack(b, wolf, hero, { power: false, correct: false, rng: () => 0 })[0];
    expect(r.side).toBe('back');
    expect(r.blocked).toBe(false);
    expect(r.amount).toBe(damage(wolf, hero, 1.3));
  });
  it('blocks from the front halve damage and cost 1 MP; guarding helps', () => {
    const wolf = unit(1, ENEMIES.wolf, 'enemy', 1, 0, 0, 1);
    const hero = unit(0, HERO, 'ally', 1, 1, 0, -1);
    const b = field([hero, wolf]);
    const before = blockChance(hero, 'front');
    hero.guard = true;
    expect(blockChance(hero, 'front')).toBeGreaterThan(before);
    const r = resolveAttack(b, wolf, hero, { power: false, correct: false, rng: () => 0 })[0];
    expect(r.blocked).toBe(true);
    expect(r.amount).toBe(Math.max(1, Math.floor(damage(wolf, hero, 1) / 2)));
    expect(hero.mp).toBe(9);
    hero.mp = 0;
    expect(blockChance(hero, 'front')).toBe(0); // no MP, no block
  });
});
