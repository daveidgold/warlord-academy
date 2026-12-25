import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CHARS, animate } from '../src/three/chars';
import { MODELS, hasModel } from '../src/three/models';
import { ANIMALS, ENEMIES } from '../src/data/units';
import { ITEM_LIST } from '../src/gear/items';

describe('3D characters', () => {
  it('has a model for every friend and enemy', () => {
    for (const id of ['hero', ...Object.keys(ANIMALS), ...Object.keys(ENEMIES)]) expect(hasModel(id), id).toBe(true);
    expect(hasModel('nobody')).toBe(false);
  });

  it('builds every character with every piece of gear it could wear, and poses it', () => {
    const items = ITEM_LIST.filter((i) => i.slot !== 'potion');
    for (const id of Object.keys(MODELS)) {
      for (const it of items) {
        const gear = { [it.slot]: it.id };
        const r = MODELS[id](gear);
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
    const verts = (o: THREE.Object3D) => { let n = 0; o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) n += m.geometry.getAttribute('position').count; }); return n; };
    expect(verts(armed.root)).toBeGreaterThan(verts(plain.root) + 1000);
  });

  it("gives the ninja monkey two single after-images, not one with a copy of the other inside", () => {
    const r = CHARS.macaque({});
    const verts = (o: THREE.Object3D) => { let n = 0; o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) n += m.geometry.getAttribute('position').count; }); return n; };
    expect(r.ghosts).toHaveLength(2);
    const [a, b] = r.ghosts!;
    expect(a.children).toHaveLength(1);
    expect(b.children).toHaveLength(1);
    expect(verts(b)).toBe(verts(a));
  });
});
