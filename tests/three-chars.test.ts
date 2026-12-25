import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CHARS, animate, recolor } from '../src/three/chars';
import { MODELS, hasModel } from '../src/three/models';
import { ANIMALS, ENEMIES } from '../src/data/units';
import { ITEM_LIST } from '../src/gear/items';
import { VARIANTS } from '../src/growth';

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

  it('recolours like the CSS filters the flat sprites use', () => {
    const one = (css: string, hex: string) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: hex }));
      recolor(m, css);
      return (m.material as THREE.MeshStandardMaterial).color.getRGB({ r: 0, g: 0, b: 0 } as THREE.Color, THREE.SRGBColorSpace);
    };
    const sep = one('sepia(1)', '#ffffff');
    expect(sep.r).toBeCloseTo(1, 3); expect(sep.b).toBeCloseTo(0.937, 2);
    const g = one('grayscale(1) brightness(.5)', '#ff8000');
    expect(g.r).toBeCloseTo(g.g, 3); expect(g.g).toBeCloseTo(g.b, 3); expect(g.r).toBeGreaterThan(0.2); expect(g.r).toBeLessThan(0.5);
    const hue = one('hue-rotate(180deg)', '#ff0000');
    expect(hue.r).toBeLessThan(hue.g); // red swings toward cyan
  });

  it("shows an animal's colour form on its model, without tinting its gear or other animals", () => {
    const colours = (o: THREE.Object3D) => {
      const out: THREE.Color[] = [];
      o.traverse((x) => {
        const m = x as THREE.Mesh;
        if (m.isMesh && (m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) out.push((m.material as THREE.MeshStandardMaterial).color);
      });
      return out;
    };
    const grey = (c: THREE.Color) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 0.02;
    const silver = VARIANTS.fox.find((v) => v.name === 'Silver Fox')!;
    expect(colours(MODELS.fox({ tint: silver.filter }).root).every(grey)).toBe(true);
    const withCharm = MODELS.fox({ tint: silver.filter, charm: 'golden_clover_charm' });
    expect(colours(withCharm.chest.getObjectByName('charm')!).some((c) => !grey(c))).toBe(true); // gear keeps its colour
    expect(colours(MODELS.fox({}).root).some((c) => !grey(c))).toBe(true); // shared materials untouched
    for (const [id, list] of Object.entries(VARIANTS)) for (const v of list) MODELS[id]({ tint: v.filter });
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
