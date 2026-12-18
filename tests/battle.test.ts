import { describe, expect, it } from 'vitest';
import { Battle, Unit, planEnemyTurn, reachable, resolveAttack, turnOrder, outcome } from '../src/battle/logic';
import { ANIMALS, ENEMIES, HERO } from '../src/data/units';

const unit = (uid: number, def = HERO, team: 'ally' | 'enemy' = 'ally', x = 0, y = 0): Unit =>
  ({ uid, def, team, x, y, hp: def.hp, maxHp: def.hp, stunned: false });

const field = (units: Unit[], map = ['.....', '.....', '.....']): Battle =>
  ({ map, units, w: map[0].length, h: map.length });

describe('movement', () => {
  it('respects move range and blocked tiles', () => {
    const hero = unit(0, { ...HERO, move: 2 });
    const b = field([hero], ['.T...', '.....', '.....']);
    const tiles = reachable(b, hero);
    expect(tiles.some((t) => t.x === 1 && t.y === 0)).toBe(false);
    expect(tiles.every((t) => t.x + t.y <= 2)).toBe(true);
  });
  it('lets flyers cross water', () => {
    const eagle = unit(0, ANIMALS.eagle);
    const b = field([eagle], ['.~~..', '.~~..', '.~~..']);
    expect(reachable(b, eagle).some((t) => t.x === 3)).toBe(true);
  });
  it('cannot pass through enemies', () => {
    const hero = unit(0, { ...HERO, move: 3 });
    const wolf = unit(1, ENEMIES.wolf, 'enemy', 1, 0);
    const b = field([hero, wolf], ['.....']);
    expect(reachable(b, hero).some((t) => t.x === 2)).toBe(false);
  });
});

describe('attacks', () => {
  it('power move answered right doubles damage, wrong is lighter', () => {
    const mk = () => [unit(0), unit(1, ENEMIES.boar, 'enemy', 1, 0)] as const;
    const noBlock = () => 0.999; // never roll a block, so the damage comparison is stable
    const [a1, t1] = mk(); const normal = resolveAttack(field([a1, t1]), a1, t1, { power: false, correct: false, rng: noBlock })[0].amount;
    const [a2, t2] = mk(); const strong = resolveAttack(field([a2, t2]), a2, t2, { power: true, correct: true, rng: noBlock })[0].amount;
    const [a3, t3] = mk(); const weak = resolveAttack(field([a3, t3]), a3, t3, { power: true, correct: false, rng: noBlock })[0].amount;
    expect(strong).toBe(normal * 2);
    expect(weak).toBeLessThan(normal);
    expect(weak).toBeGreaterThan(0);
    expect(t2.stunned).toBe(true); // Shield Bash stuns
  });
  it('bear swipe hits neighbours of the target', () => {
    const bear = unit(0, ANIMALS.bear);
    const w1 = unit(1, ENEMIES.wolf, 'enemy', 1, 0);
    const w2 = unit(2, ENEMIES.wolf, 'enemy', 2, 0);
    resolveAttack(field([bear, w1, w2]), bear, w1, { power: true, correct: true });
    expect(w2.hp).toBeLessThan(w2.maxHp);
  });
  it('badger rally heals allies', () => {
    const badger = unit(0, ANIMALS.badger);
    const hero = unit(1, HERO, 'ally', 0, 2); hero.hp = 5;
    const wolf = unit(2, ENEMIES.wolf, 'enemy', 1, 0);
    resolveAttack(field([badger, hero, wolf]), badger, wolf, { power: true, correct: true });
    expect(hero.hp).toBeGreaterThan(5);
  });
});

describe('turns and AI', () => {
  it('orders by speed', () => {
    const b = field([unit(0, ANIMALS.bear), unit(1, ANIMALS.fox, 'ally', 1, 0), unit(2, ENEMIES.wolf, 'enemy', 4, 0)]);
    expect(turnOrder(b).map((u) => u.def.id)).toEqual(['fox', 'wolf', 'bear']);
  });
  it('enemy moves toward and attacks the weakest in reach', () => {
    const hero = unit(0, HERO, 'ally', 0, 0);
    const fox = unit(1, ANIMALS.fox, 'ally', 0, 2); fox.hp = 3;
    const wolf = unit(2, ENEMIES.wolf, 'enemy', 4, 1);
    const plan = planEnemyTurn(field([hero, fox, wolf]), wolf);
    expect(plan.target).toBe(fox);
  });
  it('detects win and loss', () => {
    const hero = unit(0); const wolf = unit(1, ENEMIES.wolf, 'enemy', 2, 0);
    const b = field([hero, wolf]);
    expect(outcome(b)).toBeNull();
    wolf.hp = 0; expect(outcome(b)).toBe('win');
    wolf.hp = 5; hero.hp = 0; expect(outcome(b)).toBe('lose');
  });
});
