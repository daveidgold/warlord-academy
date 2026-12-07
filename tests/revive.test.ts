import { describe, expect, it } from 'vitest';
import { Battle, KO_TURNS, Unit, outcome, reachable, revivable, revive, unitAt } from '../src/battle/logic';
import { ANIMALS, ENEMIES, HERO } from '../src/data/units';

const unit = (uid: number, def = HERO, team: 'ally' | 'enemy' = 'ally', x = 0, y = 0): Unit =>
  ({ uid, def, team, x, y, hp: def.hp, maxHp: def.hp, stunned: false });
const field = (units: Unit[], map = ['.....', '.....', '.....']): Battle => ({ map, units, w: map[0].length, h: map.length });

describe('knocked out and revive', () => {
  it('a knocked-out teammate keeps their square and can be revived from next door', () => {
    const hero = unit(0, HERO, 'ally', 0, 0);
    const fox = unit(1, ANIMALS.fox, 'ally', 1, 0);
    fox.hp = 0; fox.ko = KO_TURNS;
    const wolf = unit(2, ENEMIES.wolf, 'enemy', 4, 2);
    const b = field([hero, fox, wolf]);
    expect(unitAt(b, 1, 0)).toBe(fox);
    expect(reachable(b, hero).some((t) => t.x === 1 && t.y === 0)).toBe(false);
    expect(revivable(b, hero)).toEqual([fox]);
    expect(outcome(b)).toBeNull();
  });
  it('a right answer revives with half HP, a wrong one with a quarter', () => {
    const fox = unit(1, ANIMALS.fox);
    fox.hp = 0; fox.ko = 2;
    expect(revive(fox, true)).toBe(Math.round(fox.maxHp / 2));
    expect(fox.ko).toBeUndefined();
    fox.hp = 0; fox.ko = 1;
    expect(revive(fox, false)).toBe(Math.round(fox.maxHp / 4));
  });
  it('the battle is lost when everyone is down, even if someone could still be revived', () => {
    const hero = unit(0); hero.hp = 0; hero.ko = 2;
    const b = field([hero, unit(1, ENEMIES.wolf, 'enemy', 3, 0)]);
    expect(outcome(b)).toBe('lose');
  });
});

import { loseFriends } from '../src/mp';
import { newSave } from '../src/state';

describe('hard mode loss', () => {
  it('removes fallen friends from party and team and returns their gear', () => {
    const s = newSave('Gio', 'fox');
    s.party.push('bear');
    s.team = ['fox', 'bear'];
    s.equipment = { bear: { weapon: 'w1' } };
    const lost = loseFriends(s, ['bear', 'hero']);
    expect(lost).toEqual(['bear']);
    expect(s.party).toEqual(['fox']);
    expect(s.team).toEqual(['fox']);
    expect(s.inventory?.w1).toBe(1);
    expect(s.equipment?.bear).toBeUndefined();
  });
});
