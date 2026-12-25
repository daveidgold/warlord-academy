/**
 * The rest of the cast as 3D characters, built on the same rig and parts as chars.ts.
 * Friends show what they are good at; enemies stand up like people and look the part of a soldier,
 * each dressed for their land: Ironhold (castle raiders), the Isles (samurai), Aurelia (legion),
 * Olympos (hoplites), and the warlord himself.
 */
import * as THREE from 'three';
import { add, ball, bow, Build, built, claws, cone, eye, brow, Gear, gearUp, glow, group, limbDown, mat, Mood, rig, Rig, staff, tailBushy, tube, V3 } from './chars';

// ------------------------------------------------------------------ helpers
/** A tube that thins from r0 to r1 along its length (tails, horns, snake bodies). */
function taper(parent: THREE.Object3D, pts: V3[], r0: number, r1: number, m: THREE.Material, seg = 40, rad = 12) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(c, seg, 1, rad, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3(), ctr = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    c.getPointAt(i / seg, ctr);
    const r = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= rad; j++) {
      const k = i * (rad + 1) + j;
      v.fromBufferAttribute(pos, k).sub(ctr).multiplyScalar(r).add(ctr);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return add(parent, geo, m);
}
/** Put a part on the surface of an ellipsoid (centre c, half sizes s), pointing outward along dir. */
function onSurface(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, c: V3, s: V3, dir: V3, out = 0, tilt = 0) {
  const d = new THREE.Vector3(...dir).normalize();
  const n = new THREE.Vector3(d.x / s[0], d.y / s[1], d.z / s[2]).normalize();
  const o = add(parent, geo, m);
  o.position.set(c[0] + d.x * s[0] + n.x * out, c[1] + d.y * s[1] + n.y * out, c[2] + d.z * s[2] + n.z * out);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  if (tilt) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), tilt));
  o.quaternion.copy(q);
  return o;
}
const eyeZ = (R: number, x: number, y: number) => Math.sqrt(Math.max(0, R * R - x * x - y * y)) * 0.97;
function eyes(H: THREE.Object3D, R: number, x: number, y: number, o: { r: number; iris: string; mood: Mood; lid: string; glow?: boolean }, browC?: string, browA = 0.3, browLen?: number) {
  const z = eyeZ(R, x, y);
  eye(H, [-x, y, z], { ...o, side: -1 }); eye(H, [x, y, z], { ...o, side: 1 });
  if (browC) {
    const by = y + o.r * 1.35, bz = eyeZ(R, x, by) + 0.012, m = mat(browC);
    brow(H, [-x, by, bz], browLen ?? o.r * 1.5, -browA, m, o.r * 0.42); brow(H, [x, by, bz], browLen ?? o.r * 1.5, browA, m, o.r * 0.42);
  }
}
const BOSS = (r: Rig, s: number) => { r.root.scale.setScalar(s); return r; };
function cape(parent: THREE.Object3D, w: number, h: number, color: string, p: V3, tilt = 0.2, ragged = false) {
  const g = new THREE.PlaneGeometry(w, h, 6, 8);
  const cp = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i);
    cp.setZ(i, -0.9 * x * x - (h / 2 - y) * 0.2); cp.setX(i, x * (1 + (h / 2 - y) * 0.7));
    if (ragged && y < -h * 0.35) cp.setY(i, y + Math.sin(x * 47) * 0.035);
  }
  g.computeVertexNormals();
  return add(parent, g, new THREE.MeshStandardMaterial({ color, roughness: 0.88, side: THREE.DoubleSide }), p, [1, 1, 1], [tilt, 0, 0]);
}

/** A furry head with a snout: dogs, foxes, rats, badgers, lions, bulls. */
interface Snout {
  R: number; fur: string; light: string; L: number; w: number; nose?: string;
  ear: 'tall' | 'round' | 'side' | 'leaf' | 'none'; earIn?: string; earTip?: string; earK?: number; earBack?: number;
  iris: string; mood: Mood; glow?: boolean; eyeR?: number; eyeX?: number; eyeY?: number; browC?: string; browA?: number;
  fangs?: boolean; buck?: boolean; whiskers?: boolean; snarl?: boolean; smile?: boolean;
}
function snoutHead(H: THREE.Group, o: Snout) {
  const R = o.R, fur = mat(o.fur), light = mat(o.light);
  ball(H, R, fur, [0, 0, 0], [1, 0.95, 1.02]);
  const z0 = R * 0.3, z1 = o.L, zc = (z0 + z1) / 2, hl = (z1 - z0) / 2 + o.w * 0.3, sy = -R * 0.25;
  ball(H, 1, fur, [0, sy, zc], [o.w, o.w * 0.8, hl]);
  ball(H, 1, light, [0, sy - o.w * 0.32, zc - 0.004], [o.w * 0.94, o.w * 0.56, hl * 0.97]);
  ball(H, o.w * 0.34, mat(o.nose ?? '#141014', 0.3), [0, sy + o.w * 0.42, zc + hl * 0.9], [1.3, 0.85, 0.9]);
  const mz = zc + hl * 0.62, my = sy - o.w * 0.52;
  if (o.snarl) add(H, new THREE.TorusGeometry(o.w * 0.6, o.w * 0.08, 6, 16, Math.PI * 0.8), mat('#1a0808'), [0, my + o.w * 0.1, mz], [1, 0.5, 1], [0.2, 0, Math.PI * 0.1 + Math.PI]);
  else if (o.smile) add(H, new THREE.TorusGeometry(o.w * 0.45, o.w * 0.07, 6, 16, Math.PI * 0.7), mat('#2a1010'), [o.w * 0.08, my + o.w * 0.12, mz], [1, 0.7, 1], [0.2, 0, Math.PI + 0.55]);
  if (o.fangs) for (const s of [-1, 1]) cone(H, o.w * 0.12, o.w * 0.45, mat('#fff8e6', 0.35), [s * o.w * 0.42, my - o.w * 0.12, mz + o.w * 0.15], [Math.PI, 0, 0], 6);
  if (o.buck) add(H, new THREE.BoxGeometry(o.w * 0.4, o.w * 0.4, o.w * 0.1), mat('#f6e7b0', 0.4), [0, my - o.w * 0.12, zc + hl * 0.78], [1, 1, 1], [0.25, 0, 0]);
  if (o.whiskers) for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
    add(H, new THREE.CylinderGeometry(0.0025, 0.0025, R * 0.9, 4), mat('#f0f0f0'), [s * (o.w * 0.95 + R * 0.4), sy + o.w * 0.1 - i * 0.012, zc + hl * 0.45], [1, 1, 1], [0, 0, s * (Math.PI / 2 + (i - 1) * 0.18)]);
  const ex = o.eyeX ?? R * 0.42, ey = o.eyeY ?? R * 0.16;
  eyes(H, R, ex, ey, { r: o.eyeR ?? R * 0.23, iris: o.iris, mood: o.mood, lid: o.fur, glow: o.glow }, o.browC, o.browA ?? 0.3);
  const k = o.earK ?? 1;
  for (const s of [-1, 1]) {
    if (o.ear === 'tall') {
      const e = group(H, 'ear', [s * R * 0.52, R * 0.7, -R * 0.12]); e.rotation.set(-0.15 - (o.earBack ?? 0), 0, -s * 0.3);
      cone(e, R * 0.32 * k, R * 1.0 * k, fur, [0, R * 0.5 * k, 0], [0, 0, 0], 10);
      cone(e, R * 0.22 * k, R * 0.72 * k, mat(o.earIn ?? o.light), [0, R * 0.42 * k, R * 0.1 * k], [0, 0, 0], 10).scale.z = 0.45;
      if (o.earTip) cone(e, R * 0.13 * k, R * 0.38 * k, mat(o.earTip), [0, R * 0.82 * k, 0], [0, 0, 0], 10);
    } else if (o.ear === 'round') {
      ball(H, R * 0.3 * k, fur, [s * R * 0.66, R * 0.68, -R * 0.08], [1, 1, 0.5]);
      ball(H, R * 0.19 * k, mat(o.earIn ?? o.light), [s * R * 0.66, R * 0.67, -R * 0.03], [1, 1, 0.4]);
    } else if (o.ear === 'leaf') {
      const e = group(H, 'ear', [s * R * 0.72, R * 0.42, -R * 0.12]); e.rotation.set(-0.2, 0, -s * 1.0);
      ball(e, 1, fur, [0, R * 0.38 * k, 0], [R * 0.22 * k, R * 0.45 * k, R * 0.09 * k]);
      ball(e, 1, mat(o.earIn ?? o.light), [0, R * 0.38 * k, R * 0.04 * k], [R * 0.15 * k, R * 0.35 * k, R * 0.06 * k]);
    } else if (o.ear === 'side') {
      const e = group(H, 'ear', [s * R * 0.85, R * 0.25, -R * 0.1]); e.rotation.set(0, 0, -s * 1.35);
      cone(e, R * 0.22 * k, R * 0.7 * k, fur, [0, R * 0.35 * k, 0], [0, 0, 0], 8).scale.z = 0.55;
    }
  }
}

/** A feathered head with a beak. */
interface Beak { R: number; feather: string; beak: string; L: number; bw?: number; hook?: boolean; hookC?: string; ridge?: boolean; cere?: string; iris: string; mood: Mood; glow?: boolean; eyeR?: number; browC?: string; browA?: number }
function birdHead(H: THREE.Group, o: Beak) {
  const R = o.R, bm = mat(o.beak, 0.35), k = o.bw ?? 1;
  ball(H, R, mat(o.feather), [0, 0, 0], [1, 1, 1.04]);
  const z0 = R * 0.62, hl = (o.L - z0) / 2 + R * 0.08, zc = z0 + (o.L - z0) / 2;
  ball(H, 1, bm, [0, -R * 0.1, zc], [R * 0.24 * k, R * 0.2 * k, hl]);
  ball(H, 1, mat(o.beak, 0.5), [0, -R * 0.1 - R * 0.17 * k, zc - hl * 0.15], [R * 0.19 * k, R * 0.11 * k, hl * 0.78]);
  if (o.hook) cone(H, R * 0.09 * k, R * 0.28 * k, o.hookC ? mat(o.hookC, 0.35) : bm, [0, -R * 0.1 - R * 0.12 * k, zc + hl * 0.9], [Math.PI + 0.35, 0, 0], 8);
  if (o.ridge) ball(H, 1, mat(o.feather), [0, R * 0.34, R * 0.6], [R * 0.78, R * 0.2, R * 0.38], [-0.2, 0, 0]); // a stern brow shelf
  if (o.cere) ball(H, 1, mat(o.cere, 0.5), [0, -R * 0.05, z0 + R * 0.04], [R * 0.26, R * 0.22, R * 0.14]);
  eyes(H, R, R * 0.45, R * 0.14, { r: o.eyeR ?? R * 0.22, iris: o.iris, mood: o.mood, lid: o.feather, glow: o.glow }, o.browC, o.browA ?? 0.35);
}

// weapons and armor for the lands
function spear(hand: THREE.Group, len = 1.15, tip = '#c9d2dc', shaft = '#7a5230') {
  const g = group(hand, 'weapon', [0, 0, 0.02]);
  add(g, new THREE.CylinderGeometry(0.016, 0.018, len, 8), mat(shaft), [0, len * 0.25, 0]);
  cone(g, 0.04, 0.16, mat(tip, 0.25, 0.85), [0, len * 0.75 + 0.08, 0], [0, 0, 0], 4).scale.z = 0.35;
  return g;
}
function shortSword(hand: THREE.Group, len = 0.34, blade = '#d6dee8', hilt = '#c9a040') {
  const g = group(hand, 'weapon', [0, -0.02, 0.04]);
  g.rotation.x = Math.PI / 2 - 0.5;
  add(g, new THREE.BoxGeometry(0.055, len, 0.014), mat(blade, 0.2, 0.9), [0, len / 2 + 0.05, 0]);
  cone(g, 0.039, 0.07, mat(blade, 0.2, 0.9), [0, len + 0.085, 0], [0, Math.PI / 4, 0], 4).scale.set(1, 1, 0.26);
  add(g, new THREE.BoxGeometry(0.12, 0.03, 0.045), mat(hilt, 0.3, 0.8), [0, 0.05, 0]);
  add(g, new THREE.CylinderGeometry(0.02, 0.02, 0.09, 8), mat('#4a2c18'), [0, 0, 0]);
  ball(g, 0.03, mat(hilt, 0.3, 0.8), [0, -0.055, 0]);
  return g;
}
function katana(hand: THREE.Group) {
  const g = group(hand, 'weapon', [0, -0.02, 0.04]);
  g.rotation.x = Math.PI / 2 - 0.45;
  const steel = mat('#e6eef6', 0.15, 0.95);
  add(g, new THREE.BoxGeometry(0.04, 0.66, 0.012), steel, [0, 0.4, -0.015], [1, 1, 1], [-0.05, 0, 0]);
  add(g, new THREE.BoxGeometry(0.008, 0.62, 0.016), glow('#dff4ff'), [0, 0.4, -0.004], [1, 1, 1], [-0.05, 0, 0]);
  cone(g, 0.028, 0.06, steel, [0, 0.75, -0.035], [-0.05, 0, 0], 4).scale.set(1, 1, 0.3);
  add(g, new THREE.CylinderGeometry(0.055, 0.055, 0.015, 16), mat('#2a2a2a', 0.4, 0.6), [0, 0.06, 0]);
  add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8), mat('#5a1414'), [0, -0.04, 0]);
  return g;
}
function roundShield(hand: THREE.Group, r: number, face: string, rim = '#c9a040', emblem?: string) {
  const sh = group(hand, 'shield', [-0.02, 0.02, 0.07]);
  add(sh, new THREE.CylinderGeometry(r, r * 0.92, 0.05, 28), mat(face, 0.45, face.startsWith('#c') || face.startsWith('#b') ? 0.7 : 0.1), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, Math.PI / 2]);
  add(sh, new THREE.TorusGeometry(r, r * 0.08, 8, 28), mat(rim, 0.3, 0.85), [0, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
  if (emblem) ball(sh, r * 0.3, mat(emblem, 0.4, 0.6), [-0.035, 0, 0], [0.3, 1, 1]);
  sh.rotation.y = -0.6;
  return sh;
}
function scutum(hand: THREE.Group, h = 0.5, w = 0.3, face = '#b02a24') {
  const sh = group(hand, 'shield', [-0.04, 0.05, 0.06]);
  const geo = new THREE.CylinderGeometry(w * 0.9, w * 0.9, h, 16, 1, true, -0.6, 1.2);
  add(sh, geo, new THREE.MeshStandardMaterial({ color: face, roughness: 0.6, side: THREE.DoubleSide }), [w * 0.9 - 0.02, 0, 0], [1, 1, 1], [0, -Math.PI / 2, 0]);
  const gold = mat('#e2b33a', 0.3, 0.85);
  ball(sh, 0.05, gold, [-0.03, 0, 0], [0.6, 1, 1]);
  for (const y of [-h * 0.46, h * 0.46]) add(sh, new THREE.BoxGeometry(0.02, 0.02, w * 1.0), gold, [-0.01, y, 0]);
  for (const s of [-1, 1]) add(sh, new THREE.BoxGeometry(0.012, h * 0.3, 0.012), gold, [-0.02, s * h * 0.22, 0], [1, 1, 1], [s * 0.6, 0, 0]);
  sh.rotation.y = -0.35;
  return sh;
}
/** Legion helmet: rounded cap, cheek guards, neck guard and a tall red crest. */
function galea(H: THREE.Group, R: number, metal = '#b8c0c8', crest = '#c0262a', sideways = false) {
  const m = mat(metal, 0.3, 0.85);
  add(H, new THREE.SphereGeometry(R * 1.06, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), m, [0, R * 0.08, -R * 0.04], [1, 1, 1], [-0.12, 0, 0]);
  add(H, new THREE.TorusGeometry(R * 1.03, R * 0.06, 6, 28), mat('#e2b33a', 0.3, 0.85), [0, R * 0.12, -R * 0.02], [1, 1, 1], [Math.PI / 2 - 0.12, 0, 0]);
  for (const s of [-1, 1]) add(H, new THREE.BoxGeometry(R * 0.08, R * 0.6, R * 0.45), m, [s * R * 0.92, -R * 0.2, R * 0.2], [1, 1, 1], [0.1, 0, s * 0.12]);
  add(H, new THREE.CylinderGeometry(R * 0.9, R * 1.1, R * 0.15, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: metal, roughness: 0.3, metalness: 0.85, side: THREE.DoubleSide }), [0, -R * 0.05, -R * 0.12], [1, 1, 1], [0.3, 0, 0]);
  const c = group(H, 'crest', [0, R * 1.05, -R * 0.05]);
  if (sideways) c.rotation.y = Math.PI / 2;
  c.scale.set(0.35, 1, 1);
  tube(c, [[0, -R * 0.05, R * 0.75], [0, R * 0.3, R * 0.45], [0, R * 0.42, 0], [0, R * 0.32, -R * 0.5], [0, -R * 0.05, -R * 0.85]], R * 0.16, mat(crest, 0.95));
  return c;
}
/** Greek bronze helmet with a nose guard and a crest running front to back. */
function corinthian(H: THREE.Group, R: number, crest = '#2a3a8a', bronze = '#c08a3a') {
  const m = mat(bronze, 0.3, 0.8);
  add(H, new THREE.SphereGeometry(R * 1.07, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), m, [0, R * 0.05, -R * 0.06], [1, 1, 1], [-0.25, 0, 0]);
  add(H, new THREE.BoxGeometry(R * 0.12, R * 0.5, R * 0.1), m, [0, R * 0.05, R * 1.0], [1, 1, 1], [0.15, 0, 0]);
  for (const s of [-1, 1]) add(H, new THREE.SphereGeometry(R * 0.5, 12, 8, 0, Math.PI, 0, Math.PI), m, [s * R * 0.78, -R * 0.25, R * 0.4], [0.35, 1.1, 1], [0, s * Math.PI / 2, 0]);
  const c = group(H, 'crest', [0, R * 1.08, -R * 0.1]); c.scale.set(0.3, 1, 1);
  tube(c, [[0, 0, R * 0.65], [0, R * 0.45, R * 0.3], [0, R * 0.5, -R * 0.2], [0, R * 0.2, -R * 0.8], [0, -R * 0.35, -R * 1.15]], R * 0.17, mat(crest, 0.95));
  add(c, new THREE.BoxGeometry(R * 0.2, R * 0.12, R * 0.5), m, [0, R * 0.02, 0]);
}
/** Samurai helmet: dark bowl, flared neck guard, side wings and a gold crest. */
function kabuto(H: THREE.Group, R: number, crest: 'moon' | 'horns' = 'moon', lacquer = '#2a1a1a') {
  const m = mat(lacquer, 0.35, 0.3), gold = mat('#e2b33a', 0.25, 0.9);
  add(H, new THREE.SphereGeometry(R * 1.08, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), m, [0, R * 0.1, -R * 0.04], [1, 0.92, 1], [-0.1, 0, 0]);
  ball(H, R * 0.1, gold, [0, R * 1.08, 0], [1, 0.5, 1]);
  for (let i = 0; i < 3; i++) add(H, new THREE.CylinderGeometry(R * (1.12 + i * 0.12), R * (1.2 + i * 0.12), R * 0.12, 24, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: i === 1 ? '#8a1e1e' : lacquer, roughness: 0.4, metalness: 0.3, side: THREE.DoubleSide }), [0, R * (0.05 - i * 0.12), -R * 0.05]);
  for (const s of [-1, 1]) add(H, new THREE.BoxGeometry(R * 0.06, R * 0.32, R * 0.3), m, [s * R * 1.05, R * 0.15, R * 0.35], [1, 1, 1], [0, s * 0.5, s * 0.35]);
  if (crest === 'moon') add(H, new THREE.TorusGeometry(R * 0.42, R * 0.07, 8, 24, Math.PI), gold, [0, R * 1.12, R * 0.82], [1.35, 1, 0.5], [0.25, 0, Math.PI]);
  else for (const s of [-1, 1]) taper(H, [[s * R * 0.15, R * 0.7, R * 0.85], [s * R * 0.4, R * 1.1, R * 0.9], [s * R * 0.55, R * 1.6, R * 0.75]], R * 0.06, R * 0.015, gold, 12, 6);
}
function plates(parent: THREE.Object3D, cy: number, rx: number, rz: number, h: number, color: string, n = 8, from = 0, to = Math.PI * 2) {
  const m = mat(color, 0.45, 0.4);
  for (let i = 0; i < n; i++) {
    const a = from + ((i + 0.5) / n) * (to - from);
    add(parent, new THREE.BoxGeometry(rx * 0.75, h, 0.02), m, [Math.sin(a) * rx, cy, Math.cos(a) * rz], [1, 1, 1], [0.12, a, 0]);
  }
}
function quiver(parent: THREE.Object3D, p: V3, color = '#6a4a2a', feather = '#f2f2f2') {
  const q = group(parent, 'quiver', p); q.rotation.set(0.15, 0, 0.5);
  add(q, new THREE.CylinderGeometry(0.045, 0.04, 0.3, 10), mat(color), [0, 0, 0]);
  for (let i = 0; i < 4; i++) { add(q, new THREE.CylinderGeometry(0.005, 0.005, 0.12, 4), mat('#d8c8a0'), [(i - 1.5) * 0.018, 0.2, 0]); cone(q, 0.018, 0.05, mat(feather), [(i - 1.5) * 0.018, 0.24, 0], [0, 0, 0], 4); }
}
function horns(H: THREE.Object3D, pts: V3[], r0: number, color = '#e9dcc0', tip?: string) {
  for (const s of [-1, 1]) {
    const p = pts.map(([x, y, z]) => [s * x, y, z] as V3);
    taper(H, p, r0, r0 * 0.18, mat(color, 0.55), 30, 10);
    if (tip) taper(H, p.slice(-2), r0 * 0.35, r0 * 0.1, mat(tip, 0.5), 8, 8);
  }
}
function hooves(r: Rig, b: Build, color = '#2a1e16') {
  for (const L of [r.legL, r.legR]) add(L, new THREE.CylinderGeometry(b.legR * 1.1, b.legR * 1.3, b.legR * 1.4, 10), mat(color, 0.5), [0, -b.legLen + b.legR * 0.7, b.legR * 0.2]);
}
function belt(r: Rig, b: Build, color = '#5a3a22', buckle = '#e2b33a') {
  add(r.torso, new THREE.TorusGeometry(1, 0.022, 6, 24), mat(color), [0, b.torso[1] * 0.22, 0], [b.torso[0] * 0.95, b.torso[2] * 0.98, 1], [Math.PI / 2, 0, 0]);
  ball(r.torso, 0.03, mat(buckle, 0.3, 0.85), [0, b.torso[1] * 0.22, b.torso[2] * 0.97], [1, 1, 0.5]);
}
function tunicSkirt(r: Rig, b: Build, color: string, trim?: string, len = 0.55) {
  const [tx, , tz] = b.torso;
  add(r.hips, new THREE.CylinderGeometry(tx * 0.92, tx * 1.15, b.legLen * len, 18, 1, true), new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide }), [0, -b.legLen * len * 0.42, 0], [1, 1, tz / tx]);
  if (trim) add(r.hips, new THREE.TorusGeometry(tx * 1.14, 0.012, 6, 24), mat(trim), [0, -b.legLen * len * 0.92, 0], [1, tz / tx, 1], [Math.PI / 2, 0, 0]);
}
function cuirass(r: Rig, b: Build, color = '#d4a24a', metal = 0.85) {
  const [tx, ty, tz] = b.torso, m = mat(color, 0.28, metal);
  ball(r.chest, 1, m, [0, -0.01, tz * 0.04], [tx * 1.08, ty * 0.66, tz * 1.06]);
  for (const s of [-1, 1]) ball(r.chest, 1, m, [s * tx * 0.42, ty * 0.06, tz * 0.7], [tx * 0.46, ty * 0.3, tz * 0.42]);
  ball(r.torso, 1, m, [0, ty * 0.45, 0], [tx * 0.97, ty * 0.52, tz * 1.0]);
}
function pteruges(r: Rig, b: Build, color = '#c0262a') {
  const [tx, , tz] = b.torso, m = mat(color, 0.9);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    add(r.hips, new THREE.BoxGeometry(tx * 0.42, b.legLen * 0.42, 0.015), m, [Math.sin(a) * tx * 0.98, -b.legLen * 0.18, Math.cos(a) * tz * 0.98], [1, 1, 1], [0.1, a, 0]);
  }
}
function pauldron(parent: THREE.Object3D, p: V3, r: number, color: string, spikes = 0, spikeC = '#c9ced6') {
  ball(parent, 1, mat(color, 0.35, 0.75), p, [r, r * 0.72, r * 1.08]);
  for (let i = 0; i < spikes; i++) cone(parent, r * 0.22, r * 0.9, mat(spikeC, 0.3, 0.8), [p[0] + Math.sign(p[0]) * r * 0.3, p[1] + r * 0.55, p[2] + (i - (spikes - 1) / 2) * r * 0.55], [0, 0, -Math.sign(p[0]) * 0.45], 6);
}

// ------------------------------------------------------------------ friends
function fox(gear: Gear): Rig {
  const b: Build = { legLen: 0.36, legR: 0.042, stance: 0.08, torso: [0.13, 0.22, 0.1], armLen: 0.32, armR: 0.034, shoulder: 0, headR: 0.15, neck: 0.03, hunch: 0.12,
    fur: '#e0702a', furDark: '#2a1a14', belly2: '#fff4e6', skin: '#2a1a14', footColor: '#2a1a14' };
  const r = rig('fox', b, undefined, mat('#2a1a14'));
  ball(r.chest, 1, mat('#fff4e6'), [0, 0.0, b.torso[2] * 0.5], [b.torso[0] * 0.7, b.torso[1] * 0.5, b.torso[2] * 0.6]);
  snoutHead(r.head, { R: 0.15, fur: b.fur, light: '#fff4e6', L: 0.29, w: 0.07, ear: 'tall', earK: 1.3, earIn: '#fff4e6', earTip: '#2a1a14', iris: '#5ac85a', mood: 'hero', browC: '#a04a1a', browA: 0.18, smile: true });
  for (const s of [-1, 1]) ball(r.head, 0.07, mat('#fff4e6'), [s * 0.09, -0.06, 0.07], [1, 0.8, 0.9]); // white cheeks
  // scout gear: a green hooded cape pushed back, pouch belt, and light on the toes
  cape(r.chest, 0.3, 0.36, '#3f7a3a', [0, -0.06, -0.11], 0.2);
  add(r.chest, new THREE.TorusGeometry(0.1, 0.035, 8, 20), mat('#3f7a3a', 0.9), [0, 0.13, -0.02], [1, 1, 1], [Math.PI / 2 + 0.3, 0, 0]);
  ball(r.chest, 0.08, mat('#3f7a3a', 0.9), [0, 0.12, -0.12], [1.1, 0.8, 0.8]); // hood
  belt(r, b, '#6a4a2a');
  for (const s of [-1, 1]) add(r.torso, new THREE.BoxGeometry(0.05, 0.05, 0.03), mat('#8a5a32'), [s * 0.09, 0.03, 0.08], [1, 1, 1], [0, s * 0.4, 0]);
  tailBushy(r, b, b.fur, '#fff4e6', 0.6);
  r.tail!.scale.setScalar(1.15); r.tail!.rotation.x = -0.45;
  r.legL.rotation.x = 0.25; r.legR.rotation.x = -0.3;
  r.armR.rotation.set(-0.4, 0, 0.2); r.armL.rotation.set(0.25, 0, -0.25);
  gearUp(r, b, gear, 'animal');
  return r;
}

function eagle(gear: Gear): Rig {
  const b: Build = { legLen: 0.3, legR: 0.04, stance: 0.08, torso: [0.15, 0.26, 0.13], armLen: 0.4, armR: 0.05, shoulder: 0, headR: 0.14, neck: 0.03, hunch: 0.08,
    fur: '#6a4424', furDark: '#3a2414', belly2: '#8a5a30', footColor: '#f2c230', wing: '#5a3a1e' };
  const r = rig('eagle', b, undefined, mat('#e8d8b8'));
  ball(r.chest, 1, mat('#7a5028'), [0, 0.03, b.torso[2] * 0.3], [b.torso[0] * 0.95, b.torso[1] * 0.58, b.torso[2] * 0.85]); // puffed chest
  for (let i = 0; i < 6; i++) cone(r.chest, 0.04, 0.09, mat('#7a5028'), [(i % 3 - 1) * 0.07, -0.05 - Math.floor(i / 3) * 0.07, b.torso[2] * 0.95], [Math.PI + 0.4, 0, 0], 5);
  birdHead(r.head, { R: 0.15, feather: '#5a3a1e', beak: '#f2c230', L: 0.31, bw: 1.45, hook: true, hookC: '#4a4a50', ridge: true, cere: '#f2d24a', iris: '#e0a020', mood: 'fierce', browC: '#2a1a0e', browA: 0.45 });
  ball(r.head, 0.152, mat('#d09a30'), [0, 0.035, -0.035], [1.0, 0.92, 0.95]); // golden crown
  for (let i = 0; i < 5; i++) cone(r.head, 0.04, 0.14, mat(i % 2 ? '#d09a30' : '#b8822a'), [(i - 2) * 0.045, 0.02, -0.13], [-2.0, 0, (i - 2) * 0.22], 5); // golden nape feathers
  add(r.chest, new THREE.TorusGeometry(0.1, 0.035, 8, 20), mat('#4a6a2a', 0.9), [0, b.torso[1] * 0.55, 0.0], [1, 1, 1], [Math.PI / 2 + 0.2, 0, 0]); // ranger's cowl
  quiver(r.chest, [0.06, 0.02, -0.14], '#4a6a2a');
  add(r.armL, new THREE.CylinderGeometry(0.055, 0.05, 0.1, 10), mat('#6a4a2a'), [0, -0.3, 0]);
  tube(r.chest, [[-0.14, 0.15, 0.08], [0, 0.0, 0.14], [0.14, -0.15, 0.08]], 0.014, mat('#4a2c18'));
  const tail = group(r.hips, 'tail', [0, 0.05, -0.1]);
  for (let i = 0; i < 5; i++) add(tail, new THREE.BoxGeometry(0.05, 0.015, 0.22), mat(i % 2 ? '#3a2414' : '#5a3a1e'), [(i - 2) * 0.035, -0.04, -0.1], [1, 1, 1], [0.4, (i - 2) * 0.15, 0]);
  r.tail = tail;
  r.fly = true;
  gearUp(r, b, gear, 'animal');
  return r;
}

function badger(gear: Gear): Rig {
  const b: Build = { legLen: 0.26, legR: 0.07, stance: 0.12, torso: [0.24, 0.25, 0.19], armLen: 0.32, armR: 0.06, shoulder: 0, headR: 0.15, neck: -0.02, hunch: 0.2, muscle: true,
    fur: '#86868e', furDark: '#1e1e22', belly2: '#96969e', skin: '#1e1e22', footColor: '#1e1e22' };
  const r = rig('badger', b, undefined, mat('#1e1e22'));
  for (const A of [r.armL, r.armR]) add(A, new THREE.CylinderGeometry(0.075, 0.07, 0.18, 12), mat('#1e1e22'), [0, -0.24, 0]);
  snoutHead(r.head, { R: 0.15, fur: '#f2f2f2', light: '#f2f2f2', L: 0.27, w: 0.075, ear: 'round', earK: 0.7, earIn: '#1e1e22', iris: '#2a1a10', mood: 'fierce', browC: '#1e1e22', browA: 0.35, smile: true });
  for (const s of [-1, 1]) { // the black stripes over the eyes
    const st = group(r.head, 'stripe', [s * 0.065, 0.02, 0]);
    taper(st, [[0, 0.13, -0.05], [0, 0.1, 0.07], [0, 0.03, 0.14], [s * 0.005, -0.04, 0.22]], 0.035, 0.022, mat('#1e1e22'), 16, 8);
  }
  // miner's cap with a lamp, and big digging claws
  const cap = mat('#c8902a', 0.6);
  add(r.head, new THREE.SphereGeometry(0.16, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), cap, [0, 0.03, -0.02], [1, 1, 1], [-0.2, 0, 0]);
  add(r.head, new THREE.CylinderGeometry(0.035, 0.03, 0.04, 12), mat('#4a4f56', 0.4, 0.7), [0, 0.15, 0.1], [1, 1, 1], [1.0, 0, 0]);
  ball(r.head, 0.026, glow('#fff2a0'), [0, 0.165, 0.125]);
  claws(r.handR, 1); claws(r.handL, 1);
  add(r.chest, new THREE.BoxGeometry(0.3, 0.025, 0.02), mat('#5a3a22'), [0, -0.02, b.torso[2] * 0.96], [1, 1, 1], [0, 0, 0.6]);
  tailBushy(r, b, '#8c8c8c', undefined, 0.15);
  r.armR.rotation.set(-0.5, 0, 0.3); r.armL.rotation.set(-0.5, 0, -0.3);
  gearUp(r, b, gear, 'animal');
  return r;
}

function deer(gear: Gear): Rig {
  const b: Build = { legLen: 0.42, legR: 0.035, stance: 0.07, torso: [0.12, 0.22, 0.1], armLen: 0.32, armR: 0.03, shoulder: 0, headR: 0.14, neck: 0.08, hunch: 0.02,
    fur: '#b06a32', furDark: '#3a2418', belly2: '#f4e6d2', skin: '#3a2418', footColor: '#2a1a14' };
  const r = rig('deer', b);
  ball(r.chest, 1, mat('#f4e6d2'), [0, 0.02, b.torso[2] * 0.55], [b.torso[0] * 0.6, b.torso[1] * 0.45, b.torso[2] * 0.5]);
  add(r.chest, new THREE.CylinderGeometry(0.045, 0.06, 0.12, 12), mat(b.fur), [0, b.torso[1] * 0.55, 0.01]); // long neck
  for (let i = 0; i < 10; i++) { // sika spots
    const a = -0.9 + (i % 5) * 0.45, y = i < 5 ? 0.05 : -0.08;
    onSurface(r.chest, new THREE.SphereGeometry(0.012, 8, 6), mat('#fff6e8'), [0, 0, 0], [b.torso[0], b.torso[1] * 0.62, b.torso[2]], [Math.sin(a) * 1.4, y * 6, -Math.cos(a)], -0.004);
  }
  snoutHead(r.head, { R: 0.14, fur: b.fur, light: '#f4e6d2', L: 0.25, w: 0.06, ear: 'leaf', earK: 1.1, earIn: '#f0c8b8', iris: '#3a2010', mood: 'calm', eyeR: 0.05, browC: '#6a3a1a', browA: -0.1, smile: true });
  ball(r.head, 0.1, mat('#f4e6d2'), [0, -0.05, 0.07], [0.9, 0.7, 0.8]); // pale muzzle
  for (const s of [-1, 1]) cone(r.head, 0.008, 0.03, mat('#111'), [s * 0.08, 0.06, 0.125], [0.3, 0, -s * 0.6], 4); // lashes
  // a healer's flower crown and shawl
  add(r.head, new THREE.TorusGeometry(0.13, 0.014, 6, 24), mat('#4a8a3a'), [0, 0.1, -0.01], [1, 1, 1], [Math.PI / 2 - 0.2, 0, 0]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const f = group(r.head, 'flower', [Math.sin(a) * 0.13, 0.1 + Math.cos(a) * 0.03, Math.cos(a) * 0.13 - 0.01]);
    for (let p = 0; p < 5; p++) ball(f, 0.016, mat(i % 2 ? '#ff9ac8' : '#fff0f6', 0.7), [Math.cos(p * 1.26) * 0.016, 0.012, Math.sin(p * 1.26) * 0.016], [1, 0.5, 1]);
    ball(f, 0.009, mat('#f2c230'), [0, 0.018, 0]);
  }
  const shawl = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.9, side: THREE.DoubleSide });
  add(r.chest, new THREE.CylinderGeometry(0.1, 0.17, 0.14, 20, 1, true), shawl, [0, 0.06, 0.0]);
  add(r.chest, new THREE.TorusGeometry(0.17, 0.008, 6, 24), mat('#4aa85a'), [0, -0.01, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  ball(r.chest, 0.025, glow('#8affa0'), [0, 0.04, 0.17], [1, 1.3, 0.5]); // leaf pendant
  hooves(r, b);
  const tail = group(r.hips, 'tail', [0, 0.06, -0.1]); ball(tail, 0.04, mat('#fff6e8'), [0, 0, -0.02], [1, 1.2, 0.8]); r.tail = tail;
  r.armR.rotation.set(-0.2, 0, 0.15); r.armL.rotation.set(-0.2, 0, -0.15);
  gearUp(r, b, gear, 'animal');
  return r;
}

function porcupine(gear: Gear): Rig {
  const b: Build = { legLen: 0.24, legR: 0.06, stance: 0.1, torso: [0.2, 0.24, 0.18], armLen: 0.26, armR: 0.045, shoulder: 0, headR: 0.14, neck: -0.02, hunch: 0.15, belly: true,
    fur: '#3a2a22', furDark: '#1a1210', belly2: '#5a4434', skin: '#5a4434', footColor: '#1a1210' };
  const r = rig('porcupine', b);
  snoutHead(r.head, { R: 0.14, fur: '#3a2a22', light: '#5a4434', L: 0.24, w: 0.07, nose: '#2a1a1a', ear: 'round', earK: 0.6, earIn: '#5a4434', iris: '#2a1a10', mood: 'fierce', browC: '#1a1210', browA: 0.3, buck: true, whiskers: true });
  // banded quills: a crest on the head and a coat of them on the back. Touch at your own risk.
  const dark = mat('#1a1210'), white = mat('#f2eee6', 0.6);
  const quill = (parent: THREE.Object3D, c: V3, s: V3, dir: V3, len: number, tilt: number) => {
    const q = onSurface(parent, new THREE.CylinderGeometry(0.004, 0.012, len, 5), dark, c, s, dir, len * 0.42, tilt);
    const tip = add(parent, new THREE.ConeGeometry(0.008, len * 0.45, 5), white);
    tip.quaternion.copy(q.quaternion);
    tip.position.copy(new THREE.Vector3(0, len * 0.65, 0).applyQuaternion(q.quaternion).add(q.position));
  };
  for (let i = 0; i < 46; i++) {
    const u = i / 46, a = (u * 7.3) % 1 * Math.PI * 1.5 - Math.PI * 0.75, el = -0.6 + (i % 7) * 0.22;
    quill(r.chest, [0, 0, 0], [b.torso[0], b.torso[1] * 0.62, b.torso[2]], [Math.sin(a), el, -Math.abs(Math.cos(a)) - 0.4], 0.22 + (i % 3) * 0.06, -0.5);
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 1.4 - Math.PI * 0.7, el = -0.2 + (i % 4) * 0.25;
    quill(r.torso, [0, b.torso[1] * 0.45, 0], [b.torso[0] * 0.92, b.torso[1] * 0.62, b.torso[2] * 0.95], [Math.sin(a), el, -Math.abs(Math.cos(a)) - 0.3], 0.18 + (i % 2) * 0.06, -0.4);
  }
  for (let i = 0; i < 9; i++) quill(r.head, [0, 0, 0], [0.14, 0.13, 0.14], [(i - 4) * 0.12, 1, -0.3 - (i % 3) * 0.2], 0.2 + (i % 3) * 0.05, -0.7);
  belt(r, b, '#6a3a22');
  r.armR.rotation.set(-0.4, 0, 0.35); r.armL.rotation.set(-0.3, 0, -0.35);
  gearUp(r, b, gear, 'animal');
  return r;
}

function ibex(gear: Gear): Rig {
  const b: Build = { legLen: 0.36, legR: 0.055, stance: 0.1, torso: [0.2, 0.26, 0.16], armLen: 0.36, armR: 0.05, shoulder: 0, headR: 0.14, neck: 0.03, hunch: 0.12, muscle: true,
    fur: '#8a7254', furDark: '#3a2e22', belly2: '#c8b494', skin: '#3a2e22', footColor: '#2a1e16' };
  const r = rig('ibex', b);
  snoutHead(r.head, { R: 0.14, fur: b.fur, light: '#c8b494', L: 0.26, w: 0.065, nose: '#3a2e22', ear: 'side', earK: 0.9, iris: '#c89a2a', mood: 'hero', browC: '#3a2e22', browA: 0.3, smile: true });
  // the horns: long, ridged and swept back
  const hp: V3[] = [[0.05, 0.1, 0.05], [0.08, 0.26, 0.0], [0.11, 0.36, -0.12], [0.13, 0.36, -0.26], [0.13, 0.26, -0.36], [0.12, 0.13, -0.38]];
  horns(r.head, hp, 0.04, '#8a7a60');
  const curve = new THREE.CatmullRomCurve3(hp.map((p) => new THREE.Vector3(...p)));
  for (let i = 1; i < 10; i++) for (const s of [-1, 1]) {
    const p = curve.getPointAt(i / 11), tng = curve.getTangentAt(i / 11);
    const ring = add(r.head, new THREE.TorusGeometry(0.038 * (1 - i / 13), 0.008, 5, 12), mat('#6a5a44', 0.6), [s * p.x, p.y, p.z]);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(s * tng.x, tng.y, tng.z));
  }
  taper(r.head, [[0, -0.1, 0.16], [0, -0.17, 0.17], [0, -0.24, 0.13]], 0.03, 0.008, mat('#5a4a36'), 10, 8); // beard
  // a climber's rope over the shoulder
  tube(r.chest, [[-0.18, 0.17, 0.05], [-0.05, 0.03, 0.17], [0.1, -0.12, 0.16], [0.19, -0.2, 0.0], [0.08, -0.05, -0.17], [-0.12, 0.12, -0.13], [-0.18, 0.17, 0.05]], 0.016, mat('#d8b878'), true);
  hooves(r, b);
  const tail = group(r.hips, 'tail', [0, 0.06, -0.14]); cone(tail, 0.03, 0.08, mat(b.furDark), [0, 0.02, -0.02], [-0.6, 0, 0], 6); r.tail = tail;
  r.armR.rotation.set(-0.3, 0, 0.3); r.armL.rotation.set(-0.3, 0, -0.3);
  gearUp(r, b, gear, 'animal');
  return r;
}

function owl(gear: Gear): Rig {
  const b: Build = { legLen: 0.18, legR: 0.03, stance: 0.07, torso: [0.17, 0.22, 0.15], armLen: 0.28, armR: 0.045, shoulder: 0, headR: 0.17, neck: -0.06, hunch: 0, belly: true,
    fur: '#8a6a4a', furDark: '#4a3424', belly2: '#e8dcc8', footColor: '#e8c860', wing: '#7a5a3a' };
  const r = rig('owl', b, undefined, mat('#d8c8a8'));
  for (let i = 0; i < 12; i++) onSurface(r.torso, new THREE.SphereGeometry(0.014, 8, 6), mat('#7a5a3a'), [0, b.torso[1] * 0.48, b.torso[2] * 0.35], [b.torso[0] * 0.85, b.torso[1] * 0.6, b.torso[2] * 0.85], [((i % 4) - 1.5) * 0.4, 0.5 - Math.floor(i / 4) * 0.4, 1], -0.006);
  const H = r.head;
  ball(H, 0.17, mat(b.fur), [0, 0, 0], [1.08, 0.92, 0.95]);
  for (let i = 0; i < 16; i++) onSurface(H, new THREE.SphereGeometry(0.01, 6, 4), mat('#f2ece0'), [0, 0, 0], [0.183, 0.156, 0.16], [Math.sin(i * 2.4) * 0.9, 0.5 + Math.cos(i * 1.7) * 0.4, -0.2 - (i % 3) * 0.3], -0.002);
  for (const s of [-1, 1]) ball(H, 0.075, mat('#e8dcc8'), [s * 0.065, -0.01, 0.12], [1, 1, 0.45]); // facial discs
  birdHead(H, { R: 0.001, feather: b.fur, beak: '#d8c890', L: 0.001, iris: '#f2c230', mood: 'hero' });
  eyes(H, 0.16, 0.066, 0.0, { r: 0.05, iris: '#f2c230', mood: 'fierce', lid: '#8a6a4a' });
  for (const s of [-1, 1]) brow(H, [s * 0.065, 0.06, 0.15], 0.075, s * 0.35, mat('#f6f2ea'), 0.018); // stern white brows
  cone(H, 0.024, 0.06, mat('#d8c890', 0.4), [0, -0.045, 0.165], [Math.PI + 0.5, 0, 0], 8);
  // an olive wreath, and a feather-light quiver
  for (let i = 0; i < 9; i++) { const a = -1.4 + (i / 8) * 2.8; ball(H, 0.022, mat('#6a9a4a'), [Math.sin(a) * 0.17, 0.08, Math.cos(a) * 0.15 - 0.03], [0.5, 0.3, 1], [0, a, 0.3]); }
  quiver(r.chest, [0.06, 0.0, -0.15], '#7a5230');
  r.fly = true;
  gearUp(r, b, gear, 'animal');
  return r;
}

function tortoise(gear: Gear): Rig {
  const b: Build = { legLen: 0.22, legR: 0.06, stance: 0.11, torso: [0.21, 0.25, 0.17], armLen: 0.26, armR: 0.05, shoulder: 0, headR: 0.13, neck: 0.02, hunch: 0.28, belly: true,
    fur: '#8a9a5a', furDark: '#5a6a3a', belly2: '#e6cf8a', skin: '#7a8a4a', footColor: '#5a6a3a' };
  const r = rig('tortoise', b);
  const [tx, ty, tz] = b.torso;
  // the shell: a high dome on the back, with plates you can count
  const shellC: V3 = [0, ty * 0.55, -tz * 0.35], shellS: V3 = [tx * 1.18, ty * 0.95, tz * 1.1];
  ball(r.torso, 1, mat('#a8742a', 0.6), shellC, shellS);
  const scute = new THREE.CylinderGeometry(0.06, 0.07, 0.02, 6);
  const dirs: V3[] = [[0, 0.4, -1], [0, 1, -0.6], [0, -0.3, -1], [0.7, 0.3, -0.7], [-0.7, 0.3, -0.7], [0.7, -0.4, -0.6], [-0.7, -0.4, -0.6], [0.5, 0.9, -0.3], [-0.5, 0.9, -0.3], [0, 1, 0.2], [0.95, 0, -0.1], [-0.95, 0, -0.1]];
  for (const d of dirs) onSurface(r.torso, scute, mat('#5a3a14', 0.55), shellC, shellS, d, 0.004);
  for (const d of dirs) onSurface(r.torso, new THREE.CylinderGeometry(0.045, 0.05, 0.022, 6), mat('#e0b048', 0.5), shellC, shellS, d, 0.006);
  add(r.torso, new THREE.TorusGeometry(1, 0.025, 6, 32), mat('#e6cf8a', 0.6), [0, ty * 0.35, -tz * 0.1], [tx * 1.18, tz * 1.1, 1], [Math.PI / 2 - 0.1, 0, 0]);
  const H = r.head;
  ball(H, 0.13, mat(b.fur), [0, 0, 0.02], [1, 0.9, 1.15]);
  ball(H, 0.08, mat(b.skin!), [0, -0.04, 0.11], [1, 0.7, 0.9]);
  add(H, new THREE.TorusGeometry(0.04, 0.007, 6, 12, Math.PI * 0.8), mat('#3a2a1a'), [0, -0.06, 0.18], [1, 0.6, 1], [0.2, 0, Math.PI + 0.3]);
  eyes(H, 0.135, 0.055, 0.03, { r: 0.035, iris: '#5a3a1a', mood: 'calm', lid: b.skin! }, '#e8e0c8', -0.15);
  // little round spectacles, a sprout on the head and a satchel of herbs: the wise team healer
  for (const s of [-1, 1]) add(H, new THREE.TorusGeometry(0.04, 0.005, 6, 16), mat('#c9a040', 0.3, 0.8), [s * 0.055, 0.03, eyeZ(0.135, 0.055, 0.03) + 0.025]);
  add(H, new THREE.BoxGeometry(0.035, 0.005, 0.005), mat('#c9a040', 0.3, 0.8), [0, 0.04, 0.14]);
  add(H, new THREE.CylinderGeometry(0.004, 0.004, 0.06, 4), mat('#4a8a3a'), [0, 0.13, 0]);
  for (const s of [-1, 1]) ball(H, 0.025, mat('#6ac85a'), [s * 0.02, 0.165, 0], [1, 0.35, 0.6], [0, 0, s * 0.5]);
  tube(r.chest, [[-0.18, 0.12, 0.08], [0, 0.0, 0.17], [0.16, -0.14, 0.12]], 0.014, mat('#6a4a2a'));
  const bag = group(r.torso, 'bag', [0.21, 0.08, 0.04]);
  add(bag, new THREE.BoxGeometry(0.06, 0.08, 0.1), mat('#8a5a32'));
  for (let i = 0; i < 3; i++) ball(bag, 0.018, mat('#6ac85a'), [0, 0.05, (i - 1) * 0.03], [0.6, 1, 0.6]);
  r.armR.rotation.set(-0.2, 0, 0.3); r.armL.rotation.set(-0.2, 0, -0.3);
  gearUp(r, b, gear, 'animal');
  return r;
}

// ------------------------------------------------------------------ enemies: Ironhold
function raven(gear: Gear): Rig {
  const b: Build = { legLen: 0.26, legR: 0.03, stance: 0.07, torso: [0.13, 0.24, 0.12], armLen: 0.38, armR: 0.045, shoulder: 0, headR: 0.13, neck: 0.02, hunch: 0.25,
    fur: '#1a1c24', furDark: '#0c0d12', belly2: '#24262e', footColor: '#1a1a1a', wing: '#16181f' };
  const r = rig('raven', b, mat('#2a2234', 0.85), mat('#1a1a1a'));
  birdHead(r.head, { R: 0.13, feather: '#1a1c24', beak: '#2a2c34', L: 0.31, bw: 1.35, ridge: true, hook: true, iris: '#ff3a3a', mood: 'angry', glow: true, browC: '#0c0d12', browA: 0.55 });
  // a spy's hood and cloak, and a little crossbow
  add(r.head, new THREE.SphereGeometry(0.145, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), mat('#2a2234', 0.9), [0, 0.02, -0.03], [1, 1, 1], [-0.5, 0, 0]);
  cone(r.head, 0.05, 0.12, mat('#2a2234', 0.9), [0, 0.1, -0.13], [-2.1, 0, 0], 8);
  cape(r.chest, 0.34, 0.5, '#241e2e', [0, -0.12, -0.12], 0.25, true);
  const cb = group(r.handR, 'weapon', [0, 0, 0.05]); cb.rotation.x = Math.PI / 2 - 0.3;
  add(cb, new THREE.BoxGeometry(0.03, 0.24, 0.03), mat('#3a2a20'), [0, 0.08, 0]);
  add(cb, new THREE.TorusGeometry(0.1, 0.01, 6, 16, Math.PI * 0.8), mat('#4a4f56', 0.4, 0.7), [0, 0.18, 0], [1, 1, 1], [0, 0, Math.PI * 0.1]);
  r.fly = true;
  gearUp(r, b, gear, 'animal');
  return r;
}

// ------------------------------------------------------------------ enemies: the Isles
function tanuki(gear: Gear): Rig {
  const b: Build = { legLen: 0.28, legR: 0.055, stance: 0.1, torso: [0.2, 0.26, 0.19], armLen: 0.3, armR: 0.045, shoulder: 0, headR: 0.16, neck: -0.01, hunch: 0.12, belly: true,
    fur: '#7a6650', furDark: '#2a201a', belly2: '#c8b090', skin: '#2a201a', footColor: '#2a201a' };
  const robeM = mat('#3a2a4a', 0.9);
  const r = rig('tanuki', b, robeM, mat('#2a201a'));
  ball(r.torso, 1, mat('#c8b090'), [0, b.torso[1] * 0.45, b.torso[2] * 0.45], [b.torso[0] * 0.7, b.torso[1] * 0.5, b.torso[2] * 0.6]); // round belly out of the robe
  add(r.torso, new THREE.TorusGeometry(1, 0.03, 6, 24), mat('#c0302a'), [0, b.torso[1] * 0.2, 0], [b.torso[0] * 0.95, b.torso[2] * 0.98, 1], [Math.PI / 2, 0, 0]);
  snoutHead(r.head, { R: 0.16, fur: '#8a765e', light: '#e8dcc4', L: 0.26, w: 0.07, ear: 'round', earK: 0.75, earIn: '#2a201a', iris: '#ffd23a', mood: 'sly', glow: true, browC: '#2a201a', browA: 0.45, snarl: true, fangs: true });
  for (const s of [-1, 1]) ball(r.head, 0.06, mat('#2a201a'), [s * 0.068, 0.02, 0.105], [1.25, 0.9, 0.6], [0, 0, s * 0.3]); // the bandit mask
  // the trick leaf on his head, a straw hat on his back and a ringed staff
  const leaf = group(r.head, 'leaf', [0.02, 0.16, 0.02]); leaf.rotation.set(-0.3, 0, -0.3);
  ball(leaf, 0.05, mat('#4aa83a', 0.6), [0, 0.04, 0], [0.55, 1, 0.12]);
  add(leaf, new THREE.CylinderGeometry(0.004, 0.004, 0.1, 4), mat('#2a6a2a'), [0, 0.04, 0.008]);
  const hat = group(r.chest, 'hat', [0, 0.02, -0.2]); hat.rotation.x = -1.3;
  cone(hat, 0.2, 0.08, mat('#d8b870', 0.9), [0, 0, 0], [0, 0, 0], 20);
  const st = staff(r.handR, '#ffd23a') as unknown;
  void st;
  const w = r.handR.getObjectByName('weapon');
  if (w) for (let i = 0; i < 3; i++) add(w, new THREE.TorusGeometry(0.04, 0.006, 6, 12), mat('#c9a040', 0.3, 0.85), [Math.sin(i * 2.1) * 0.04, 0.68, Math.cos(i * 2.1) * 0.04], [1, 1, 1], [Math.PI / 2, 0, i]);
  tailBushy(r, b, '#7a6650', '#2a201a', 0.4);
  r.armR.rotation.set(-0.3, 0, 0.2); r.armL.rotation.set(-0.8, 0.3, -0.4);
  gearUp(r, b, gear, 'animal');
  return r;
}

function seaeagle(gear: Gear): Rig {
  const b: Build = { legLen: 0.3, legR: 0.042, stance: 0.08, torso: [0.16, 0.27, 0.14], armLen: 0.42, armR: 0.052, shoulder: 0, headR: 0.14, neck: 0.03, hunch: 0.2,
    fur: '#3a2a20', furDark: '#1e1612', belly2: '#4a3626', footColor: '#f2c230', wing: '#2e2018' };
  const r = rig('seaeagle', b, undefined, mat('#3a2a20'));
  for (const A of [r.armL, r.armR]) ball(A, 1, mat('#f6f2ea'), [0, -0.06, 0], [0.065, 0.1, 0.09]); // white shoulders
  birdHead(r.head, { R: 0.14, feather: '#4a3626', beak: '#ff8a1a', L: 0.34, bw: 1.6, ridge: true, hook: true, cere: '#ffa030', iris: '#ffb020', mood: 'angry', glow: true, browC: '#1e1612', browA: 0.55 });
  // samurai shoulder plates and a headband
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(r.chest, new THREE.BoxGeometry(0.03, 0.05, 0.2), mat(i === 1 ? '#8a1e1e' : '#2a1a1a', 0.4, 0.3), [s * 0.2, 0.18 - i * 0.05, 0], [1, 1, 1], [0, 0, s * 0.25]);
  add(r.head, new THREE.TorusGeometry(0.14, 0.016, 6, 24), mat('#f2f2f2'), [0, 0.06, 0], [1, 1, 1], [Math.PI / 2 + 0.2, 0, 0]);
  ball(r.head, 0.03, glow('#ff3a2a'), [0, 0.08, 0.13], [1, 1, 0.3]);
  const tail = group(r.hips, 'tail', [0, 0.05, -0.12]);
  for (let i = 0; i < 5; i++) add(tail, new THREE.BoxGeometry(0.05, 0.015, 0.24), mat('#f6f2ea'), [(i - 2) * 0.035, -0.04, -0.1], [1, 1, 1], [0.4, (i - 2) * 0.15, 0]);
  r.tail = tail;
  quiver(r.chest, [0.07, 0.02, -0.15], '#2a1a1a');
  bow(r.handL, 2);
  r.fly = true;
  gearUp(r, b, gear, 'animal');
  return r;
}

function kurokiba(gear: Gear): Rig {
  const b: Build = { legLen: 0.36, legR: 0.09, stance: 0.14, torso: [0.29, 0.31, 0.22], armLen: 0.44, armR: 0.08, shoulder: 0, headR: 0.2, neck: 0, hunch: 0.15, muscle: true,
    fur: '#1c1a1e', furDark: '#0e0d10', belly2: '#2a272c', footColor: '#0e0d10' };
  const r = rig('kurokiba', b);
  const [tx, ty, tz] = b.torso;
  snoutHead(r.head, { R: 0.2, fur: '#1c1a1e', light: '#8a7a6a', L: 0.31, w: 0.1, ear: 'round', earK: 0.9, earIn: '#3a3438', iris: '#ff2a1a', mood: 'angry', glow: true, browC: '#0e0d10', browA: 0.6, snarl: true, fangs: true });
  add(r.head, new THREE.BoxGeometry(0.014, 0.12, 0.01), mat('#6a5a5a'), [-0.08, 0.05, 0.19], [1, 1, 1], [0, 0, -0.35]);
  kabuto(r.head, 0.2, 'moon');
  // samurai armor in black and blood red; the moon on his chest shows through
  const lac = mat('#2a1414', 0.35, 0.3), red = mat('#8a1e1e', 0.4, 0.3), gold = mat('#e2b33a', 0.25, 0.9);
  ball(r.torso, 1, lac, [0, ty * 0.45, 0], [tx * 0.98, ty * 0.55, tz * 1.0]);
  for (let i = 0; i < 3; i++) add(r.torso, new THREE.TorusGeometry(1, 0.012, 6, 28), gold, [0, ty * (0.25 + i * 0.15), 0], [tx * 0.98, tz * 1.0, 1], [Math.PI / 2, 0, 0]);
  add(r.chest, new THREE.TorusGeometry(0.11, 0.03, 8, 24, Math.PI * 0.9), mat('#efe2c8', 0.7), [0, 0.03, tz * 0.93], [1.2, 0.7, 0.5], [0, 0, Math.PI * 1.05]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(r.chest, new THREE.BoxGeometry(0.04, 0.07, 0.26), i === 1 ? red : lac, [s * (tx + 0.08), ty * 0.35 - i * 0.07, 0], [1, 1, 1], [0, 0, s * 0.3]);
  plates(r.hips, -0.07, tx * 1.05, tz * 1.05, 0.16, '#2a1414', 10);
  for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * Math.PI * 2; add(r.hips, new THREE.BoxGeometry(tx * 0.78, 0.012, 0.022), red, [Math.sin(a) * tx * 1.05, -0.12, Math.cos(a) * tz * 1.05], [1, 1, 1], [0.12, a, 0]); }
  cape(r.chest, 0.5, 0.6, '#5a0e0e', [0, -0.12, -tz - 0.02], 0.18);
  katana(r.handR);
  r.armR.rotation.set(-0.7, 0, 0.35); r.armL.rotation.set(-0.3, 0, -0.3);
  gearUp(r, b, gear, 'animal');
  return BOSS(r, 1.15);
}

// ------------------------------------------------------------------ enemies: Aurelia
function legionrat(gear: Gear): Rig {
  const b: Build = { legLen: 0.3, legR: 0.04, stance: 0.08, torso: [0.14, 0.22, 0.12], armLen: 0.3, armR: 0.034, shoulder: 0, headR: 0.13, neck: 0.02, hunch: 0.25,
    fur: '#6a5a50', furDark: '#3a302a', belly2: '#a89a8a', skin: '#e89a9a', footColor: '#e89a9a' };
  const tunic = mat('#9a2420', 0.9);
  const r = rig('legionrat', b, tunic, mat('#6a5a50'));
  // banded legion armor over a red tunic
  const iron = mat('#aab2bc', 0.3, 0.85), [tx, ty, tz] = b.torso;
  for (let i = 0; i < 4; i++) add(r.chest, new THREE.TorusGeometry(1, 0.03, 6, 28), iron, [0, ty * (0.2 - i * 0.12), 0], [tx * (1.02 - Math.abs(i - 1) * 0.05), tz * 1.04, 1.6], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) pauldron(r.chest, [s * tx * 0.95, ty * 0.3, 0], 0.08, '#aab2bc');
  tunicSkirt(r, b, '#9a2420', undefined, 0.45);
  snoutHead(r.head, { R: 0.13, fur: b.fur, light: '#a89a8a', L: 0.29, w: 0.06, nose: '#e87a8a', ear: 'round', earK: 1.1, earIn: '#e8a0a0', iris: '#ff3a2a', mood: 'angry', glow: true, eyeR: 0.026, browC: '#2a201a', browA: 0.5, buck: true, whiskers: true, snarl: true });
  galea(r.head, 0.13, '#aab2bc', '#c0262a');
  scutum(r.handL, 0.46, 0.26);
  shortSword(r.handR);
  taper(r.hips, [[0, 0.04, -0.1], [0, -0.05, -0.28], [0.06, -0.22, -0.42], [0.14, -0.29, -0.55]], 0.022, 0.006, mat('#e8a0a0'), 30, 8);
  r.armR.rotation.set(-0.6, 0, 0.25); r.armL.rotation.set(-0.7, 0.3, -0.2);
  gearUp(r, b, gear, 'animal');
  return r;
}

function scorpion(gear: Gear): Rig {
  const b: Build = { legLen: 0.28, legR: 0.03, stance: 0.08, torso: [0.15, 0.24, 0.12], armLen: 0.32, armR: 0.04, shoulder: 0, headR: 0.11, neck: 0.0, hunch: 0.15, noLegs: true,
    fur: '#c8962a', furDark: '#6a4a14', belly2: '#e0b44a', skin: '#c8962a', footColor: '#6a4a14' };
  const shell = mat('#c8962a', 0.35, 0.2), dark = mat('#6a4a14', 0.4, 0.2);
  const r = rig('scorpion', b, shell);
  const [tx, ty, tz] = b.torso;
  for (let i = 0; i < 4; i++) add(r.chest, new THREE.TorusGeometry(1, 0.016, 6, 24), dark, [0, ty * (0.2 - i * 0.13), 0], [tx * 1.0, tz * 1.0, 1.3], [Math.PI / 2, 0, 0]);
  // six legs from the hips, like a spider standing tall
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 0.08;
    taper(r.hips, [[s * 0.07, 0.02, z], [s * 0.2, 0.06, z * 1.4], [s * 0.3, -0.08, z * 1.8], [s * 0.34, -b.legLen + 0.01, z * 2.1]], 0.025, 0.01, i % 2 ? dark : shell, 16, 6);
  }
  ball(r.hips, 1, shell, [0, 0.0, -0.02], [0.13, 0.08, 0.14]);
  // the tail curls over his head; the stinger glows
  const tail = group(r.hips, 'tail', [0, 0.02, -0.12]);
  const tp: V3[] = [[0, 0, 0], [0, 0.05, -0.18], [0, 0.3, -0.3], [0, 0.6, -0.26], [0, 0.82, -0.08], [0, 0.82, 0.1]];
  const tc = new THREE.CatmullRomCurve3(tp.map((p) => new THREE.Vector3(...p)));
  for (let i = 0; i < 16; i++) ball(tail, 0.055 - i * 0.0015, Math.floor(i / 2) % 2 ? dark : shell, tc.getPointAt(i / 16).toArray() as V3, [1, 1, 1.1]);
  const tipP = tc.getPointAt(1);
  ball(tail, 0.06, shell, tipP.toArray() as V3, [1, 1.1, 1.2]);
  cone(tail, 0.025, 0.12, glow('#7affc8'), [tipP.x, tipP.y - 0.04, tipP.z + 0.08], [Math.PI / 2 + 0.6, 0, 0], 8);
  r.tail = tail;
  // pincers for hands
  for (const hand of [r.handL, r.handR]) {
    ball(hand, 0.06, shell, [0, -0.03, 0.03], [1, 1.2, 1.3]);
    cone(hand, 0.025, 0.12, dark, [0.025, -0.06, 0.1], [Math.PI / 2 + 0.3, 0, 0.2], 6);
    cone(hand, 0.022, 0.1, dark, [-0.025, -0.08, 0.09], [Math.PI / 2 + 0.6, 0, -0.2], 6);
  }
  const H = r.head;
  ball(H, 0.11, shell, [0, 0, 0.01], [1.1, 0.8, 1.2]);
  for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) ball(H, 0.018 - i * 0.005, glow('#7affc8'), [s * (0.035 + i * 0.03), 0.04 - i * 0.015, 0.11 - i * 0.02]); cone(H, 0.012, 0.05, dark, [s * 0.03, -0.06, 0.11], [Math.PI, 0, s * 0.2], 6); }
  brow(H, [0, 0.07, 0.1], 0.12, 0, dark, 0.016);
  add(r.torso, new THREE.TorusGeometry(1, 0.03, 6, 24), mat('#9a2420'), [0, ty * 0.15, 0], [tx * 0.95, tz * 0.98, 1], [Math.PI / 2, 0, 0]);
  r.armR.rotation.set(-0.5, 0, 0.4); r.armL.rotation.set(-0.5, 0, -0.4);
  gearUp(r, b, gear, 'animal');
  return r;
}

function taurox(gear: Gear): Rig {
  const b: Build = { legLen: 0.38, legR: 0.095, stance: 0.15, torso: [0.31, 0.32, 0.24], armLen: 0.44, armR: 0.085, shoulder: 0, headR: 0.2, neck: -0.02, hunch: 0.18, muscle: true,
    fur: '#2a1a14', furDark: '#140c08', belly2: '#3a2620', footColor: '#140c08' };
  const r = rig('taurox', b);
  snoutHead(r.head, { R: 0.2, fur: '#2a1a14', light: '#6a4a3a', L: 0.3, w: 0.12, nose: '#3a2a2a', ear: 'side', earK: 1.1, iris: '#ff4a1a', mood: 'angry', glow: true, browC: '#0a0604', browA: 0.6, snarl: true });
  add(r.head, new THREE.TorusGeometry(0.04, 0.009, 8, 20), mat('#e2b33a', 0.25, 0.9), [0, -0.12, 0.31], [1, 1, 1], [0.3, 0, 0]); // nose ring
  horns(r.head, [[0.14, 0.12, 0.0], [0.3, 0.16, 0.02], [0.4, 0.26, 0.1], [0.42, 0.4, 0.2]], 0.05, '#e9dcc0', '#2a2a2a');
  galea(r.head, 0.2, '#c9a040', '#c0262a', true);
  cuirass(r, b, '#d4a24a');
  pteruges(r, b, '#9a2420');
  cape(r.chest, 0.6, 0.72, '#9a1a1a', [0, -0.12, -b.torso[2] - 0.02], 0.15);
  for (const s of [-1, 1]) pauldron(r.chest, [s * (b.torso[0] + 0.03), b.torso[1] * 0.4, 0], 0.12, '#d4a24a');
  const sw = shortSword(r.handR, 0.48);
  void sw;
  scutum(r.handL, 0.6, 0.34, '#9a1a1a');
  r.armR.rotation.set(-0.6, 0, 0.3); r.armL.rotation.set(-0.6, 0.3, -0.25);
  hooves(r, b, '#0a0604');
  gearUp(r, b, gear, 'animal');
  return BOSS(r, 1.2);
}

// ------------------------------------------------------------------ enemies: Olympos
function viper(gear: Gear): Rig {
  const b: Build = { legLen: 0.32, legR: 0.03, stance: 0.06, torso: [0.12, 0.24, 0.1], armLen: 0.3, armR: 0.034, shoulder: 0, headR: 0.12, neck: 0.04, hunch: 0.15, noLegs: true,
    fur: '#8a8a5a', furDark: '#3a3a24', belly2: '#d8c890', skin: '#7a7a4a', footColor: '#3a3a24' };
  const scales = mat('#8a8a5a', 0.45), belly = mat('#d8c890', 0.5);
  const r = rig('viper', b, scales);
  // the snake body: coiled on the ground, rising up into the torso
  const L = b.legLen;
  taper(r.hips, [[0, 0.05, 0], [0, -0.12, 0.04], [0.12, -L + 0.12, 0.08], [0.22, -L + 0.06, -0.06], [0.05, -L + 0.05, -0.24], [-0.2, -L + 0.05, -0.12], [-0.18, -L + 0.04, 0.12], [0.05, -L + 0.035, 0.22], [0.26, -L + 0.03, 0.14]], 0.1, 0.02, scales, 60, 12);
  for (let i = 0; i < 9; i++) { // zigzag down the back
    onSurface(r.chest, new THREE.BoxGeometry(0.05, 0.008, 0.05), mat('#3a3a24'), [0, 0, 0], [b.torso[0], b.torso[1] * 0.62, b.torso[2]], [(i % 2 ? 0.25 : -0.25), 0.8 - i * 0.2, -1], 0, 0.7);
  }
  ball(r.chest, 1, belly, [0, -0.02, b.torso[2] * 0.45], [b.torso[0] * 0.6, b.torso[1] * 0.55, b.torso[2] * 0.6]);
  const H = r.head;
  ball(H, 0.12, scales, [0, 0, 0.02], [1.1, 0.75, 1.3]);
  ball(H, 0.08, belly, [0, -0.04, 0.08], [1.1, 0.5, 1.2]);
  cone(H, 0.016, 0.05, scales, [0, 0.01, 0.17], [0.6, 0, 0], 6); // the little nose horn
  eyes(H, 0.12, 0.07, 0.03, { r: 0.028, iris: '#ff8a1a', mood: 'angry', lid: '#8a8a5a', glow: true }, '#3a3a24', 0.6);
  const tg = group(H, 'tongue', [0, -0.05, 0.15]);
  add(tg, new THREE.BoxGeometry(0.008, 0.004, 0.07), mat('#c0303a'), [0, 0, 0.035]);
  for (const s of [-1, 1]) add(tg, new THREE.BoxGeometry(0.006, 0.004, 0.04), mat('#c0303a'), [s * 0.008, 0, 0.08], [1, 1, 1], [0, s * 0.4, 0]);
  for (const s of [-1, 1]) cone(H, 0.008, 0.035, mat('#fff8e6'), [s * 0.03, -0.07, 0.13], [Math.PI, 0, 0], 5);
  corinthian(H, 0.12, '#2a3a8a');
  // hoplite: bronze chest, round shield and a long spear
  cuirass(r, b, '#c08a3a');
  roundShield(r.handL, 0.2, '#c08a3a', '#8a5a1a', '#2a3a8a');
  spear(r.handR, 1.2);
  r.armR.rotation.set(-0.2, 0, 0.15); r.armL.rotation.set(-0.7, 0.3, -0.3);
  gearUp(r, b, gear, 'animal');
  return r;
}

function jackal(gear: Gear): Rig {
  const b: Build = { legLen: 0.42, legR: 0.04, stance: 0.08, torso: [0.13, 0.25, 0.1], armLen: 0.36, armR: 0.034, shoulder: 0, headR: 0.14, neck: 0.04, hunch: 0.3,
    fur: '#c8963a', furDark: '#4a3420', belly2: '#f0dcb4', skin: '#4a3420', footColor: '#3a2a1a' };
  const r = rig('jackal', b);
  r.legL.rotation.x = 0.3; r.legR.rotation.x = -0.4;
  snoutHead(r.head, { R: 0.14, fur: b.fur, light: '#f0dcb4', L: 0.31, w: 0.06, ear: 'tall', earK: 1.45, earIn: '#f0dcb4', earTip: '#3a2a1a', iris: '#ffc21a', mood: 'angry', glow: true, browC: '#3a2a1a', browA: 0.55, snarl: true, fangs: true });
  // a runner's short white tunic with a blue border, sandals and javelins
  ball(r.chest, 1, mat('#f2eee2', 0.9), [0, -0.01, 0], [b.torso[0] * 1.06, b.torso[1] * 0.62, b.torso[2] * 1.06]);
  tunicSkirt(r, b, '#f2eee2', '#2a5ab8', 0.4);
  belt(r, b, '#6a4a2a', '#c08a3a');
  for (const L of [r.legL, r.legR]) for (let i = 0; i < 3; i++) add(L, new THREE.TorusGeometry(0.045, 0.007, 4, 12), mat('#6a4a2a'), [0, -b.legLen + 0.04 + i * 0.05, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  spear(r.handR, 0.9);
  const qv = group(r.chest, 'javelins', [0.05, 0.0, -0.12]); qv.rotation.set(0.1, 0, 0.4);
  for (let i = 0; i < 3; i++) { add(qv, new THREE.CylinderGeometry(0.008, 0.008, 0.6, 5), mat('#7a5230'), [(i - 1) * 0.025, 0.05, 0]); cone(qv, 0.018, 0.06, mat('#c9d2dc', 0.3, 0.85), [(i - 1) * 0.025, 0.38, 0], [0, 0, 0], 4); }
  tailBushy(r, b, b.fur, '#3a2a1a', 0.36, true);
  r.armR.rotation.set(-0.3, 0, 0.2); r.armL.rotation.set(0.4, 0, -0.3);
  gearUp(r, b, gear, 'animal');
  return r;
}

function leonix(gear: Gear): Rig {
  const b: Build = { legLen: 0.38, legR: 0.085, stance: 0.13, torso: [0.27, 0.31, 0.21], armLen: 0.44, armR: 0.075, shoulder: 0, headR: 0.18, neck: 0.02, hunch: 0.1, muscle: true,
    fur: '#c8903a', furDark: '#6a4420', belly2: '#e0b060', skin: '#6a4420', footColor: '#4a2e18' };
  const r = rig('leonix', b);
  const H = r.head;
  // the mane: a great dark ring of fur that frames his face
  const mane = mat('#5a2e14', 0.95), mane2 = mat('#7a3e18', 0.95);
  ball(H, 0.27, mane, [0, 0.0, -0.08], [1, 1, 0.75]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    cone(H, 0.07, 0.2, i % 2 ? mane : mane2, [Math.cos(a) * 0.26, Math.sin(a) * 0.25 - 0.02, -0.05], [0, 0, a - Math.PI / 2], 7);
  }
  snoutHead(H, { R: 0.18, fur: b.fur, light: '#f0d8a8', L: 0.28, w: 0.1, nose: '#4a2a1a', ear: 'round', earK: 0.7, earIn: '#6a4420', iris: '#ffb01a', mood: 'angry', glow: true, browC: '#4a2a14', browA: 0.55, snarl: true, fangs: true });
  // a general of Olympos: bronze armor, a red cloak, a leaf-blade sword and a great round shield
  cuirass(r, b, '#c08a3a');
  pteruges(r, b, '#8a1e1e');
  for (const s of [-1, 1]) pauldron(r.chest, [s * (b.torso[0] + 0.03), b.torso[1] * 0.4, 0], 0.11, '#c08a3a');
  cape(r.chest, 0.56, 0.7, '#8a1e1e', [0, -0.12, -b.torso[2] - 0.02], 0.15);
  add(H, new THREE.TorusGeometry(0.2, 0.014, 6, 30), mat('#e2b33a', 0.25, 0.9), [0, 0.14, -0.02], [1, 1, 1], [Math.PI / 2 - 0.2, 0, 0]); // gold circlet
  for (let i = 0; i < 5; i++) cone(H, 0.016, 0.06, mat('#e2b33a', 0.25, 0.9), [(i - 2) * 0.06, 0.18, 0.15 - Math.abs(i - 2) * 0.03], [0.2, 0, 0], 4);
  shortSword(r.handR, 0.44, '#e0e6ee', '#e2b33a');
  roundShield(r.handL, 0.28, '#c08a3a', '#8a5a1a', '#8a1e1e');
  tailLongTuft(r, b);
  r.armR.rotation.set(-0.6, 0, 0.3); r.armL.rotation.set(-0.6, 0.3, -0.3);
  gearUp(r, b, gear, 'animal');
  return BOSS(r, 1.2);
}
function tailLongTuft(r: Rig, b: Build) {
  const t = group(r.hips, 'tail', [0, b.torso[1] * 0.2, -b.torso[2] * 0.85]);
  taper(t, [[0, 0, 0], [0, -0.1, -0.2], [0, -0.05, -0.4], [0, 0.12, -0.5]], 0.035, 0.02, mat(b.fur), 20, 8);
  ball(t, 0.06, mat('#5a2e14'), [0, 0.14, -0.51], [1, 1.2, 1]);
  r.tail = t;
}

// ------------------------------------------------------------------ the warlord
function komodo(gear: Gear, unleashed: boolean): Rig {
  const b: Build = { legLen: 0.36, legR: 0.1, stance: 0.15, torso: [0.3, 0.33, 0.25], armLen: 0.42, armR: 0.08, shoulder: 0, headR: 0.18, neck: 0.04, hunch: 0.3, muscle: true,
    fur: unleashed ? '#3a3440' : '#5a5448', furDark: '#2a2620', belly2: unleashed ? '#5a4a6a' : '#8a8270', skin: '#2a2620', footColor: '#2a2620' };
  const r = rig(unleashed ? 'vexmar2' : 'vexmar', b);
  const skin = mat(b.fur, 0.6), dark = mat('#2a2620', 0.6), purple = '#b04aff';
  // bumpy scales over the body
  for (let i = 0; i < 26; i++) onSurface(r.chest, new THREE.SphereGeometry(0.022, 6, 4), dark, [0, 0, 0], [b.torso[0], b.torso[1] * 0.62, b.torso[2]], [Math.sin(i * 2.4), Math.cos(i * 1.3) * 0.8, -0.5 - Math.abs(Math.sin(i))], -0.008);
  // a heavy tail that drags behind
  const t = group(r.hips, 'tail', [0, 0.02, -b.torso[2] * 0.8]);
  taper(t, [[0, 0, 0], [0, -0.12, -0.22], [0.05, -0.3, -0.48], [0.15, -0.34, -0.72]], 0.15, 0.02, skin, 30, 12);
  r.tail = t;
  // the head: long, flat and low, with a forked tongue and a cold, glowing stare
  const H = r.head;
  ball(H, 0.18, skin, [0, 0, 0.02], [1.05, 0.75, 1.2]);
  ball(H, 0.13, skin, [0, -0.03, 0.17], [0.95, 0.58, 1.3]);
  ball(H, 0.12, mat(b.belly2, 0.6), [0, -0.08, 0.13], [0.95, 0.45, 1.3]);
  for (const s of [-1, 1]) ball(H, 0.012, dark, [s * 0.035, -0.0, 0.33]);
  add(H, new THREE.TorusGeometry(0.1, 0.01, 6, 20, Math.PI * 0.85), mat('#1a0808'), [0, -0.07, 0.2], [1, 0.4, 1.4], [Math.PI / 2 + 0.25, 0, Math.PI * 0.07]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) cone(H, 0.01, 0.035, mat('#fff8e6'), [s * (0.05 + i * 0.025), -0.09, 0.27 - i * 0.04], [Math.PI, 0, 0], 5);
  const tg = group(H, 'tongue', [0, -0.08, 0.32]);
  add(tg, new THREE.BoxGeometry(0.014, 0.006, 0.07), mat('#d84a5a'), [0, -0.01, 0.035], [1, 1, 1], [0.3, 0, 0]);
  for (const s of [-1, 1]) add(tg, new THREE.BoxGeometry(0.01, 0.006, 0.04), mat('#d84a5a'), [s * 0.01, -0.025, 0.08], [1, 1, 1], [0.3, s * 0.4, 0]);
  eyes(H, 0.18, 0.1, 0.05, { r: 0.035, iris: unleashed ? purple : '#ffd23a', mood: 'angry', lid: b.fur, glow: true }, '#1a1814', 0.6, 0.07);
  if (!unleashed) {
    // black spiked armor, a horned crown and a great glaive
    const iron = mat('#2a2a30', 0.35, 0.8), [tx, ty, tz] = b.torso;
    cuirass(r, b, '#2a2a30', 0.8);
    add(r.chest, new THREE.BoxGeometry(0.03, ty * 0.8, 0.02), glow(purple), [0, -0.02, tz * 1.12]);
    for (const s of [-1, 1]) pauldron(r.chest, [s * (tx + 0.04), ty * 0.42, 0], 0.13, '#2a2a30', 3, '#8a8f98');
    plates(r.hips, -0.06, tx * 1.04, tz * 1.04, 0.18, '#2a2a30', 10);
    add(H, new THREE.TorusGeometry(0.15, 0.025, 6, 24), iron, [0, 0.1, 0.0], [1, 1, 1], [Math.PI / 2 - 0.15, 0, 0]);
    for (let i = 0; i < 5; i++) cone(H, 0.025, 0.12 + (i === 2 ? 0.06 : 0), iron, [(i - 2) * 0.06, 0.16 + (i === 2 ? 0.03 : 0), 0.08 - Math.abs(i - 2) * 0.04], [0.1, 0, -(i - 2) * 0.25], 5);
    ball(H, 0.025, glow(purple), [0, 0.12, 0.15]);
    horns(H, [[0.12, 0.08, -0.05], [0.2, 0.18, -0.12], [0.22, 0.32, -0.2]], 0.04, '#1a1a1e');
    cape(r.chest, 0.62, 0.75, '#3a1a5a', [0, -0.12, -tz - 0.02], 0.15);
    const g = group(r.handR, 'weapon', [0, 0, 0.03]);
    add(g, new THREE.CylinderGeometry(0.02, 0.022, 1.3, 8), mat('#1a1a1e'), [0, 0.3, 0]);
    const blade = new THREE.Shape();
    blade.moveTo(0, 0); blade.quadraticCurveTo(0.16, 0.1, 0.12, 0.42); blade.quadraticCurveTo(0.06, 0.2, 0, 0.18); blade.lineTo(0, 0);
    add(g, new THREE.ExtrudeGeometry(blade, { depth: 0.015, bevelEnabled: false }), mat('#c9ced6', 0.25, 0.9), [0.0, 0.92, -0.008]);
    ball(g, 0.035, glow(purple), [0, 0.95, 0]);
  } else {
    // armor torn away: glowing cracks, a spiked spine and a storm swirling round him
    const crack = glow(purple);
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + i * 0.4;
      tube(r.chest, [[Math.sin(a) * 0.3, 0.12 - (i % 3) * 0.05, Math.cos(a) * 0.24], [Math.sin(a + 0.1) * 0.31, 0.0, Math.cos(a + 0.1) * 0.25], [Math.sin(a - 0.05) * 0.29, -0.13, Math.cos(a - 0.05) * 0.23]], 0.008, crack);
    }
    for (let i = 0; i < 7; i++) cone(r.chest, 0.04, 0.14, i % 2 ? crack : dark, [0, 0.22 - i * 0.07, -0.24 + i * 0.01], [-0.9, 0, 0], 5);
    for (let i = 0; i < 4; i++) cone(t, 0.035, 0.1, crack, [0, 0.02 - i * 0.08, -0.12 - i * 0.14], [-1.0, 0, 0], 5);
    cape(r.chest, 0.6, 0.6, '#2a1440', [0, -0.12, -b.torso[2] - 0.02], 0.2, true);
    for (const s of [-1, 1]) pauldron(r.chest, [s * (b.torso[0] + 0.04), b.torso[1] * 0.42, 0], 0.11, '#2a2a30', 0);
    claws(r.handR, 3); claws(r.handL, 3);
    const storm = group(r.root, 'storm', [0, 0.7, 0]);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ball(storm, 0.025 + (i % 3) * 0.01, glow(i % 2 ? purple : '#7ae8ff'), [Math.cos(a) * 0.55, Math.sin(i * 1.7) * 0.35, Math.sin(a) * 0.55]);
    }
    r.spin = [storm];
    r.armR.rotation.set(-0.9, 0, 0.5); r.armL.rotation.set(-0.9, 0, -0.5);
  }
  if (!unleashed) { r.armR.rotation.set(-0.3, 0, 0.25); r.armL.rotation.set(-0.4, 0, -0.35); }
  gearUp(r, b, gear, 'animal');
  return BOSS(r, unleashed ? 1.35 : 1.3);
}

void limbDown;
export const CAST: Record<string, (g: Gear) => Rig> = {
  fox: built(fox), eagle: built(eagle), badger: built(badger), deer: built(deer), porcupine: built(porcupine), ibex: built(ibex), owl: built(owl), tortoise: built(tortoise),
  raven: built(raven), tanuki: built(tanuki), seaeagle: built(seaeagle), kurokiba: built(kurokiba),
  legionrat: built(legionrat), scorpion: built(scorpion), taurox: built(taurox),
  viper: built(viper), jackal: built(jackal), leonix: built(leonix),
  vexmar: built((g) => komodo(g, false)), vexmar2: built((g) => komodo(g, true)),
};
