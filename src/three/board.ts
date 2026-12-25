/**
 * The 3D battlefield: chunky earth blocks with grass caps, raised ground, water, trees, rocks and
 * cover, sitting in a little landscape that matches the land the battle is in.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const STEP = 0.42; // height of one level of raised ground

export interface Look {
  grass: string[]; ground: string; hill: string[]; dirt: [string, string]; tuft: string;
  sky: [string, string, string]; fog: string; water: string; leaf: string[]; rock: string;
  tree: 'pine' | 'bamboo' | 'cypress' | 'olive'; cover: 'bush' | 'blossom' | 'column' | 'olive'; flowers: string[];
}
const LOOKS: Record<string, Look> = {
  ironhold: {
    grass: ['#5ea23a', '#579a35', '#64a93f', '#52942f'], ground: '#6aa244', hill: ['#7a9a4a', '#6f8f44'], dirt: ['#8a5a36', '#6e4628'], tuft: '#4f8f36',
    sky: ['#5aa8e6', '#a8d8f5', '#f6e7c8'], fog: '#cfe3ea', water: '#3f9ad8', leaf: ['#3f8a3a', '#4a9a40'], rock: '#9a968a',
    tree: 'pine', cover: 'bush', flowers: ['#ffd84a', '#ff7aa8', '#ffffff', '#b98cff'],
  },
  isles: {
    grass: ['#6cb04e', '#64a848', '#72b854', '#5ea044'], ground: '#74ad4c', hill: ['#7aa45a', '#6e9850'], dirt: ['#7a5236', '#5e3e28'], tuft: '#4f8f3c',
    sky: ['#6ab0e8', '#c8e4f6', '#ffe6ec'], fog: '#e8e4ee', water: '#2f9ac8', leaf: ['#5aa04a', '#6ab45a'], rock: '#8b8f86',
    tree: 'bamboo', cover: 'blossom', flowers: ['#ffb3d1', '#ff6f91', '#fff1f6', '#ffd84a'],
  },
  aurelia: {
    grass: ['#a2b25e', '#98a856', '#acbc68', '#909f50'], ground: '#a9b866', hill: ['#b4a27a', '#a8966e'], dirt: ['#9a7048', '#7d5a3a'], tuft: '#7f8f3e',
    sky: ['#4f9fe0', '#a8d0f0', '#fbe6c0'], fog: '#efe4cc', water: '#2a8fc8', leaf: ['#5f7f34', '#6f8f3c'], rock: '#b8a88a',
    tree: 'cypress', cover: 'column', flowers: ['#ffcf3a', '#ff8a3a', '#ffffff', '#d94c4c'],
  },
  olympos: {
    grass: ['#94bf62', '#8ab65a', '#9ec86c', '#82ad52'], ground: '#9cc46b', hill: ['#c4bca8', '#b8b09c'], dirt: ['#a08060', '#806448'], tuft: '#6f9a46',
    sky: ['#3f9ee8', '#9fd4f6', '#f6f0dc'], fog: '#e6f0f2', water: '#1f9ad6', leaf: ['#7a9a5a', '#8aaa66'], rock: '#c9c2b2',
    tree: 'olive', cover: 'olive', flowers: ['#ffffff', '#ff8fb5', '#7fb7ff', '#ffd84a'],
  },
};

export const rng = (seed: number) => { let s = seed % 2147483647 || 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const mats = new Map<string, THREE.MeshStandardMaterial>();
export const mat = (c: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
  const k = c + JSON.stringify(extra);
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...extra }); mats.set(k, m); }
  return m;
};
function shadowy<T extends THREE.Object3D>(o: T): T { o.traverse((c) => { c.castShadow = true; c.receiveShadow = true; }); return o; }

export interface BoardBuild {
  group: THREE.Group;
  /** Invisible boxes on each tile, for clicking. */
  pick: THREE.Mesh[];
  topY: (x: number, y: number) => number;
  tx: (x: number) => number;
  tz: (y: number) => number;
  water: THREE.Mesh[];
  tick: (t: number) => void;
  look: Look;
}

export function tree(kind: Look['tree'], look: Look, r: () => number, s = 1): THREE.Group {
  const g = new THREE.Group();
  const leaf = mat(look.leaf[r() > 0.5 ? 1 : 0], { flatShading: true });
  if (kind === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.45, 6), mat('#6b4426')); trunk.position.y = 0.22; g.add(trunk);
    [[0.42, 0.62], [0.34, 0.92], [0.22, 1.16]].forEach(([rr, h]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(rr, 0.5, 7), leaf); c.position.y = h; g.add(c); });
  } else if (kind === 'bamboo') {
    for (let i = 0; i < 5; i++) {
      const h = 1.1 + r() * 0.7, x = (r() - 0.5) * 0.45, z = (r() - 0.5) * 0.45;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, h, 6), mat('#7fae4a')); stem.position.set(x, h / 2, z); stem.rotation.z = (r() - 0.5) * 0.12; g.add(stem);
      for (let k = 1; k < 4; k++) { const n = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 4, 8), mat('#5f8a36')); n.rotation.x = Math.PI / 2; n.position.set(x, (h * k) / 4, z); g.add(n); }
      const tuft = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), leaf); tuft.scale.set(1, 0.5, 1); tuft.position.set(x, h, z); g.add(tuft);
    }
  } else if (kind === 'cypress') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 6), mat('#6b4426')); trunk.position.y = 0.15; g.add(trunk);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat('#3f6a32', { flatShading: true })); c.scale.set(1, 3.4, 1); c.position.y = 0.95; g.add(c);
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.55, 6), mat('#7a6048')); trunk.position.y = 0.27; trunk.rotation.z = 0.15; g.add(trunk);
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24 + r() * 0.08, 1), leaf); b.scale.y = 0.7; b.position.set((r() - 0.5) * 0.4, 0.68 + r() * 0.15, (r() - 0.5) * 0.4); g.add(b); }
  }
  g.scale.setScalar(s); g.rotation.y = r() * 6;
  return shadowy(g);
}
export function rock(look: Look, r: () => number, s = 1): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), mat(look.rock, { flatShading: true }));
  m.scale.set(1.1 * s, 0.75 * s, 0.95 * s); m.position.y = 0.15 * s; m.rotation.y = r() * 6;
  return shadowy(m);
}
export function cover(look: Look, r: () => number): THREE.Group {
  const g = new THREE.Group();
  if (look.cover === 'bush') for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18 + r() * 0.06, 1), mat('#4a8a36', { flatShading: true })); b.position.set((r() - 0.5) * 0.5, 0.15, (r() - 0.5) * 0.5); g.add(b); }
  if (look.cover === 'blossom') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 6), mat('#5a3a2a')); trunk.position.y = 0.25; g.add(trunk);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), mat(i % 2 ? '#ffb3d1' : '#ffc8de', { flatShading: true })); b.position.set((r() - 0.5) * 0.45, 0.6 + r() * 0.15, (r() - 0.5) * 0.45); g.add(b); }
  }
  if (look.cover === 'column') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.4), mat('#e8e0cc')); base.position.y = 0.04; g.add(base);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.55 + r() * 0.3, 12), mat('#efe8d6')); col.position.y = 0.4; col.rotation.z = (r() - 0.5) * 0.1; g.add(col);
    const vine = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 5, 12), mat('#5f8a36')); vine.rotation.x = Math.PI / 2; vine.position.y = 0.3; g.add(vine);
  }
  if (look.cover === 'olive') for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), mat('#8aaa66', { flatShading: true })); b.scale.y = 0.75; b.position.set((r() - 0.5) * 0.45, 0.2 + r() * 0.1, (r() - 0.5) * 0.45); g.add(b); }
  return shadowy(g);
}

export function buildBoard(map: string[], hts: number[][], theme: string | undefined, seed: number): BoardBuild {
  const look = LOOKS[theme ?? 'ironhold'] ?? LOOKS.ironhold;
  const W = map[0].length, H = map.length, r = rng(seed + 11);
  const group = new THREE.Group();
  const tx = (x: number) => x - (W - 1) / 2, tz = (y: number) => y - (H - 1) / 2;
  const isWater = (c: string) => c === '~' || c === ',';
  const topY = (x: number, y: number) => {
    const c = map[y]?.[x] ?? '.';
    return c === '~' ? -0.12 : c === ',' ? 0.04 : 0.3 + (hts[y]?.[x] ?? 0) * STEP;
  };
  const pick: THREE.Mesh[] = [], water: THREE.Mesh[] = [];
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });
  const tuftGeo = new THREE.ConeGeometry(0.035, 0.16, 4);
  const tufts = new THREE.InstancedMesh(tuftGeo, mat(look.tuft), W * H * 9);
  const flowers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshStandardMaterial({ roughness: 0.6 }), W * H * 3);
  let nt = 0, nf = 0; const m4 = new THREE.Matrix4();
  const fcols = look.flowers.map((c) => new THREE.Color(c));

  // land around the board
  const ground = new THREE.Mesh(new THREE.CircleGeometry(48, 64), mat(look.ground));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.35; ground.receiveShadow = true; group.add(ground);
  const R = Math.max(W, H) / 2 + 1.5;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + r() * 0.2, rr = R + 5 + r() * 9;
    const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + r() * 3, 1), mat(i % 3 ? look.hill[0] : look.hill[1], { flatShading: true }));
    hill.scale.y = 0.45 + r() * 0.4; hill.position.set(Math.cos(a) * rr, -0.4, Math.sin(a) * rr); group.add(hill);
  }
  for (let i = 0; i < 9; i++) {
    const a = -2.4 + i * 0.32, rr = 32;
    const m = new THREE.Mesh(new THREE.ConeGeometry(4 + r() * 3, 7 + r() * 4, 6), mat('#8a93a6', { flatShading: true }));
    m.position.set(Math.cos(a) * rr, 2.5, Math.sin(a) * rr); group.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.2, 6), mat('#f4f6fb', { flatShading: true }));
    cap.position.set(m.position.x, m.position.y + 3.4, m.position.z); group.add(cap);
  }
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, rr = R + 1 + r() * 9;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (Math.abs(x) < W / 2 + 1 && Math.abs(z) < H / 2 + 1) continue;
    if (z > H / 2 && x < W / 2) continue; // keep the side the camera looks from open
    const t = tree(look.tree, look, r, 1.3 + r()); t.position.set(x, -0.35, z); group.add(t);
  }

  // tiles
  const dirt = mat(look.dirt[0]), dirtDark = mat(look.dirt[1]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = map[y][x], h = hts[y]?.[x] ?? 0, X = tx(x), Z = tz(y), top = topY(x, y);
    if (isWater(c)) {
      const bedTop = c === ',' ? -0.04 : -0.22;
      const bed = new THREE.Mesh(new RoundedBoxGeometry(0.98, bedTop + 0.35, 0.98, 2, 0.05), dirtDark);
      bed.position.set(X, -0.35 + (bedTop + 0.35) / 2, Z); bed.receiveShadow = true; group.add(bed);
      const wgeo = new THREE.PlaneGeometry(1, 1, 8, 8);
      const w = new THREE.Mesh(wgeo, new THREE.MeshStandardMaterial({ color: c === ',' ? '#5fb4e0' : look.water, roughness: 0.15, metalness: 0.1, transparent: true, opacity: c === ',' ? 0.7 : 0.85 }));
      w.rotation.x = -Math.PI / 2; w.position.set(X, top, Z); w.receiveShadow = true; group.add(w); water.push(w);
      w.userData.base = Float32Array.from((wgeo.attributes.position as THREE.BufferAttribute).array);
      w.userData.phase = x * 0.7 + y * 1.3;
    } else {
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.98, top + 0.35, 0.98, 2, 0.06), (x + y) % 2 ? dirt : dirtDark);
      body.position.set(X, -0.35 + (top + 0.35) / 2, Z); body.castShadow = body.receiveShadow = true; group.add(body);
      const capCol = h >= 2 ? look.hill[(x + y) % 2] : look.grass[(x * 3 + y * 5) % 4];
      const cap = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.14, 1.0, 2, 0.05), mat(capCol));
      cap.position.set(X, top - 0.03, Z); cap.receiveShadow = true; cap.castShadow = true; group.add(cap);
      for (let i = 0; i < 9; i++) { m4.makeTranslation(X + (r() - 0.5) * 0.85, top + 0.1, Z + (r() - 0.5) * 0.85); tufts.setMatrixAt(nt++, m4); }
      if (r() > 0.6 && c === '.') for (let i = 0; i < 3; i++) {
        m4.makeTranslation(X + (r() - 0.5) * 0.8, top + 0.07, Z + (r() - 0.5) * 0.8); flowers.setColorAt(nf, fcols[nf % fcols.length]); flowers.setMatrixAt(nf++, m4);
      }
      if (c === 'T') { const a = tree(look.tree, look, r, 1); a.position.set(X - 0.15, top, Z - 0.1); group.add(a); const b2 = tree(look.tree, look, r, 0.75); b2.position.set(X + 0.22, top, Z + 0.2); group.add(b2); }
      if (c === 'R') { const a = rock(look, r, 1.2); a.position.x = X; a.position.z = Z; a.position.y += top; group.add(a); const b2 = rock(look, r, 0.6); b2.position.set(X + 0.28, b2.position.y + top, Z + 0.22); group.add(b2); }
      if (c === 'f') { const cv = cover(look, r); cv.position.set(X, top, Z); group.add(cv); }
    }
    const p = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 1), pickMat);
    p.position.set(X, top - 0.05, Z); p.userData = { x, y }; group.add(p); pick.push(p);
  }
  tufts.count = nt; flowers.count = nf; tufts.receiveShadow = true; group.add(tufts, flowers);

  const tick = (t: number) => {
    for (const w of water) {
      const pos = (w.geometry as THREE.PlaneGeometry).attributes.position as THREE.BufferAttribute, base = w.userData.base as Float32Array;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        pos.setZ(i, Math.sin(x * 5 + t * 2 + w.userData.phase) * 0.02 + Math.cos(y * 6 + t * 1.6) * 0.02);
      }
      pos.needsUpdate = true;
    }
  };
  return { group, pick, topY, tx, tz, water, tick, look };
}

export function skyTexture(theme: string | undefined): THREE.Texture {
  const look = LOOKS[theme ?? 'ironhold'] ?? LOOKS.ironhold;
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, look.sky[0]); gr.addColorStop(0.55, look.sky[1]); gr.addColorStop(1, look.sky[2]);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export const fogColor = (theme: string | undefined) => (LOOKS[theme ?? 'ironhold'] ?? LOOKS.ironhold).fog;
export const lookOf = (theme: string | undefined): Look => LOOKS[theme ?? 'ironhold'] ?? LOOKS.ironhold;
