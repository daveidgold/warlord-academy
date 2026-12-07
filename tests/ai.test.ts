import { describe, expect, it } from 'vitest';
import { Battle, Unit, dist, planEnemyTurn } from '../src/battle/logic';
import { ANIMALS, ENEMIES, HERO } from '../src/data/units';

const unit = (uid: number, def = HERO, team: 'ally' | 'enemy' = 'ally', x = 0, y = 0): Unit =>
  ({ uid, def, team, x, y, hp: def.hp, maxHp: def.hp, stunned: false });
const field = (units: Unit[], map = ['........', '........', '........', '........', '........', '........', '........']): Battle =>
  ({ map, units, w: map[0].length, h: map.length });

describe('smart AI', () => {
  it('prefers a KO over hitting a full-HP foe', () => {
    const wolf = unit(0, ENEMIES.wolf, 'enemy', 4, 3);
    const hero = unit(1, HERO, 'ally', 3, 3);
    const fox = unit(2, ANIMALS.fox, 'ally', 5, 3); fox.hp = 2;
    const plan = planEnemyTurn(field([wolf, hero, fox]), wolf);
    expect(plan.target).toBe(fox);
  });

  it('prefers a healer when damage is otherwise equal', () => {
    const wolf = unit(0, ENEMIES.wolf, 'enemy', 4, 3);
    const badger = unit(1, ANIMALS.badger, 'ally', 3, 3);
    const same = { ...ANIMALS.badger, power: { ...ANIMALS.badger.power, effect: 'none' as const } };
    const other = unit(2, same, 'ally', 5, 3);
    expect(planEnemyTurn(field([wolf, badger, other]), wolf).target).toBe(badger);
    expect(planEnemyTurn(field([wolf, other, badger].map((x) => x)), wolf).target).toBe(badger);
  });

  it('retreats when badly hurt and no KO is possible', () => {
    const wolf = unit(0, ENEMIES.wolf, 'enemy', 4, 3); wolf.hp = 3;
    const hero = unit(1, HERO, 'ally', 2, 3);
    const bear = unit(2, ANIMALS.bear, 'ally', 2, 2);
    const b = field([wolf, hero, bear]);
    const plan = planEnemyTurn(b, wolf);
    const before = Math.min(dist(wolf, hero), dist(wolf, bear));
    expect(Math.min(dist(plan.move, hero), dist(plan.move, bear))).toBeGreaterThan(before);
  });

  it('prefers a cover tile when two attack tiles are otherwise equal', () => {
    const boar = unit(0, { ...ENEMIES.boar, move: 1 }, 'enemy', 3, 1);
    const hero = unit(1, HERO, 'ally', 3, 3);
    // boar can step to (3,2) plain, or (2,1)->no; use two tiles adjacent to the hero in reach
    const b = field([boar, hero], ['........', '........', '..f.....', '........', '........', '........', '........']);
    boar.x = 2; boar.y = 1; // (2,2) is cover and adjacent to hero? dist((2,2),(3,3)) = 2
    hero.x = 3; hero.y = 2;
    const plan = planEnemyTurn(b, boar);
    expect(plan.target).toBe(hero);
    expect(plan.move).toEqual({ x: 2, y: 2 });
  });

  it("'easy' keeps the old weakest-target choice", () => {
    const hero = unit(0, HERO, 'ally', 0, 0);
    const fox = unit(1, ANIMALS.fox, 'ally', 0, 2); fox.hp = 3;
    const wolf = unit(2, ENEMIES.wolf, 'enemy', 4, 1);
    const plan = planEnemyTurn(field([hero, fox, wolf]), wolf, 'easy');
    expect(plan.target).toBe(fox);
  });

  it('is deterministic', () => {
    const wolf = unit(0, ENEMIES.wolf, 'enemy', 4, 3);
    const hero = unit(1, HERO, 'ally', 1, 3);
    const fox = unit(2, ANIMALS.fox, 'ally', 6, 5);
    const b = field([wolf, hero, fox]);
    expect(planEnemyTurn(b, wolf)).toEqual(planEnemyTurn(b, wolf));
  });
});
