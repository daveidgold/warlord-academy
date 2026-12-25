/**
 * The 3D world map. The overworld scene keeps its own logic and DOM (tiles, places, walking);
 * this view draws the land as a little diorama behind it: rolling ground, paths, rivers and sea,
 * forests, mountains, houses, and a 3D landmark for every place, with the hero and a partner
 * walking on it. Taps on the land are passed on as clicks on the matching DOM tile.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { OverworldDef, Poi } from '../data/overworld';
import { cover, fogColor, Look, lookOf, mat, rng, rock, skyTexture, tree } from './board';
import { animate, compact, Gear } from './chars';
import { MODELS } from './models';
import { onTap } from './taps';

export interface OwPlace { poi: Poi; done: boolean; locked: boolean; label: string }
export interface OverworldView {
  /** Move the hero and partner (they walk there). */
  actors(hero: { x: number; y: number }, partner: { x: number; y: number }, instant?: boolean): void;
  dispose(): void;
}
interface Opts {
  host: HTMLElement;
  def: OverworldDef;
  places: OwPlace[];
  hero: Gear;
  partner?: string;
  /** The partner's job outfit and colour form. */
  partnerGear?: Gear;
  reduced: boolean;
  /** The 3D map stopped working (its WebGL context was lost): show the flat map again. */
  lost?: () => void;
  tile: (x: number, y: number) => HTMLElement | null;
}

const WATER_Y = -0.2;
const HEIGHT: Record<string, number> = { '~': -0.55, '#': -0.55, M: 0.35, T: 0.04 };
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Static scenery is baked into one mesh per material, so a whole land is a handful of draw calls. */
class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  bake(o: THREE.Object3D) {
    o.updateMatrixWorld(true);
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh || Array.isArray(m.material)) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', m.geometry.getAttribute('position').clone());
      g.setAttribute('normal', m.geometry.getAttribute('normal').clone());
      if (m.geometry.index) g.setIndex(m.geometry.index.clone());
      const flat = g.applyMatrix4(m.matrixWorld).toNonIndexed();
      const list = this.parts.get(m.material) ?? []; list.push(flat); this.parts.set(m.material, list);
    });
  }
  build(parent: THREE.Object3D) {
    for (const [m, list] of this.parts) {
      const geo = mergeGeometries(list, false);
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    }
    this.parts.clear();
  }
}

// ------------------------------------------------------------------ small builders
const M = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1], r: [number, number, number] = [0, 0, 0]) => {
  const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; return o;
};
const G = (...kids: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...kids); return g; };
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (r0: number, r1: number, h: number, seg = 12) => new THREE.CylinderGeometry(r0, r1, h, seg);
const prism = (w: number, h: number, d: number) => { // a gable roof along X
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2); return g;
};
const pyramid = (r: number, h: number) => new THREE.ConeGeometry(r, h, 4, 1);
const glow = (c: string) => new THREE.MeshBasicMaterial({ color: c });

function columns(n: number, w: number, d: number, h: number, c = '#f2ecdc') {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) for (const z of [-d / 2, d / 2]) g.add(M(cyl(0.045, 0.05, h, 10), mat(c), [-w / 2 + (i * w) / (n - 1), h / 2, z]));
  return g;
}
function flag(color: string, h = 0.9) {
  const g = new THREE.Group();
  g.add(M(cyl(0.015, 0.015, h, 6), mat('#5a3a22'), [0, h / 2, 0]));
  const cloth = M(box(0.26, 0.17, 0.01), mat(color), [0.13, h - 0.1, 0]); cloth.name = 'cloth';
  g.add(cloth);
  return g;
}
function house(land: string, r: () => number): THREE.Group {
  const g = new THREE.Group();
  if (land === 'isles') {
    g.add(M(box(0.6, 0.34, 0.5), mat('#f4ecdc'), [0, 0.17, 0]));
    g.add(M(box(0.62, 0.05, 0.52), mat('#6a3a22'), [0, 0.1, 0]));
    const roof = M(pyramid(0.46, 0.26), mat('#3a3f4a', { flatShading: true }), [0, 0.47, 0], [1.25, 1, 1.05], [0, Math.PI / 4, 0]); g.add(roof);
    g.add(M(box(0.12, 0.2, 0.02), mat('#8a2a1a'), [0, 0.1, 0.26]));
  } else if (land === 'aurelia' || land === 'olympos') {
    const white = mat(land === 'olympos' ? '#f8f6f0' : '#f0e2c8');
    g.add(M(box(0.62, 0.36, 0.48), white, [0, 0.18, 0]));
    g.add(M(prism(0.66, 0.16, 0.54), mat(land === 'olympos' ? '#3a7ac8' : '#c8643a', { flatShading: true }), [0, 0.36, 0]));
    g.add(M(box(0.12, 0.2, 0.02), mat('#6a4a2a'), [0, 0.1, 0.25]));
    for (const x of [-0.18, 0.18]) g.add(M(box(0.08, 0.08, 0.02), mat('#3a5a8a'), [x, 0.22, 0.245]));
  } else {
    g.add(M(box(0.56, 0.36, 0.46), mat('#f2e8d2'), [0, 0.18, 0]));
    for (const x of [-0.27, 0.27]) g.add(M(box(0.04, 0.36, 0.48), mat('#6a4a2a'), [x, 0.18, 0]));
    g.add(M(prism(0.64, 0.3, 0.56), mat(r() > 0.5 ? '#c8a050' : '#b8483a', { flatShading: true }), [0, 0.36, 0]));
    g.add(M(box(0.08, 0.2, 0.08), mat('#7a5a4a'), [0.15, 0.6, -0.06]));
    g.add(M(box(0.12, 0.2, 0.02), mat('#6a4a2a'), [0, 0.1, 0.235]));
  }
  g.rotation.y = (r() - 0.5) * 0.5;
  return g;
}
function peak(land: string, r: () => number): THREE.Group {
  const g = new THREE.Group();
  const h = 0.8 + r() * 0.55, rad = 0.55 + r() * 0.18;
  const rockC = land === 'aurelia' ? '#8a7a66' : land === 'olympos' ? '#b8b0a0' : land === 'isles' ? '#6a7a8a' : '#8a8a80';
  g.add(M(new THREE.ConeGeometry(rad, h, 7, 2), mat(rockC, { flatShading: true }), [0, h / 2, 0]));
  if (land !== 'aurelia' || r() > 0.5) g.add(M(new THREE.ConeGeometry(rad * 0.36, h * 0.36, 7, 1), mat('#f6f8ff', { flatShading: true }), [0, h * 0.84, 0]));
  g.rotation.y = r() * 6;
  return g;
}
function grapevines(r: () => number): THREE.Group {
  const g = new THREE.Group();
  for (const z of [-0.22, 0.12]) {
    g.add(M(box(0.8, 0.22, 0.12), mat('#5f8a36', { flatShading: true }), [0, 0.2, z]));
    for (let i = 0; i < 4; i++) g.add(M(new THREE.IcosahedronGeometry(0.04, 0), mat('#6a3a8a'), [-0.3 + i * 0.2 + r() * 0.05, 0.12, z + 0.07]));
  }
  return g;
}

// ------------------------------------------------------------------ landmarks
function castle(stone = '#9a968a', roof = '#7a2a2a', dark = false) {
  const g = new THREE.Group(), sm = mat(dark ? '#4a4650' : stone, { flatShading: true }), rm = mat(roof, { flatShading: true });
  g.add(M(box(1.2, 0.55, 0.9), sm, [0, 0.28, 0]));
  for (let i = 0; i < 6; i++) g.add(M(box(0.14, 0.12, 0.14), sm, [-0.5 + i * 0.2, 0.61, 0.45]));
  for (const [x, z] of [[-0.6, -0.45], [0.6, -0.45], [-0.6, 0.45], [0.6, 0.45]]) {
    g.add(M(cyl(0.17, 0.19, 0.9, 10), sm, [x, 0.45, z]));
    g.add(M(new THREE.ConeGeometry(0.22, 0.4, 10), rm, [x, 1.1, z]));
  }
  g.add(M(cyl(0.24, 0.26, 1.3, 10), sm, [0, 0.65, -0.1]));
  g.add(M(new THREE.ConeGeometry(0.3, 0.5, 10), rm, [0, 1.55, -0.1]));
  g.add(M(box(0.26, 0.34, 0.03), mat('#3a2418'), [0, 0.17, 0.46]));
  const f = flag(dark ? '#5a1a1a' : '#c0302a', 0.5); f.position.set(0, 1.75, -0.1); g.add(f);
  return g;
}
function pagoda(dark = false) {
  const g = new THREE.Group(), wall = mat(dark ? '#d8d0c4' : '#f4ecdc'), roof = mat(dark ? '#2a2a34' : '#3a4a5a', { flatShading: true });
  g.add(M(box(1.0, 0.25, 0.9), mat('#7a7468', { flatShading: true }), [0, 0.12, 0]));
  for (let i = 0; i < 3; i++) {
    const s = 1 - i * 0.24, y = 0.25 + i * 0.42;
    g.add(M(box(0.7 * s, 0.3, 0.6 * s), wall, [0, y + 0.15, 0]));
    g.add(M(pyramid(0.75 * s, 0.24), roof, [0, y + 0.38, 0], [1.25, 1, 1.1], [0, Math.PI / 4, 0]));
  }
  g.add(M(cyl(0.02, 0.02, 0.3, 6), mat('#e2b33a', { metalness: 0.8, roughness: 0.3 }), [0, 1.65, 0]));
  return g;
}
function torii() {
  const g = new THREE.Group(), red = mat('#d0402a');
  for (const x of [-0.3, 0.3]) g.add(M(cyl(0.04, 0.045, 0.7, 10), red, [x, 0.35, 0]));
  g.add(M(box(0.86, 0.06, 0.08), mat('#2a2a2a'), [0, 0.74, 0], [1, 1, 1], [0, 0, 0]));
  g.add(M(box(0.7, 0.05, 0.06), red, [0, 0.6, 0]));
  return g;
}
function shrine() {
  const g = new THREE.Group();
  g.add(M(box(0.7, 0.08, 0.6), mat('#9a968a'), [0, 0.04, -0.15]));
  g.add(M(box(0.5, 0.32, 0.4), mat('#c0402a'), [0, 0.24, -0.15]));
  g.add(M(pyramid(0.55, 0.26), mat('#3a3f4a', { flatShading: true }), [0, 0.53, -0.15], [1.3, 1, 1.1], [0, Math.PI / 4, 0]));
  const t = torii(); t.position.set(0, 0, 0.35); t.scale.setScalar(0.8); g.add(t);
  return g;
}
function temple(roofC = '#f4efe2', onHill = false) {
  const g = new THREE.Group(), stone = mat('#f2ecdc');
  const y0 = onHill ? 0.35 : 0;
  if (onHill) g.add(M(new THREE.CylinderGeometry(0.75, 0.95, 0.35, 9), mat('#b8b0a0', { flatShading: true }), [0, 0.17, 0]));
  g.add(M(box(1.0, 0.08, 0.7), stone, [0, y0 + 0.04, 0]));
  g.add(M(box(0.9, 0.06, 0.6), stone, [0, y0 + 0.11, 0]));
  const c = columns(5, 0.78, 0.48, 0.5); c.position.y = y0 + 0.14; g.add(c);
  g.add(M(box(0.92, 0.07, 0.62), stone, [0, y0 + 0.68, 0]));
  g.add(M(prism(0.92, 0.16, 0.62), mat(roofC, { flatShading: true }), [0, y0 + 0.72, 0]));
  return g;
}
function school() {
  const g = new THREE.Group();
  g.add(M(box(0.9, 0.45, 0.6), mat('#f4ead2'), [0, 0.22, 0]));
  g.add(M(prism(0.96, 0.3, 0.68), mat('#3a6ad0', { flatShading: true }), [0, 0.45, 0]));
  g.add(M(box(0.26, 0.5, 0.26), mat('#f4ead2'), [0, 0.7, 0.05]));
  g.add(M(cyl(0.08, 0.08, 0.02, 16), mat('#ffffff'), [0, 0.8, 0.185], [1, 1, 1], [Math.PI / 2, 0, 0]));
  g.add(M(pyramid(0.24, 0.24), mat('#3a6ad0', { flatShading: true }), [0, 1.07, 0.05], [1, 1, 1], [0, Math.PI / 4, 0]));
  g.add(M(box(0.16, 0.24, 0.02), mat('#6a4a2a'), [0, 0.12, 0.305]));
  for (const x of [-0.3, 0.3]) g.add(M(box(0.12, 0.12, 0.02), mat('#8ac0ff'), [x, 0.26, 0.305]));
  const f = flag('#ffd23a', 0.4); f.position.set(0, 1.18, 0.05); g.add(f);
  return g;
}
function villa() {
  const g = temple('#c8643a');
  g.add(M(box(0.5, 0.35, 0.3), mat('#f0e2c8'), [0.55, 0.18, -0.25]));
  g.add(M(prism(0.54, 0.14, 0.34), mat('#c8643a', { flatShading: true }), [0.55, 0.35, -0.25]));
  return g;
}
function tents(c: string, n = 3, banner = true) {
  const g = new THREE.Group();
  const spots: [number, number][] = [[-0.3, -0.15], [0.3, -0.2], [0, 0.25]];
  for (let i = 0; i < n; i++) g.add(M(pyramid(0.3, 0.42), mat(i % 2 ? c : '#e8dcc0', { flatShading: true }), [spots[i][0], 0.21, spots[i][1]], [1, 1, 1], [0, Math.PI / 4 + i, 0]));
  if (banner) { const f = flag(c, 0.95); f.position.set(0.35, 0, 0.25); g.add(f); }
  g.add(M(cyl(0.12, 0.14, 0.06, 8), mat('#5a5048'), [-0.25, 0.03, 0.3]));
  return g;
}
function aqueduct() {
  const g = new THREE.Group(), st = mat('#e0cca0', { flatShading: true });
  for (let i = 0; i < 4; i++) g.add(M(box(0.12, 0.7, 0.22), st, [-0.6 + i * 0.4, 0.35, 0]));
  g.add(M(box(1.45, 0.1, 0.24), st, [0, 0.72, 0]));
  for (let i = 0; i < 7; i++) g.add(M(box(0.08, 0.3, 0.2), st, [-0.66 + i * 0.22, 0.92, 0]));
  g.add(M(box(1.45, 0.08, 0.24), st, [0, 1.1, 0]));
  g.add(M(box(1.4, 0.03, 0.12), mat('#4ab0e8'), [0, 1.15, 0]));
  return g;
}
function arena() {
  const g = new THREE.Group();
  g.add(M(new THREE.CylinderGeometry(0.7, 0.75, 0.6, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#e8d8b0', roughness: 0.9, side: THREE.DoubleSide }), [0, 0.3, 0]));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.add(M(box(0.1, 0.18, 0.04), mat('#8a7a5a'), [Math.sin(a) * 0.74, 0.32, Math.cos(a) * 0.74], [1, 1, 1], [0, a, 0])); }
  g.add(M(cyl(0.66, 0.66, 0.04, 24), mat('#e0c890'), [0, 0.04, 0]));
  return g;
}
function theatre() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) g.add(M(new THREE.CylinderGeometry(0.75 - i * 0.12, 0.75 - i * 0.12, 0.12, 24, 1, false, Math.PI * 0.5, Math.PI), mat(i % 2 ? '#e8e2d2' : '#d8d0bc'), [0, 0.06 + i * 0.12, 0.1]));
  g.add(M(box(0.8, 0.05, 0.3), mat('#d8c8a0'), [0, 0.03, 0.4]));
  return g;
}
function waterfall() {
  const g = new THREE.Group();
  g.add(M(new THREE.DodecahedronGeometry(0.6, 0), mat('#7a7a72', { flatShading: true }), [0, 0.5, -0.25], [1.2, 1.1, 0.7]));
  const fall = M(box(0.34, 0.9, 0.04), new THREE.MeshStandardMaterial({ color: '#cfefff', emissive: '#6ab8e8', emissiveIntensity: 0.3, transparent: true, opacity: 0.85 }), [0, 0.45, 0.2]);
  fall.name = 'fall'; g.add(fall);
  for (let i = 0; i < 5; i++) g.add(M(new THREE.IcosahedronGeometry(0.08, 0), mat('#ffffff'), [(i - 2) * 0.08, 0.04, 0.3]));
  return g;
}
function stormTower() {
  const g = new THREE.Group(), dark = mat('#3a3448', { flatShading: true });
  g.add(M(new THREE.CylinderGeometry(0.35, 0.5, 0.4, 8), mat('#5a5468', { flatShading: true }), [0, 0.2, 0]));
  g.add(M(cyl(0.2, 0.28, 1.3, 8), dark, [0, 1.0, 0]));
  g.add(M(new THREE.ConeGeometry(0.3, 0.45, 8), mat('#2a2236', { flatShading: true }), [0, 1.85, 0]));
  g.add(M(box(0.08, 0.12, 0.02), glow('#c08aff'), [0, 1.2, 0.27]));
  const cloud = new THREE.Group(); cloud.name = 'storm';
  for (let i = 0; i < 6; i++) cloud.add(M(new THREE.IcosahedronGeometry(0.25 + (i % 3) * 0.06, 1), mat('#4a4458', { flatShading: true }), [Math.cos(i) * 0.4, 2.35 + Math.sin(i * 2) * 0.08, Math.sin(i) * 0.3]));
  const bolt = M(box(0.05, 0.6, 0.02), glow('#f0e0ff'), [0.25, 1.95, 0.2], [1, 1, 1], [0, 0, 0.3]); bolt.name = 'bolt'; cloud.add(bolt);
  g.add(cloud);
  return g;
}
function chest(open: boolean) {
  const g = new THREE.Group(), wood = mat(open ? '#7a6a5a' : '#9a6a3a'), gold = mat('#e2b33a', { metalness: 0.8, roughness: 0.3 });
  g.add(M(box(0.34, 0.2, 0.24), wood, [0, 0.1, 0]));
  g.add(M(box(0.36, 0.04, 0.26), gold, [0, 0.19, 0]));
  const lid = new THREE.Group(); lid.position.set(0, 0.2, -0.12);
  lid.add(M(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 12, 1, false, 0, Math.PI), wood, [0, 0, 0.12], [1, 1, 1], [0, 0, Math.PI / 2]));
  lid.add(M(box(0.05, 0.02, 0.26), gold, [0, 0.12, 0.12]));
  if (open) lid.rotation.x = -1.6;
  g.add(lid);
  if (!open) g.add(M(box(0.06, 0.08, 0.02), gold, [0, 0.14, 0.125]));
  return g;
}
function stone(scroll: boolean) {
  const g = new THREE.Group();
  g.add(M(new THREE.CapsuleGeometry(0.16, 0.36, 4, 10), mat('#8a8f9a', { flatShading: true }), [0, 0.32, 0], [1, 1, 0.55]));
  const rune = M(box(0.1, 0.22, 0.02), glow(scroll ? '#ffd86a' : '#6fd0ff'), [0, 0.38, 0.09], [1, 1, 1], [0, 0, 0.3]); rune.name = 'rune'; g.add(rune);
  const halo = M(new THREE.RingGeometry(0.22, 0.34, 24), new THREE.MeshBasicMaterial({ color: scroll ? '#ffd86a' : '#6fb6ff', transparent: true, opacity: 0.5, depthWrite: false }), [0, 0.03, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  halo.name = 'halo'; halo.castShadow = false; g.add(halo);
  return g;
}
function stall(land: string) {
  const g = new THREE.Group(), stripe = land === 'isles' ? '#c0302a' : land === 'ironhold' ? '#3a6ad0' : '#c8643a';
  g.add(M(box(0.6, 0.22, 0.3), mat('#9a6a3a'), [0, 0.11, 0]));
  for (const x of [-0.28, 0.28]) for (const z of [-0.13, 0.13]) g.add(M(cyl(0.015, 0.015, 0.55, 6), mat('#6a4a2a'), [x, 0.27, z]));
  for (let i = 0; i < 4; i++) g.add(M(box(0.16, 0.02, 0.42), mat(i % 2 ? '#ffffff' : stripe), [-0.24 + i * 0.16, 0.56, 0], [1, 1, 1], [0.2, 0, 0]));
  g.add(M(new THREE.SphereGeometry(0.06, 10, 8), mat('#d86a3a'), [-0.15, 0.27, 0.05]));
  g.add(M(cyl(0.05, 0.06, 0.12, 10), mat('#c8964a'), [0.05, 0.28, 0.02]));
  g.add(M(box(0.1, 0.08, 0.1), mat('#a8743a'), [0.2, 0.26, 0]));
  if (land === 'isles') { const l = M(new THREE.SphereGeometry(0.07, 10, 8), glow('#ff8a5a'), [0.28, 0.45, 0.16], [1, 1.3, 1]); g.add(l); }
  return g;
}
function dock(waterDir: [number, number]) {
  const g = new THREE.Group(), wood = mat('#8a5a32');
  const [dx, dz] = waterDir;
  const yaw = Math.atan2(dx, dz), len = Math.max(1, Math.hypot(dx, dz) + 0.2);
  const p = new THREE.Group(); p.rotation.y = yaw; g.add(p);
  p.add(M(box(0.4, 0.05, len), wood, [0, 0.02, len / 2 - 0.1]));
  for (const x of [-0.18, 0.18]) for (let z = 0.1; z < len; z += 0.4) p.add(M(cyl(0.025, 0.025, 0.6, 6), mat('#6a4426'), [x, -0.25, z]));
  const boat = new THREE.Group(); boat.name = 'boat'; boat.position.set(0.5, -0.12, len - 0.3); p.add(boat);
  boat.add(M(new THREE.CylinderGeometry(0.2, 0.12, 0.7, 10, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#7a4a26', side: THREE.DoubleSide, roughness: 0.8 }), [0, 0.05, 0], [1, 1, 1], [Math.PI / 2, 0, Math.PI]));
  boat.add(M(cyl(0.015, 0.015, 0.8, 6), mat('#5a3a22'), [0, 0.42, 0]));
  const sail = M(new THREE.PlaneGeometry(0.4, 0.5), new THREE.MeshStandardMaterial({ color: '#f6f0e0', side: THREE.DoubleSide, roughness: 0.9 }), [0, 0.48, 0.02], [1, 1, 1], [0, Math.PI / 2, 0]);
  sail.name = 'sail'; boat.add(sail);
  return g;
}
function npc(land: string) {
  const g = new THREE.Group();
  const robe = land === 'isles' ? '#5a3a7a' : land === 'aurelia' ? '#f2ecdc' : land === 'olympos' ? '#f6f2ea' : '#6a5a8a';
  g.add(M(new THREE.ConeGeometry(0.16, 0.48, 12), mat(robe), [0, 0.24, 0]));
  if (land === 'aurelia') g.add(M(box(0.06, 0.4, 0.2), mat('#a82a2a'), [0.06, 0.26, 0.04], [1, 1, 1], [0, 0, 0.5]));
  g.add(M(new THREE.SphereGeometry(0.1, 14, 10), mat('#f0c8a0'), [0, 0.55, 0]));
  g.add(M(new THREE.SphereGeometry(0.105, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat('#e8e8ec'), [0, 0.56, -0.01]));
  g.add(M(new THREE.SphereGeometry(0.06, 10, 8), mat('#f2f2f4'), [0, 0.5, 0.06], [1, 1.2, 0.6]));
  g.add(M(cyl(0.012, 0.014, 0.65, 6), mat('#6a4a2a'), [0.16, 0.32, 0.05]));
  g.add(M(new THREE.SphereGeometry(0.025, 8, 6), glow('#8affd0'), [0.16, 0.66, 0.05]));
  return g;
}
function emojiSprite(emoji: string, size = 0.5) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!; x.font = '96px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(emoji, 64, 72);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true })); s.scale.setScalar(size); s.position.y = size * 0.6;
  return s;
}

/** The 3D landmark for a place on the map. */
function landmark(land: string, p: OwPlace, look: Look, r: () => number, waterDir: [number, number]): THREE.Group {
  const { poi } = p;
  const g = new THREE.Group();
  switch (poi.kind) {
    case 'academy': g.add(land === 'isles' ? shrine() : land === 'aurelia' ? villa() : land === 'olympos' ? temple('#f4efe2') : school()); break;
    case 'elder': g.add(npc(land)); break;
    case 'merchant': g.add(stall(land)); break;
    case 'friend': { const s = emojiSprite(poi.icon ?? '🐿️', 0.55); s.name = 'bob'; g.add(s); break; }
    case 'chest': g.add(chest(p.done)); break;
    case 'stone': g.add(stone(poi.name === 'Scroll Stone')); break;
    case 'dock': g.add(dock(waterDir)); break;
    case 'battle': {
      const id = poi.place ?? poi.id;
      const L: Record<string, () => THREE.Group> = {
        thornwood: () => tents('#8a2a1a'), keep: () => castle(), bamboo: () => { const b = G(tree('bamboo', look, r, 1.1), tree('bamboo', look, r, 0.9)); b.children[1].position.set(0.35, 0, 0.2); return b; },
        falls: waterfall, fortress: () => pagoda(true), aqueduct, camp: () => tents('#a82a2a'), arena,
        olive: () => { const b = G(tree('olive', look, r, 1.1), tree('olive', look, r, 0.9)); b.children[1].position.set(0.35, 0, -0.2); return b; },
        theatre, acropolis: () => temple('#f4efe2', true), citadel: stormTower,
      };
      g.add((L[id] ?? (() => castle()))());
      const f = flag(p.done ? '#3a9ad8' : '#d8302a', 0.85); f.position.set(-0.42, 0, 0.35); g.add(f);
      break;
    }
  }
  return g;
}

// ------------------------------------------------------------------ the view
export function createOverworldView(o: Opts): OverworldView | null {
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  const { def, host } = o;
  const land = def.country, look = lookOf(land), r = rng(land.length * 977 + 13);
  const map = def.map, W = map[0].length, H = map.length;
  const canvas = renderer.domElement; canvas.className = 'ow3d';
  host.prepend(canvas);
  const labelLayer = document.createElement('div'); labelLayer.className = 'ow3d-labels'; host.append(labelLayer);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  scene.background = skyTexture(land);
  scene.fog = new THREE.Fog(fogColor(land), 15, 31);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  scene.add(new THREE.HemisphereLight('#cfe8ff', '#5a4a2a', 0.85));
  const sun = new THREE.DirectionalLight('#fff1d6', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#a8d0ff', 1.0); rim.position.set(6, 5, -8); scene.add(rim);

  const tx = (x: number) => x - (W - 1) / 2, tz = (y: number) => y - (H - 1) / 2;
  const at = (x: number, y: number) => map[Math.max(0, Math.min(H - 1, y))][Math.max(0, Math.min(W - 1, x))];
  const hash = (x: number, y: number) => (((x * 73856093) ^ (y * 19349663)) >>> 0) / 4294967296;

  // ---------- the ground: one smooth sheet, coloured by what each tile is
  const MARGIN = map[0][0] === '~' ? 9 : 13, S = 4;
  const NX = (W + 2 * MARGIN) * S + 1, NZ = (H + 2 * MARGIN) * S + 1;
  const grass = look.grass.map((c) => new THREE.Color(c)), path = new THREE.Color(land === 'isles' ? '#c8b088' : land === 'ironhold' ? '#cfae74' : '#dcc490');
  const sand = new THREE.Color('#e0d0a0'), forest = new THREE.Color(look.leaf[0]).lerp(new THREE.Color(look.grass[1]), 0.5), rockG = new THREE.Color(look.rock).lerp(new THREE.Color(look.grass[0]), 0.35);
  const colorOf = (c: string, x: number, y: number) => c === '=' ? path : c === '~' || c === '#' ? sand : c === 'T' ? forest : c === 'M' ? rockG : grass[Math.floor(hash(x, y) * grass.length)];
  const heightOf = (c: string) => HEIGHT[c] ?? 0;
  const geo = new THREE.PlaneGeometry(W + 2 * MARGIN, H + 2 * MARGIN, NX - 1, NZ - 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3), col = new THREE.Color(), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + (W - 1) / 2, v = pos.getZ(i) + (H - 1) / 2;
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = smooth(Math.min(1, Math.max(0, (u - x0 - 0.15) / 0.7))), fy = smooth(Math.min(1, Math.max(0, (v - y0 - 0.15) / 0.7)));
    let hgt = 0; col.setRGB(0, 0, 0);
    for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]] as const) {
      const c = at(x0 + dx, y0 + dy);
      hgt += heightOf(c) * w;
      tmp.copy(colorOf(c, x0 + dx, y0 + dy)); col.r += tmp.r * w; col.g += tmp.g * w; col.b += tmp.b * w;
    }
    const n = hash(Math.round(u * 7), Math.round(v * 7));
    hgt += (n - 0.5) * 0.03;
    if (hgt < WATER_Y + 0.08 && hgt > WATER_Y - 0.25) col.lerp(sand, 0.6); // beaches
    pos.setY(i, hgt);
    cols[i * 3] = col.r * (0.94 + n * 0.1); cols[i * 3 + 1] = col.g * (0.94 + n * 0.1); cols[i * 3 + 2] = col.b * (0.94 + n * 0.1);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  ground.receiveShadow = true; scene.add(ground);
  // far land under the fog, so the edge of the world never shows. Lands ringed by sea sit in an
  // endless ocean; lands ringed by forest get endless plain around the ground sheet (not over it).
  const sea = at(0, 0) === '~', TW = W + 2 * MARGIN, TH = H + 2 * MARGIN;
  let farGeo: THREE.BufferGeometry;
  if (sea) farGeo = new THREE.PlaneGeometry(200, 200);
  else {
    const sh = new THREE.Shape([new THREE.Vector2(-100, -100), new THREE.Vector2(100, -100), new THREE.Vector2(100, 100), new THREE.Vector2(-100, 100)]);
    sh.holes.push(new THREE.Path([new THREE.Vector2(-TW / 2, -TH / 2), new THREE.Vector2(-TW / 2, TH / 2), new THREE.Vector2(TW / 2, TH / 2), new THREE.Vector2(TW / 2, -TH / 2)]));
    farGeo = new THREE.ShapeGeometry(sh);
  }
  const far = new THREE.Mesh(farGeo, new THREE.MeshStandardMaterial({ color: sea ? '#d8c89a' : look.leaf[0], roughness: 1 }));
  far.rotation.x = -Math.PI / 2; far.position.y = sea ? -0.62 : 0.02; scene.add(far);

  // water: a gently moving sheet over the low ground
  const wgeo = sea ? new THREE.PlaneGeometry(200, 200, 100, 100) : new THREE.PlaneGeometry(TW, TH, TW, TH); wgeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wgeo, new THREE.MeshStandardMaterial({ color: look.water, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.82 }));
  water.position.y = WATER_Y; water.receiveShadow = true; scene.add(water);
  const wpos = wgeo.attributes.position as THREE.BufferAttribute;
  const wbase = Float32Array.from(wpos.array as Float32Array);

  // ---------- scenery, baked
  const batch = new Batch();
  /** Invisible tap targets at bridge-deck height: a tap on the planks picks the bridge, not the river bed under it. */
  const decks: THREE.Mesh[] = [];
  const deckGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const placeAt = (obj: THREE.Object3D, x: number, y: number, dx = 0, dz = 0, lift = 0) => { obj.position.set(tx(x) + dx, heightOf(at(x, y)) + lift + obj.position.y, tz(y) + dz); batch.bake(obj); };
  const poiSet = new Set(def.pois.map((p) => `${p.x},${p.y}`));
  const treeKinds: Look['tree'][] = land === 'ironhold' ? ['pine', 'pine', 'olive'] : land === 'isles' ? ['bamboo', 'pine', 'bamboo'] : land === 'aurelia' ? ['cypress', 'cypress', 'olive'] : ['olive', 'cypress', 'olive'];
  for (let y = -MARGIN + 1; y < H + MARGIN - 1; y++) for (let x = -MARGIN + 1; x < W + MARGIN - 1; x++) {
    const inside = x >= 0 && y >= 0 && x < W && y < H;
    const c = at(x, y), n = hash(x + 100, y + 100);
    const edge = !inside && (Math.min(x, y, W - 1 - x, H - 1 - y) < -5); // only a ring of scenery outside
    if (edge) continue;
    if (c === 'T') {
      const k = inside ? 2 : 1;
      for (let i = 0; i < k; i++) placeAt(tree(treeKinds[Math.floor(hash(x * 3 + i, y) * 3)], look, r, 0.6 + r() * 0.3), x, y, (r() - 0.5) * 0.6, (r() - 0.5) * 0.6);
    } else if (c === 'M') placeAt(peak(land, r), x, y, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, -0.1);
    else if (!inside) continue;
    else if (c === 'h') placeAt(house(land, r), x, y);
    else if (c === 'f') placeAt(land === 'aurelia' ? grapevines(r) : land === 'olympos' ? tree('olive', look, r, 0.9) : cover({ ...look, cover: 'blossom' }, r), x, y);
    else if (c === '#') {
      const g = new THREE.Group();
      const wet = (c2: string) => c2 === '~' || c2 === '#';
      const bridge = new THREE.Group(); if (!wet(at(x - 1, y)) || !wet(at(x + 1, y))) bridge.rotation.y = Math.PI / 2;
      for (let i = 0; i < 5; i++) bridge.add(M(box(0.8, 0.05, 0.18), mat(i % 2 ? '#9a6a3a' : '#8a5a32'), [0, 0, -0.4 + i * 0.2]));
      for (const sx of [-0.38, 0.38]) bridge.add(M(box(0.04, 0.16, 1.02), mat('#6a4426'), [sx, 0.1, 0]));
      g.add(bridge); g.position.y = 0;
      g.position.set(tx(x), WATER_Y + 0.08, tz(y)); batch.bake(g);
      const deck = new THREE.Mesh(deckGeo); deck.position.set(tx(x), WATER_Y + 0.1, tz(y)); deck.userData = { x, y }; deck.updateMatrixWorld();
      decks.push(deck);
    } else if (c === ',' && !poiSet.has(`${x},${y}`)) {
      const g = new THREE.Group();
      for (let i = 0; i < 6; i++) g.add(M(new THREE.IcosahedronGeometry(0.045, 0), mat(look.flowers[Math.floor(r() * look.flowers.length)]), [(r() - 0.5) * 0.7, 0.05, (r() - 0.5) * 0.7]));
      placeAt(g, x, y);
    } else if (c === '.' && !poiSet.has(`${x},${y}`)) {
      if (n < 0.08) placeAt(rock(look, r, 0.6), x, y, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5);
      else if (n < 0.16) placeAt(cover({ ...look, cover: 'bush' }, r), x, y, (r() - 0.5) * 0.4, (r() - 0.5) * 0.4);
      else {
        const g = new THREE.Group();
        for (let i = 0; i < 3; i++) g.add(M(new THREE.ConeGeometry(0.03, 0.12, 4), mat(look.tuft), [(r() - 0.5) * 0.8, 0.05, (r() - 0.5) * 0.8]));
        placeAt(g, x, y);
      }
    }
  }
  const sceneryRoot = new THREE.Group(); scene.add(sceneryRoot); batch.build(sceneryRoot);

  // ---------- places
  const greyCache = new Map<THREE.Material, THREE.Material>();
  interface Mark { g: THREE.Group; p: OwPlace; label: HTMLElement; ring?: THREE.Mesh; lift: number }
  const marks: Mark[] = [];
  for (const p of o.places) {
    const { x, y } = p.poi;
    // which way the nearest water is (docks reach out to it)
    let wd: [number, number] = [0, 1], best = 99;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.hypot(dx, dy);
      if (d && d < best && at(x + dx, y + dy) === '~') { best = d; wd = [dx, dy]; }
    }
    const g = landmark(land, p, look, r, wd);
    g.position.set(tx(x), heightOf(at(x, y)), tz(y));
    compact(g);
    if (p.locked) g.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && !(m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) m.material = greyed(m.material as THREE.MeshStandardMaterial); });
    scene.add(g);
    let ring: THREE.Mesh | undefined;
    if (p.poi.kind === 'battle' && !p.done && !p.locked) {
      ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32), new THREE.MeshBasicMaterial({ color: '#ff4a3a', transparent: true, opacity: 0.8, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(tx(x), heightOf(at(x, y)) + 0.04, tz(y)); scene.add(ring);
    }
    const label = document.createElement('div');
    label.className = 'ow3d-label' + (p.done ? ' done' : '') + (p.locked ? ' locked' : '');
    label.innerHTML = '<span></span>'; label.firstElementChild!.textContent = p.label;
    labelLayer.append(label);
    const bb = new THREE.Box3().setFromObject(g);
    marks.push({ g, p, label, ring, lift: Math.min(2.2, bb.max.y - g.position.y) + 0.15 });
  }
  function greyed(m: THREE.MeshStandardMaterial) {
    let gm = greyCache.get(m);
    if (!gm) { const c = m.clone(); const hsl = { h: 0, s: 0, l: 0 }; c.color.getHSL(hsl); c.color.setHSL(hsl.h, hsl.s * 0.15, hsl.l * 0.8); gm = c; greyCache.set(m, gm); }
    return gm;
  }

  // ---------- the hero and partner
  const mkActor = (id: string | undefined, gear: Gear) => {
    if (!id || !MODELS[id]) return null;
    const rig = MODELS[id](gear);
    const holder = new THREE.Group(); holder.add(rig.root); holder.scale.setScalar(id === 'hero' ? 0.72 : 0.6);
    scene.add(holder);
    return { rig, holder, from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1, dur: 0.15, yaw: 0, yawTo: 0, walkPh: 0 };
  };
  type Actor = NonNullable<ReturnType<typeof mkActor>>;
  const hero = mkActor('hero', o.hero), buddy = mkActor(o.partner, o.partnerGear ?? {});
  if (buddy) buddy.dur = 0.22;
  const standY = (x: number, y: number) => at(x, y) === '#' ? WATER_Y + 0.11 : Math.max(0, heightOf(at(x, y)));
  const ground3 = (p: { x: number; y: number }) => new THREE.Vector3(tx(p.x), standY(p.x, p.y), tz(p.y));
  const moveActor = (a: Actor | null, p: { x: number; y: number }, instant: boolean) => {
    if (!a) return;
    const to = ground3(p);
    if (instant || a.to.distanceToSquared(to) > 9) { a.from.copy(to); a.to.copy(to); a.t = 1; a.holder.position.copy(to); return; }
    if (to.equals(a.to)) return;
    a.from.copy(a.holder.position); a.to.copy(to); a.t = 0;
    const dx = to.x - a.from.x, dz = to.z - a.from.z;
    if (dx || dz) a.yawTo = Math.atan2(dx, dz);
  };

  // ---------- camera: follows the hero from the south, looking down at the land
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  const offset = new THREE.Vector3(0, 8.6, 7.4);
  const look3 = new THREE.Vector3();
  const clampTarget = (v: THREE.Vector3) => {
    const hx = Math.max(0, (W - 1) / 2 - 3.5), hz = Math.max(0, (H - 1) / 2 - 2.5);
    v.x = Math.max(-hx, Math.min(hx, v.x)); v.z = Math.max(-hz, Math.min(hz, v.z)); v.y = 0;
    return v;
  };
  const resize = () => {
    const w = host.clientWidth || 800, h = host.clientHeight || 500;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    offset.set(0, 8.6, 7.4).multiplyScalar(camera.aspect < 1 ? 1.25 : 1);
    camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(host);

  // ---------- taps: find the tile under the finger and click it in the DOM
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  onTap(canvas, (e) => {
    const rc = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let pt: THREE.Vector3 | undefined;
    const deck = ray.intersectObjects(decks, false)[0];
    const hitMark = ray.intersectObjects(marks.map((m) => m.g), true)[0];
    if (hitMark) { let obj: THREE.Object3D | null = hitMark.object; while (obj && !marks.find((m) => m.g === obj)) obj = obj.parent; const mk = marks.find((m) => m.g === obj); if (mk) pt = ground3(mk.p.poi); }
    if (!pt && deck) { const d = deck.object.userData as { x: number; y: number }; o.tile(d.x, d.y)?.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
    if (!pt) pt = ray.intersectObject(ground, false)[0]?.point;
    if (!pt) return;
    const x = Math.round(pt.x + (W - 1) / 2), y = Math.round(pt.z + (H - 1) / 2);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    o.tile(x, y)?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }, 10);

  // ---------- frame loop
  const clock = new THREE.Clock();
  const v = new THREE.Vector3();
  let first = true;
  const frame = () => {
    if (!canvas.isConnected) { dispose(); return; }
    const dt = Math.min(0.05, clock.getDelta()), t = o.reduced ? 0 : clock.elapsedTime;
    for (const a of [hero, buddy]) {
      if (!a) continue;
      let walking = false;
      if (a.t < 1) {
        a.t = o.reduced ? 1 : Math.min(1, a.t + dt / a.dur); walking = !o.reduced;
        a.holder.position.lerpVectors(a.from, a.to, a.t);
        a.holder.position.y += Math.sin(a.t * Math.PI) * 0.06;
        a.walkPh += dt * 4.5;
      }
      let dy = a.yawTo - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); a.yaw += o.reduced ? dy : dy * Math.min(1, dt * 14);
      a.holder.rotation.y = a.yaw;
      animate(a.rig, t, walking ? { walk: a.walkPh } : {});
    }
    // camera glides after the hero
    if (hero) {
      clampTarget(v.copy(hero.holder.position));
      if (first || o.reduced) { look3.copy(v); first = false; } else look3.lerp(v, Math.min(1, dt * 4));
      camera.position.copy(look3).add(offset); camera.lookAt(look3.x, look3.y + 0.2, look3.z - 0.4);
      sun.position.set(look3.x - 6, 12, look3.z + 5); sun.target.position.copy(look3);
    }
    // water and life
    if (!o.reduced) {
      for (let i = 0; i < wpos.count; i++) { const x = wbase[i * 3], z = wbase[i * 3 + 2]; wpos.setY(i, Math.sin(x * 1.3 + t * 1.4) * 0.025 + Math.cos(z * 1.1 + t * 1.1) * 0.025); }
      wpos.needsUpdate = true;
    }
    for (const m of marks) {
      const g = m.g;
      const bob = g.getObjectByName('bob'); if (bob) bob.position.y = 0.33 + Math.sin(t * 2.5) * 0.06;
      const halo = g.getObjectByName('halo') as THREE.Mesh | undefined; if (halo) (halo.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(t * 3) * 0.2;
      const boat = g.getObjectByName('boat'); if (boat) { boat.rotation.z = Math.sin(t * 1.5) * 0.06; boat.position.y = -0.12 + Math.sin(t * 1.2) * 0.02; }
      const bolt = g.getObjectByName('bolt'); if (bolt) bolt.visible = (t * 0.7) % 1 < 0.08;
      g.traverse((c) => { if (c.name === 'cloth') c.rotation.y = Math.sin(t * 4 + g.position.x) * 0.3; });
      if (m.ring) { const k = 1 + ((t * 0.8) % 1) * 0.35; m.ring.scale.set(k, k, 1); (m.ring.material as THREE.MeshBasicMaterial).opacity = 0.9 - ((t * 0.8) % 1) * 0.7; }
    }
    renderer.render(scene, camera);
    // labels follow their places
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const m of marks) {
      v.copy(m.g.position); v.y += m.lift; v.project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      m.label.style.display = vis ? '' : 'none';
      if (vis) m.label.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${Math.max(26, ((1 - v.y) / 2) * h)}px)`;
    }
  };
  renderer.setAnimationLoop(frame);
  let disposed = false;
  canvas.addEventListener('webglcontextlost', () => { if (!disposed) o.lost?.(); });
  function dispose() {
    if (disposed) return; disposed = true;
    renderer.setAnimationLoop(null); ro.disconnect();
    scene.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); });
    pmrem.dispose(); renderer.dispose(); canvas.remove(); labelLayer.remove();
  }
  if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __wa3dow: unknown }).__wa3dow = { scene, camera, renderer, frame };
  return {
    actors(hp, pp, instant = false) { moveActor(hero, hp, instant); moveActor(buddy, pp, instant); },
    dispose,
  };
}
