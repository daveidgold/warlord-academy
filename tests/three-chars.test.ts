import { describe, expect, it } from 'vitest';
import { CHARS, animate, hasModel } from '../src/three/chars';
import { ITEM_LIST } from '../src/gear/items';

describe('3D characters', () => {
  it('has models for the first cast', () => {
    for (const id of ['hero', 'bear', 'macaque', 'wolf', 'fang', 'boar']) expect(hasModel(id)).toBe(true);
    expect(hasModel('raven')).toBe(false);
  });

  it('builds every character with every piece of gear it could wear, and poses it', () => {
    const items = ITEM_LIST.filter((i) => i.slot !== 'potion');
    for (const id of Object.keys(CHARS)) {
      for (const it of items) {
        const gear = { [it.slot]: it.id };
        const r = CHARS[id](gear);
        expect(r.root.children.length).toBeGreaterThan(0);
        for (const a of [{}, { walk: 0.3 }, { attack: 0.4 }, { cast: true }, { hurt: 0.5 }, { ko: true }, { guard: true }, { aim: true }]) animate(r, 1.5, a);
      }
    }
  });

  it('shows equipped gear as real parts', () => {
    const plain = CHARS.hero({});
    const armed = CHARS.hero({ weapon: 'steel_sword', armor: 'knights_plate', charm: 'golden_clover_charm' });
    expect(plain.handR.getObjectByName('weapon')).toBeUndefined();
    expect(armed.handR.getObjectByName('weapon')).toBeDefined();
    expect(armed.chest.getObjectByName('charm')).toBeDefined();
    let n0 = 0, n1 = 0;
    plain.root.traverse(() => n0++); armed.root.traverse(() => n1++);
    expect(n1).toBeGreaterThan(n0 + 10);
  });
});
