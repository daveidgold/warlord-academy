/**
 * Procedural 3D characters: upright, movie-style animals built from smooth shapes on a small rig.
 * Every character faces +Z, feet at y=0, roughly 1.2 to 1.6 units tall (a board tile is 1).
 * Gear (weapon, armor, charm) is attached as real parts, so what is equipped is what you see.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type V3 = [number, number, number];
const mats = new Map<string, THREE.Material>();
function mat(color: string, rough = 0.8, metal = 0, emissive?: string): THREE.MeshStandardMaterial {
  const k = `${color}|${rough}|${metal}|${emissive ?? ''}`;
  let m = mats.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = 1.6; }
    mats.set(k, m);
  }
  return m;
}
const glow = (c: string) => new THREE.MeshBasicMaterial({ color: c });

function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], s: V3 = [1, 1, 1], r: V3 = [0, 0, 0]): THREE.Mesh {
  const o = new THREE.Mesh(geo, m);
  o.position.set(...p); o.scale.set(...s); o.rotation.set(...r);
  o.castShadow = true; o.receiveShadow = true;
  parent.add(o); return o;
}
const SPH = new THREE.SphereGeometry(1, 28, 20);
const ball = (parent: THREE.Object3D, r: number, m: THREE.Material, p: V3, s: V3 = [1, 1, 1], rot: V3 = [0, 0, 0]) =>
  add(parent, SPH, m, p, [r * s[0], r * s[1], r * s[2]], rot);
function group(parent: THREE.Object3D, name: string, p: V3 = [0, 0, 0]): THREE.Group {
  const g = new THREE.Group(); g.name = name; g.position.set(...p); parent.add(g); return g;
}
/** A rounded limb from a pivot straight down (−Y), length len. */
function limbDown(parent: THREE.Object3D, r: number, len: number, m: THREE.Material, taper = 1): THREE.Mesh {
  const geo = new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 8, 16);
  const o = add(parent, geo, m, [0, -len / 2, 0], [1, 1, taper]);
  return o;
}
function cone(parent: THREE.Object3D, r: number, h: number, m: THREE.Material, p: V3, rot: V3 = [0, 0, 0], seg = 12) {
  return add(parent, new THREE.ConeGeometry(r, h, seg), m, p, [1, 1, 1], rot);
}
function tube(parent: THREE.Object3D, pts: V3[], r: number, m: THREE.Material, closed = false) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed);
  return add(parent, new THREE.TubeGeometry(c, 32, r, 10, closed), m);
}

// ------------------------------------------------------------------ faces
type Mood = 'hero' | 'calm' | 'angry' | 'sly' | 'fierce';
interface EyeOpts { r: number; iris: string; mood: Mood; lid: string; glow?: boolean; side: 1 | -1 }
function eye(head: THREE.Object3D, p: V3, o: EyeOpts) {
  const g = group(head, 'eye', p);
  ball(g, o.r, mat('#ffffff', 0.25), [0, 0, 0]);
  const irisM = o.glow ? glow(o.iris) : mat(o.iris, 0.3);
  ball(g, o.r * 0.7, irisM, [0, 0, o.r * 0.74], [1, 1, 0.4]);
  if (!o.glow) ball(g, o.r * 0.36, mat('#111014', 0.2), [0, 0, o.r * 0.93], [1, 1, 0.4]);
  else ball(g, o.r * 0.2, glow('#1a0a00'), [0, 0, o.r * 0.95], [0.45, 1.5, 0.4]); // slit pupil
  ball(g, o.r * 0.17, glow('#ffffff'), [o.r * 0.25, o.r * 0.28, o.r * 1.06], [1, 1, 0.5]);
  // eyelid: a cap of skin that sets the mood (how closed, how tilted)
  const lidGeo = new THREE.SphereGeometry(o.r * 1.1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  // 0 = lid edge level with the middle of the eye; more negative = more open
  const open = { hero: -0.42, calm: -0.35, angry: -0.12, sly: -0.08, fierce: -0.3 }[o.mood];
  const tilt = { hero: 0.1, calm: 0, angry: 0.45, sly: -0.12, fierce: 0.3 }[o.mood];
  const lid = group(g, 'lid'); lid.rotation.set(0, 0, -tilt * o.side);
  add(lid, lidGeo, mat(o.lid, 0.8), [0, 0, 0], [1, 1, 1], [open, 0, 0]);
  return g;
}
function brow(head: THREE.Object3D, p: V3, len: number, angle: number, m: THREE.Material, thick = 0.022) {
  add(head, new THREE.CapsuleGeometry(thick, len, 4, 8), m, p, [1, 1, 0.6], [0, 0, Math.PI / 2 + angle]);
}

// ------------------------------------------------------------------ rig
export interface Rig {
  root: THREE.Group; hips: THREE.Group; torso: THREE.Group; head: THREE.Group;
  armL: THREE.Group; armR: THREE.Group; handL: THREE.Group; handR: THREE.Group;
  legL: THREE.Group; legR: THREE.Group; tail?: THREE.Group; chest: THREE.Group;
  ghosts?: THREE.Group[];
  /** Flyers hover above the ground and beat their wings. */
  fly?: boolean;
  /** Parts that slowly turn (auras, orbiting sparks). */
  spin?: THREE.Object3D[];
  kind: string; t0: number;
}
interface Build {
  legLen: number; legR: number; stance: number;
  torso: V3; // half sizes x, y, z
  armLen: number; armR: number; shoulder: number;
  headR: number; neck: number; hunch: number;
  muscle?: boolean; belly?: boolean;
  fur: string; furDark: string; belly2: string; skin?: string; footColor?: string;
  /** Birds: arms are wings of this colour. */
  wing?: string;
  /** Snakes and scorpions: no legs drawn (the builder adds its own lower body). */
  noLegs?: boolean;
}

function rig(kind: string, b: Build, clothTorso?: THREE.Material, legM?: THREE.Material): Rig {
  const root = new THREE.Group(); root.name = kind;
  const furM = mat(b.fur), darkM = mat(b.furDark);
  const hips = group(root, 'hips', [0, b.legLen, 0]);
  const mkLeg = (side: number) => {
    const L = group(hips, side < 0 ? 'legL' : 'legR', [side * b.stance, 0, 0]);
    if (b.noLegs) return L;
    limbDown(L, b.legR, b.legLen, legM ?? furM);
    if (b.wing) for (const a of [-0.5, 0, 0.5]) cone(L, b.legR * 0.5, b.legR * 3, mat(b.footColor ?? '#e0a030'), [Math.sin(a) * b.legR * 1.6, -b.legLen + b.legR * 0.3, Math.cos(a) * b.legR * 1.6], [Math.PI / 2, 0, -a], 6);
    else ball(L, b.legR * 1.25, mat(b.footColor ?? b.furDark), [0, -b.legLen + b.legR * 0.7, b.legR * 0.6], [1, 0.62, 1.5]);
    return L;
  };
  const legL = mkLeg(-1), legR = mkLeg(1);
  const torso = group(hips, 'torso', [0, 0, 0]);
  torso.rotation.x = b.hunch;
  const [tx, ty, tz] = b.torso;
  const chest = group(torso, 'chest', [0, ty * 0.95, 0]);
  // body: belly/pelvis ball + chest ball
  ball(torso, 1, clothTorso ?? furM, [0, ty * 0.45, 0], [tx * 0.92, ty * 0.62, tz * 0.95]);
  ball(chest, 1, clothTorso ?? furM, [0, 0, 0], [tx, ty * 0.62, tz]);
  if (b.belly) ball(torso, 1, clothTorso ?? mat(b.belly2), [0, ty * 0.48, tz * 0.35], [tx * 0.85, ty * 0.6, tz * 0.85]);
  if (b.muscle) { // pecs, abs and traps you can see from across the board
    const m = mat(b.belly2);
    for (const s of [-1, 1]) ball(chest, 1, m, [s * tx * 0.42, ty * 0.05, tz * 0.62], [tx * 0.46, ty * 0.3, tz * 0.42]);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) ball(torso, 1, m, [s * tx * 0.2, ty * (0.62 - i * 0.2), tz * 0.78], [tx * 0.2, ty * 0.1, tz * 0.2]);
    for (const s of [-1, 1]) ball(chest, 1, furM, [s * tx * 0.55, ty * 0.5, -tz * 0.1], [tx * 0.45, ty * 0.3, tz * 0.6]);
  }
  const head = group(chest, 'head', [0, ty * 0.55 + b.neck + b.headR * 0.85, tz * 0.1]);
  head.rotation.x = -b.hunch * 0.9; // look ahead even when hunched
  const mkArm = (side: number) => {
    const A = group(chest, side < 0 ? 'armL' : 'armR', [side * (tx + b.armR * 0.6), ty * 0.32, 0]);
    A.rotation.z = side * 0.12;
    if (b.wing) { // a wing: broad feathered paddle with tip feathers
      const wm = mat(b.wing);
      ball(A, 1, wm, [side * b.armR * 0.6, -b.armLen * 0.45, -b.armR * 0.6], [b.armR * 1.3, b.armLen * 0.6, b.armR * 3.2]);
      for (let i = 0; i < 4; i++) cone(A, b.armR * 0.9, b.armLen * 0.45, wm, [side * b.armR * 0.6, -b.armLen * 0.95, -b.armR * (2.4 - i * 1.4)], [Math.PI, 0, 0], 6);
    } else if (b.muscle) {
      ball(A, b.armR * 1.7, furM, [side * 0.01, -b.armR * 0.3, 0]); // deltoid
      ball(A, b.armR * 1.35, furM, [0, -b.armLen * 0.32, b.armR * 0.35], [1, 1.3, 1.05]); // bicep
      limbDown(A, b.armR * 1.15, b.armLen, furM);
    } else limbDown(A, b.armR, b.armLen, furM);
    const hand = group(A, side < 0 ? 'handL' : 'handR', [0, -b.armLen, 0]);
    if (!b.wing) ball(hand, b.armR * (b.muscle ? 1.55 : 1.3), mat(b.skin ?? b.furDark), [0, 0, 0], [1, 1.05, 1]);
    return { A, hand };
  };
  const L = mkArm(-1), R = mkArm(1);
  void darkM;
  return { root, hips, torso, chest, head, armL: L.A, armR: R.A, handL: L.hand, handR: R.hand, legL, legR, kind, t0: Math.random() * 10 };
}

function tailBushy(r: Rig, b: Build, color: string, tip?: string, len = 0.55, droop = false) {
  const t = group(r.hips, 'tail', [0, b.torso[1] * 0.25, -b.torso[2] * 0.9]);
  const pts: V3[] = droop ? [[0, 0, 0], [0, -0.06, -len * 0.4], [0, -0.18, -len * 0.7], [0, -0.32, -len * 0.85]] : [[0, 0, 0], [0, 0.08, -len * 0.4], [0, 0.22, -len * 0.75], [0, 0.42, -len]];
  pts.forEach((p, i) => ball(t, 0.06 + Math.sin((i / 3) * Math.PI) * 0.07 + i * 0.012, mat(i === 3 && tip ? tip : color), p, [1, 1, 1.4]));
  r.tail = t;
}
function tailLong(r: Rig, b: Build, color: string, pts: V3[], rad = 0.035) {
  const t = group(r.hips, 'tail', [0, b.torso[1] * 0.2, -b.torso[2] * 0.85]);
  tube(t, pts, rad, mat(color));
  r.tail = t;
}

// ------------------------------------------------------------------ gear
export interface Gear {
  weapon?: string; armor?: string; charm?: string;
  /** Job id: dresses the character for it. */
  job?: string;
  /** A colour form (Silver Fox, Albino Badger...): the same CSS filter the flat sprite uses. */
  tint?: string;
}

type M3 = number[];
/** The CSS filter functions the colour forms use, as sRGB colour steps (see the Filter Effects spec). */
function filterSteps(css: string): ((c: [number, number, number]) => [number, number, number])[] {
  const mul = (m: M3) => ([r, g, b]: [number, number, number]): [number, number, number] =>
    [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b];
  const steps: ((c: [number, number, number]) => [number, number, number])[] = [];
  for (const [, fn, arg] of css.matchAll(/([a-z-]+)\(\s*([-\d.]+(?:%|deg)?)\s*\)/g)) {
    const v = arg.endsWith('%') ? parseFloat(arg) / 100 : parseFloat(arg);
    const k = 1 - Math.min(1, v);
    if (fn === 'grayscale') steps.push(mul([0.2126 + 0.7874 * k, 0.7152 - 0.7152 * k, 0.0722 - 0.0722 * k, 0.2126 - 0.2126 * k, 0.7152 + 0.2848 * k, 0.0722 - 0.0722 * k, 0.2126 - 0.2126 * k, 0.7152 - 0.7152 * k, 0.0722 + 0.9278 * k]));
    else if (fn === 'sepia') steps.push(mul([0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k, 0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k, 0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k]));
    else if (fn === 'saturate') steps.push(mul([0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v]));
    else if (fn === 'hue-rotate') {
      const a = (v * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a);
      steps.push(mul([0.213 + c * 0.787 - n * 0.213, 0.715 - c * 0.715 - n * 0.715, 0.072 - c * 0.072 + n * 0.928,
        0.213 - c * 0.213 + n * 0.143, 0.715 + c * 0.285 + n * 0.14, 0.072 - c * 0.072 - n * 0.283,
        0.213 - c * 0.213 - n * 0.787, 0.715 - c * 0.715 + n * 0.715, 0.072 + c * 0.928 + n * 0.072]));
    } else if (fn === 'brightness') steps.push(([r, g, b]) => [r * v, g * v, b * v]);
    else if (fn === 'contrast') steps.push(([r, g, b]) => [(r - 0.5) * v + 0.5, (g - 0.5) * v + 0.5, (b - 0.5) * v + 0.5]);
  }
  return steps;
}
/**
 * Recolour everything built so far (body, fur, the character's own outfit) the way the flat
 * sprite's CSS filter does. Glowing parts keep their colour. Materials are copied, never changed
 * in place, because other characters share them.
 */
export function recolor(root: THREE.Object3D, css: string) {
  const steps = filterSteps(css);
  if (!steps.length) return;
  const done = new Map<THREE.Material, THREE.Material>();
  const clamp = (c: [number, number, number]) => c.map((x) => Math.min(1, Math.max(0, x))) as [number, number, number];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !(m.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
    let nm = done.get(m.material as THREE.Material);
    if (!nm) {
      const c = (m.material as THREE.MeshStandardMaterial).clone();
      const rgb = c.color.getRGB({ r: 0, g: 0, b: 0 } as THREE.Color, THREE.SRGBColorSpace);
      const out = steps.reduce((v, f) => clamp(f(v)), [rgb.r, rgb.g, rgb.b] as [number, number, number]);
      c.color.setRGB(out[0], out[1], out[2], THREE.SRGBColorSpace);
      done.set(m.material as THREE.Material, (nm = c));
    }
    m.material = nm;
  });
}

function sword(hand: THREE.Group, tier: number) {
  const g = group(hand, 'weapon', [0, -0.02, 0.04]);
  g.rotation.x = Math.PI / 2 - 0.5; // blade forward and up
  const blade = tier === 1 ? mat('#b98a52', 0.7) : tier === 2 ? mat('#aab4bf', 0.35, 0.8) : mat('#e8f2ff', 0.18, 0.9);
  const len = 0.42 + tier * 0.05;
  add(g, new THREE.BoxGeometry(0.06, len, 0.016), blade, [0, len / 2 + 0.06, 0]);
  cone(g, 0.043, 0.07, blade, [0, len + 0.09, 0], [0, Math.PI / 4, 0], 4).scale.set(1, 1, 0.27);
  add(g, new THREE.BoxGeometry(tier === 3 ? 0.22 : 0.17, 0.035, 0.05), tier === 1 ? mat('#7a5230') : tier === 2 ? mat('#5a5f66', 0.4, 0.7) : mat('#f2c230', 0.3, 0.9), [0, 0.06, 0]);
  add(g, new THREE.CylinderGeometry(0.022, 0.022, 0.1, 8), mat('#4a2c18'), [0, 0, 0]);
  ball(g, 0.03, tier === 3 ? mat('#f2c230', 0.3, 0.9) : mat('#5a5f66', 0.4, 0.6), [0, -0.06, 0]);
  if (tier === 3) { // a little glow along the steel
    add(g, new THREE.BoxGeometry(0.012, len * 0.8, 0.02), glow('#9fe0ff'), [0, len / 2 + 0.08, 0]);
    ball(g, 0.022, glow('#7ae8ff'), [0, 0.06, 0.03]);
  }
}
function bow(hand: THREE.Group, tier: number) {
  const g = group(hand, 'weapon', [0, 0, 0.03]);
  const R = 0.26 + tier * 0.04;
  const wood = tier === 3 ? mat('#f2c230', 0.35, 0.6) : mat(tier === 1 ? '#a8743a' : '#6e4426');
  const arc = add(g, new THREE.TorusGeometry(R, 0.018, 8, 32, Math.PI * 0.8), wood, [0, 0, -R * 0.55], [1, 1, 1], [0, Math.PI / 2, Math.PI / 2 - Math.PI * 0.4]);
  void arc;
  const a = Math.PI * 0.4, y = Math.sin(a) * R, z = -R * 0.55 + Math.cos(a) * R;
  add(g, new THREE.CylinderGeometry(0.004, 0.004, 2 * y, 4), mat('#f4f4f4'), [0, 0, z]);
}
function staff(hand: THREE.Group, gem: string) {
  const g = group(hand, 'weapon', [0, 0, 0.02]);
  add(g, new THREE.CylinderGeometry(0.022, 0.026, 1.0, 8), mat('#7a5230'), [0, 0.2, 0]);
  ball(g, 0.06, glow(gem), [0, 0.74, 0]);
  add(g, new THREE.TorusGeometry(0.075, 0.012, 6, 16), mat('#f2c230', 0.3, 0.8), [0, 0.74, 0]);
}
function kunai(hand: THREE.Group, flip = false) {
  const g = group(hand, 'weapon', [0, -0.02, 0.03]);
  g.rotation.x = flip ? -Math.PI / 2 - 0.3 : Math.PI / 2 - 0.2;
  add(g, new THREE.CylinderGeometry(0.014, 0.014, 0.09, 6), mat('#2a2a34'), [0, 0, 0]);
  add(g, new THREE.TorusGeometry(0.022, 0.007, 6, 12), mat('#8a8f98', 0.3, 0.8), [0, -0.06, 0]);
  cone(g, 0.035, 0.2, mat('#c9d2dc', 0.2, 0.9), [0, 0.14, 0], [0, 0, 0], 4).scale.set(1, 1, 0.3);
}
function claws(hand: THREE.Group, tier: number) {
  const m = tier >= 3 ? mat('#dfe8f2', 0.2, 0.9) : mat('#8a9098', 0.35, 0.8);
  add(hand, new THREE.CylinderGeometry(0.075, 0.08, 0.07, 12), m, [0, 0.05, 0]); // wrist guard
  for (let i = -1; i <= 1; i++) cone(hand, 0.018, 0.13 + tier * 0.02, m, [i * 0.035, -0.04, 0.08], [Math.PI / 2 + 0.5, 0, 0], 6);
}
function axe(hand: THREE.Group) {
  const g = group(hand, 'weapon', [0, -0.02, 0.03]);
  g.rotation.x = Math.PI / 2 - 0.6;
  add(g, new THREE.CylinderGeometry(0.022, 0.026, 0.62, 8), mat('#3a2418'), [0, 0.2, 0]);
  const head = new THREE.Shape();
  head.moveTo(0, 0); head.quadraticCurveTo(0.2, 0.02, 0.24, 0.16); head.quadraticCurveTo(0.14, 0.12, 0.13, 0.2);
  head.quadraticCurveTo(0.12, 0.3, 0.24, 0.3); head.quadraticCurveTo(0.2, 0.42, 0, 0.36); head.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(head, { depth: 0.02, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 });
  add(g, geo, mat('#6f757d', 0.35, 0.8), [0.01, 0.3, -0.01], [1, 1, 1], [0, 0, 0]);
  cone(g, 0.02, 0.1, mat('#6f757d', 0.35, 0.8), [0, 0.55, 0]);
}
function club(hand: THREE.Group) {
  const g = group(hand, 'weapon', [0, -0.02, 0.03]);
  g.rotation.x = Math.PI / 2 - 0.9;
  add(g, new THREE.CylinderGeometry(0.1, 0.035, 0.7, 10), mat('#5a3a22'), [0, 0.3, 0]);
  add(g, new THREE.TorusGeometry(0.095, 0.02, 6, 16), mat('#4a4f56', 0.4, 0.7), [0, 0.45, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, y = 0.52 + (i % 2) * 0.1;
    cone(g, 0.022, 0.09, mat('#c9ced6', 0.3, 0.8), [Math.cos(a) * 0.1, y, Math.sin(a) * 0.1], [Math.sin(a) * Math.PI / 2, 0, -Math.cos(a) * Math.PI / 2], 6);
  }
}
function bell(r: Rig, b: Build) {
  const [tx, ty, tz] = b.torso;
  add(r.chest, new THREE.TorusGeometry(tx * 0.55, 0.018, 8, 24), mat('#c0302a'), [0, ty * 0.5, tz * 0.05], [1, 1, 1], [Math.PI / 2 - 0.2, 0, 0]);
  const g = group(r.chest, 'bell', [0, ty * 0.32, tz * 0.75]);
  add(g, new THREE.SphereGeometry(0.05, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mat('#f2c230', 0.25, 0.9));
  ball(g, 0.014, mat('#5a3a10', 0.4, 0.6), [0, -0.035, 0]);
}
function robe(r: Rig, b: Build, id: string) {
  const [tx, ty, tz] = b.torso;
  const c = /star|seer/.test(id) ? '#2a3a8a' : /spirit|caller/.test(id) ? '#2f7a5a' : /moon/.test(id) ? '#4a3a8a' : '#6a3fc4';
  const m = mat(c, 0.85), trim = mat('#f2c230', 0.35, 0.8);
  ball(r.chest, 1, m, [0, -0.01, 0], [tx * 1.08, ty * 0.64, tz * 1.08]);
  const skirt = new THREE.CylinderGeometry(tx * 0.95, tx * 1.35, b.legLen * 0.85, 20, 1, true);
  add(r.hips, skirt, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, side: THREE.DoubleSide }), [0, -b.legLen * 0.38, 0]);
  add(r.hips, new THREE.TorusGeometry(tx * 1.33, 0.012, 6, 28), trim, [0, -b.legLen * 0.8, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
  add(r.chest, new THREE.BoxGeometry(0.025, ty * 0.9, 0.02), trim, [0, -0.02, tz * 1.08]);
}
function charm(r: Rig, b: Build, id: string) {
  const [tx, ty, tz] = b.torso;
  const g = group(r.chest, 'charm', [0, ty * 0.1, tz * 1.0]);
  tube(r.chest, [[-tx * 0.5, ty * 0.48, tz * 0.55], [-tx * 0.25, ty * 0.25, tz * 0.95], [0, ty * 0.14, tz * 1.0], [tx * 0.25, ty * 0.25, tz * 0.95], [tx * 0.5, ty * 0.48, tz * 0.55]], 0.007, mat('#5a3a22'));
  const col: Record<string, string> = { moon: '#cfe6ff', comet: '#ffb04a', feather: '#e8e0d0', owl: '#a07a50', acorn: '#a8743a', clover: '#3fae4a', eagle: '#f2c230', swift: '#9fe0ff', great: '#c9b8ff', oak: '#5f9a3a', golden: '#f2c230' };
  const key = Object.keys(col).find((k) => id.startsWith(k)) ?? 'acorn';
  const tier3 = /eagle_eye|swift|great|oak|golden|moon|comet/.test(id);
  ball(g, 0.028, tier3 ? mat(col[key], 0.3, 0.6) : mat(col[key], 0.5), [0, -0.02, 0.01], [1, 1.2, 0.5]);
  if (tier3) ball(g, 0.04, new THREE.MeshBasicMaterial({ color: col[key], transparent: true, opacity: 0.25, depthWrite: false }), [0, -0.02, 0.01]);
}
/** Armor for people: vest, chainmail or plate, built over the torso. */
function armorHero(r: Rig, b: Build, id: string) {
  const [tx, ty, tz] = b.torso;
  if (id === 'padded_vest') {
    ball(r.chest, 1, mat('#b8915a', 0.95), [0, -0.01, 0], [tx * 1.08, ty * 0.6, tz * 1.08]);
    for (let i = 0; i < 3; i++) add(r.chest, new THREE.TorusGeometry(1, 0.012, 6, 32), mat('#8a6a3a'), [0, -ty * 0.25 + i * ty * 0.18, 0], [tx * 1.04 * (1 - Math.abs(i - 1) * 0.08), tz * 1.06, 1], [Math.PI / 2, 0, 0]);
  }
  if (id === 'chainmail') {
    ball(r.chest, 1, mat('#9aa3ad', 0.45, 0.75), [0, -0.02, 0], [tx * 1.1, ty * 0.66, tz * 1.1]);
    ball(r.torso, 1, mat('#9aa3ad', 0.45, 0.75), [0, ty * 0.42, 0], [tx * 1.0, ty * 0.5, tz * 1.02]);
    for (const s of [-1, 1]) ball(r.chest, 1, mat('#8a939d', 0.45, 0.75), [s * tx * 0.95, ty * 0.3, 0], [tx * 0.42, ty * 0.3, tz * 0.7]);
  }
  if (id === 'knights_plate') {
    const steel = mat('#d8e0ea', 0.22, 0.9), gold = mat('#f2c230', 0.3, 0.9);
    ball(r.chest, 1, steel, [0, -0.01, tz * 0.08], [tx * 1.12, ty * 0.66, tz * 1.05]);
    add(r.chest, new THREE.BoxGeometry(0.02, ty * 0.9, 0.02), gold, [0, -0.02, tz * 1.1]);
    for (const s of [-1, 1]) {
      const p = ball(r.armL.parent!, 1, steel, [s * (tx + 0.04), ty * 0.42, 0], [tx * 0.55, ty * 0.42, tz * 0.8]);
      p.parent = r.chest;
      add(r.chest, new THREE.TorusGeometry(tx * 0.5, 0.012, 6, 24, Math.PI), gold, [s * (tx + 0.04), ty * 0.42, 0], [1, 1, 1], [Math.PI / 2, 0, s > 0 ? 0 : Math.PI]);
    }
    add(r.torso, new THREE.TorusGeometry(1, 0.025, 8, 32), gold, [0, ty * 0.12, 0], [tx * 0.95, tz * 0.98, 1], [Math.PI / 2, 0, 0]);
  }
}
function armorAnimal(r: Rig, b: Build, id: string) {
  const [tx, ty, tz] = b.torso;
  if (id === 'leather_collar') {
    add(r.chest, new THREE.TorusGeometry(tx * 0.55, 0.03, 8, 24), mat('#7a4a26'), [0, ty * 0.52, tz * 0.05], [1, 1, 1], [Math.PI / 2 - 0.2, 0, 0]);
    ball(r.chest, 0.035, mat('#f2c230', 0.3, 0.9), [0, ty * 0.42, tz * 0.6]);
  }
  if (id === 'light_barding' || id === 'iron_barding') {
    const m = id === 'iron_barding' ? mat('#b8c0ca', 0.3, 0.85) : mat('#8a5a32', 0.8);
    tube(r.chest, [[-tx * 1.0, ty * 0.45, tz * 0.2], [-tx * 0.4, ty * 0.05, tz * 1.0], [tx * 0.3, -ty * 0.3, tz * 1.0], [tx * 0.9, -ty * 0.5, tz * 0.3]], 0.022, mat('#4a2c18'));
    for (const s of [-1, 1]) {
      ball(r.chest, 1, m, [s * (tx * 1.02), ty * 0.48, 0], [tx * 0.5, ty * 0.32, tz * 0.75]);
      if (id === 'iron_barding') for (let i = 0; i < 3; i++) cone(r.chest, 0.025, 0.1, mat('#e0e6ee', 0.25, 0.9), [s * (tx * 1.05 + 0.02), ty * 0.75, -tz * 0.3 + i * tz * 0.3], [0, 0, -s * 0.5], 6);
    }
  }
}
/** A pointed wizard's hat whose tip flops back. */
function hat(H: THREE.Object3D, R: number, color: string, band: string, y: number, star?: string) {
  const m = mat(color, 0.85), g = group(H, 'hat', [0, y, -R * 0.05]);
  g.rotation.x = -0.12;
  add(g, new THREE.CylinderGeometry(R * 1.5, R * 1.5, R * 0.06, 28), m);
  add(g, new THREE.CylinderGeometry(R * 0.98, R * 1.0, R * 0.16, 24), mat(band, 0.6), [0, R * 0.09, 0]);
  cone(g, R * 0.98, R * 1.15, m, [0, R * 0.62, 0], [0, 0, 0], 24);
  const tip = group(g, 'tip', [0, R * 1.08, 0]); tip.rotation.x = -0.75;
  cone(tip, R * 0.38, R * 0.75, m, [0, R * 0.3, 0], [0, 0, 0], 16);
  if (star) ball(g, R * 0.15, glow(star), [0, R * 0.42, R * 0.72], [1, 1, 0.4]);
  return g;
}
function hood(H: THREE.Object3D, R: number, color: string) {
  add(H, new THREE.SphereGeometry(R * 1.12, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(color, 0.9), [0, R * 0.02, -R * 0.06], [1, 1, 1], [-0.55, 0, 0]);
  cone(H, R * 0.35, R * 0.6, mat(color, 0.9), [0, R * 0.6, -R * 0.85], [-2.0, 0, 0], 10);
}
/** Little extras that show an animal's job at a glance. */
function jobGear(r: Rig, b: Build, job: string) {
  const R = b.headR;
  if (job === 'swift' && !(r as any).scarf) {
    const m = mat('#36b8ff', 0.85);
    add(r.chest, new THREE.TorusGeometry(b.torso[0] * 0.6, 0.025, 8, 20), m, [0, b.torso[1] * 0.55, 0], [1, 1, 1], [Math.PI / 2 + 0.15, 0, 0]);
    const t = group(r.chest, 'scarfTail', [b.torso[0] * 0.3, b.torso[1] * 0.5, -b.torso[2] * 0.7]);
    tube(t, [[0, 0, 0], [0.04, -0.03, -0.12], [0.1, -0.06, -0.24], [0.15, -0.04, -0.36]], 0.022, m);
    (r as any).scarf = t;
  }
  if (job === 'shield' && !r.handL.getObjectByName('shield')) {
    const sh = group(r.handL, 'shield', [-0.03, 0.02, 0.06]);
    add(sh, new THREE.CylinderGeometry(0.14, 0.14, 0.035, 24), mat('#3a6ad0', 0.5, 0.2), [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, Math.PI / 2]);
    add(sh, new THREE.TorusGeometry(0.14, 0.014, 6, 24), mat('#d8e0ea', 0.3, 0.85), [0, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
    ball(sh, 0.04, mat('#d8e0ea', 0.3, 0.85), [-0.02, 0, 0], [0.4, 1, 1]);
    sh.rotation.y = -0.6;
  }
  if (job === 'druid') {
    add(r.head, new THREE.TorusGeometry(R * 0.92, R * 0.06, 6, 24), mat('#4a8a3a'), [0, R * 0.55, 0], [1, 1, 1], [Math.PI / 2 - 0.15, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ball(r.head, R * 0.16, mat(i % 2 ? '#6ac85a' : '#3f9a3a'), [Math.sin(a) * R * 0.92, R * 0.6, Math.cos(a) * R * 0.92], [0.5, 0.25, 1], [0, a, 0.4]); }
  }
  if (job === 'mystic') hat(r.head, R * 0.85, '#4a2a8a', '#f2c230', R * 0.7, '#ffe066');
}
function gearUp(r: Rig, b: Build, gear: Gear, who: 'hero' | 'animal') {
  // colour form first, so it tints the animal and its own outfit but not the gear put on next
  if (gear.tint) recolor(r.root, gear.tint);
  if (who === 'animal' && gear.job) jobGear(r, b, gear.job);
  const w = gear.weapon ?? '';
  const tier = /steel|eagle|starfall|moonstone/.test(w) ? 3 : /iron|long|moon/.test(w) ? 2 : 1;
  if (/sword/.test(w)) sword(r.handR, tier);
  if (/bow/.test(w)) bow(r.handL, tier);
  if (/claw/.test(w)) { claws(r.handR, tier); claws(r.handL, tier); }
  if (/staff|wand|rod/.test(w)) staff(r.handR, tier === 3 ? '#ffe066' : tier === 2 ? '#c08fff' : '#7ae8ff');
  if (/dagger|knife|kunai/.test(w)) { kunai(r.handR); if (/twin|moon/.test(w)) kunai(r.handL, true); }
  if (/bell/.test(w)) bell(r, b);
  if (gear.armor && /robe|cloak/.test(gear.armor)) robe(r, b, gear.armor);
  else if (gear.armor) (who === 'hero' ? armorHero : armorAnimal)(r, b, gear.armor);
  if (gear.charm) charm(r, b, gear.charm);
}

// ------------------------------------------------------------------ characters
function hero(gear: Gear): Rig {
  const b: Build = { legLen: 0.32, legR: 0.055, stance: 0.075, torso: [0.15, 0.2, 0.11], armLen: 0.3, armR: 0.045, shoulder: 0, headR: 0.25, neck: 0.02, hunch: -0.04,
    fur: '#f2c49b', furDark: '#5a3a22', belly2: '#f2c49b', skin: '#f2c49b', footColor: '#5a3a22' };
  const job = gear.job ?? 'squire';
  const LOOK: Record<string, { tunic: string; cape?: string; legs?: string }> = {
    squire: { tunic: '#3b7bd8', cape: '#c0262e' }, archer: { tunic: '#3f7a3a', legs: '#4a3a2a' }, healer: { tunic: '#f2efe6', cape: '#3a9a5a' },
    ninja: { tunic: '#26283a', legs: '#26283a' }, mage: { tunic: '#4a3aa8', cape: '#26206a' }, sage: { tunic: '#2a6ab8', cape: '#e8e8f8' },
    seer: { tunic: '#1e2a6a', cape: '#141a4a' }, caller: { tunic: '#2f7a5a', cape: '#5a3a22' },
  };
  const lk = LOOK[job] ?? LOOK.squire;
  const tunic = mat(lk.tunic, 0.9);
  const r = rig('hero', b, tunic, mat(lk.legs ?? '#5a4636'));
  // short sleeves and trousers
  for (const A of [r.armL, r.armR]) ball(A, 0.062, tunic, [0, -0.05, 0], [1, 1.2, 1]);
  ball(r.torso, 1, mat('#6a5442'), [0, 0.02, 0], [0.13, 0.08, 0.1]);
  add(r.torso, new THREE.TorusGeometry(0.135, 0.018, 6, 24), mat('#6a4a2a'), [0, 0.06, 0], [1, 0.75, 1], [Math.PI / 2, 0, 0]);
  ball(r.torso, 0.025, mat('#f2c230', 0.3, 0.9), [0, 0.06, 0.1]);
  // head: big kid head, messy hair, freckles, big hopeful eyes with a brave little set to the brows
  const H = r.head, skin = mat('#f2c49b', 0.7), hair = mat('#5a3a22', 0.85);
  ball(H, 0.25, skin, [0, 0, 0], [1, 0.95, 0.95]);
  for (const s of [-1, 1]) ball(H, 0.055, skin, [s * 0.245, -0.01, -0.01], [0.6, 1, 0.8]);
  ball(H, 0.255, hair, [0, 0.07, -0.035], [1.02, 0.85, 1.0]);
  const tufts: [V3, V3][] = [[[0.0, 0.25, 0.1], [-0.9, 0, 0.1]], [[-0.11, 0.24, 0.07], [-0.8, 0, 0.6]], [[0.12, 0.23, 0.06], [-0.8, 0, -0.6]], [[0.04, 0.27, -0.04], [-0.3, 0, -0.2]], [[-0.07, 0.27, -0.08], [-0.2, 0, 0.4]], [[0.14, 0.17, 0.15], [-1.3, 0, -0.7]], [[-0.15, 0.17, 0.15], [-1.3, 0, 0.8]], [[0.0, 0.19, 0.2], [-1.6, 0, 0.1]]];
  const hatted = ['archer', 'ninja', 'mage', 'sage', 'seer'].includes(job);
  for (const [p, rot] of tufts) if (!hatted || p[1] < 0.2) cone(H, 0.062, 0.17, hair, p, rot, 14);
  const eyeO = { r: 0.058, iris: '#3b82c4', mood: 'hero' as Mood, lid: '#f2c49b' };
  eye(H, [-0.085, -0.01, 0.205], { ...eyeO, side: -1 }); eye(H, [0.085, -0.01, 0.205], { ...eyeO, side: 1 });
  brow(H, [-0.09, 0.075, 0.235], 0.05, -0.18, hair); brow(H, [0.09, 0.075, 0.235], 0.05, 0.18, hair);
  ball(H, 0.022, mat('#e8a882', 0.6), [0, -0.05, 0.245]);
  for (const s of [-1, 1]) { ball(H, 0.03, mat('#f29a8a', 0.9), [s * 0.15, -0.075, 0.185], [1, 0.55, 0.35]); for (let i = 0; i < 3; i++) ball(H, 0.005, mat('#c08060'), [s * (0.125 + i * 0.016), -0.055 - (i % 2) * 0.01, 0.212]); }
  // a brave little half-smile, higher on one side
  add(H, new THREE.TorusGeometry(0.042, 0.008, 6, 16, Math.PI * 0.7), mat('#5a2a1a'), [0.02, -0.105, 0.222], [1, 0.75, 1], [0, 0, Math.PI + 0.55]);
  // an adventurer's band-aid on the cheek
  add(H, new THREE.BoxGeometry(0.075, 0.026, 0.012), mat('#f0d0a0', 0.9), [-0.13, -0.035, 0.2], [1, 1, 1], [0, -0.5, 0.35]);
  // the scarf: a hero's red scarf that is a bit too long for him
  const scarf = mat('#d8303a', 0.85);
  add(r.chest, new THREE.TorusGeometry(0.105, 0.04, 10, 24), scarf, [0, 0.13, 0.0], [1, 1, 1], [Math.PI / 2 + 0.15, 0, 0]);
  const tail = group(r.chest, 'scarfTail', [0.06, 0.12, -0.09]);
  tube(tail, [[0, 0, 0], [0.04, -0.03, -0.12], [0.1, -0.08, -0.26], [0.16, -0.06, -0.4]], 0.028, scarf);
  (r as any).scarf = tail;
  if (lk.cape) {
  const capeGeo = new THREE.PlaneGeometry(0.34, 0.42, 6, 8);
  const cpos = capeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cpos.count; i++) { const x = cpos.getX(i), y = cpos.getY(i); cpos.setZ(i, -0.25 * x * x - (0.21 - y) * 0.25); cpos.setX(i, x * (1 + (0.21 - y) * 0.9)); }
  capeGeo.computeVertexNormals();
  add(r.chest, capeGeo, new THREE.MeshStandardMaterial({ color: lk.cape, roughness: 0.85, side: THREE.DoubleSide }), [0, -0.08, -0.12], [1, 1, 1], [0.12, 0, 0]);
  }
  // dressed for the job
  if (job === 'archer') {
    const cap = group(H, 'hat', [0, 0.15, -0.02]); cap.rotation.set(-0.25, 0, 0.12);
    cone(cap, 0.29, 0.26, mat('#3f7a3a', 0.85), [0, 0.08, 0], [0, 0, 0], 20).scale.set(1, 1, 0.8);
    add(cap, new THREE.TorusGeometry(0.27, 0.02, 6, 24), mat('#2f5a2a', 0.85), [0, -0.04, 0], [1, 0.8, 1], [Math.PI / 2, 0, 0]);
    tube(cap, [[0.1, 0.0, -0.08], [0.2, 0.14, -0.15], [0.25, 0.3, -0.24]], 0.016, mat('#d8303a'));
    const q = group(r.chest, 'quiver', [0.06, 0.02, -0.12]); q.rotation.set(0.15, 0, 0.5);
    add(q, new THREE.CylinderGeometry(0.04, 0.035, 0.26, 10), mat('#6a4a2a'));
    for (let i = 0; i < 3; i++) cone(q, 0.016, 0.05, mat('#f2f2f2'), [(i - 1) * 0.018, 0.17, 0], [0, 0, 0], 4);
  }
  if (job === 'healer') {
    add(H, new THREE.TorusGeometry(0.24, 0.016, 6, 28), mat('#4a8a3a'), [0, 0.12, 0], [1, 1, 1], [Math.PI / 2 - 0.2, 0, 0]);
    for (let i = 0; i < 6; i++) { const a = -1.2 + i * 0.48; ball(H, 0.035, mat('#6ac85a'), [Math.sin(a) * 0.24, 0.14, Math.cos(a) * 0.24], [0.5, 0.25, 1], [0, a, 0.4]); }
    add(r.chest, new THREE.BoxGeometry(0.03, 0.3, 0.02), mat('#3a9a5a'), [0, -0.02, 0.112]);
    ball(r.chest, 0.025, glow('#8affa0'), [0, 0.05, 0.12], [1, 1.3, 0.5]);
  }
  if (job === 'ninja') {
    hood(H, 0.25, '#26283a');
    ball(H, 0.16, mat('#26283a', 0.9), [0, -0.12, 0.13], [1.05, 0.5, 0.75]);
  }
  if (job === 'mage') hat(H, 0.25, '#2a2a8a', '#f2c230', 0.13, '#ffe066');
  if (job === 'sage') {
    const hg = hat(H, 0.25, '#7ab8ff', '#f2f2f2', 0.13);
    const bolt = group(hg, 'bolt', [0.12, 0.3, 0.2]);
    for (let i = 0; i < 3; i++) add(bolt, new THREE.BoxGeometry(0.03, 0.08, 0.015), glow('#ffe066'), [(i % 2) * 0.03, -i * 0.06, 0], [1, 1, 1], [0, 0, i % 2 ? 0.6 : -0.6]);
  }
  if (job === 'seer') {
    hood(H, 0.25, '#1e2a6a');
    add(H, new THREE.TorusGeometry(0.24, 0.012, 6, 28), mat('#f2c230', 0.3, 0.85), [0, 0.1, 0.02], [1, 1, 1], [Math.PI / 2 - 0.3, 0, 0]);
    ball(H, 0.03, glow('#cfe6ff'), [0, 0.16, 0.24], [1, 1, 0.5]);
    for (const s of [-1, 1]) ball(H, 0.018, glow('#ffe066'), [s * 0.12, 0.14, 0.2], [1, 1, 0.5]);
  }
  if (job === 'caller') {
    add(H, new THREE.TorusGeometry(0.25, 0.018, 6, 28), mat('#8a5a32'), [0, 0.1, 0], [1, 1, 1], [Math.PI / 2 - 0.2, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const f = group(H, 'feather', [0.12 + i * 0.05, 0.14, -0.1 - i * 0.04]); f.rotation.set(-0.4, 0, -0.35 - i * 0.25);
      ball(f, 1, mat('#f6f2ea'), [0, 0.14, 0], [0.04, 0.14, 0.012]);
      ball(f, 1, glow('#6affd8'), [0, 0.25, 0], [0.03, 0.05, 0.014]);
    }
  }
  gearUp(r, b, gear, 'hero');
  if (/sword/.test(gear.weapon ?? '')) { // round shield on the off arm
    const sh = group(r.handL, 'shield', [-0.02, 0.02, 0.07]);
    const wood = gear.armor === 'knights_plate' ? mat('#2a5ab8', 0.5, 0.3) : mat('#c0392b', 0.7);
    add(sh, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 24), wood, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, Math.PI / 2]);
    add(sh, new THREE.TorusGeometry(0.13, 0.014, 6, 24), mat('#f2c230', 0.35, 0.8), [0, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0]);
    ball(sh, 0.035, mat('#f2c230', 0.35, 0.8), [0.02, 0, 0]);
    sh.rotation.y = -0.6;
  }
  // heroic stance: sword up and ready, shield forward, feet apart
  r.armR.rotation.set(-0.85, 0, 0.42); r.armL.rotation.set(-0.35, 0, -0.15);
  const w = r.handR.getObjectByName('weapon'); if (w) w.rotation.set(1.3, 0, -0.35);
  const wl = r.handL.getObjectByName('weapon'); if (wl) { r.armL.rotation.set(-1.0, 0.2, -0.1); wl.rotation.set(0, 0, 0); }
  r.legL.rotation.z = -0.08; r.legR.rotation.z = 0.08;
  return r;
}

function bear(gear: Gear): Rig {
  const b: Build = { legLen: 0.34, legR: 0.085, stance: 0.13, torso: [0.27, 0.3, 0.2], armLen: 0.42, armR: 0.075, shoulder: 0, headR: 0.2, neck: 0, hunch: 0.12, muscle: true,
    fur: '#8a5a33', furDark: '#5a3820', belly2: '#a5754a', footColor: '#3d2617' };
  const r = rig('bear', b);
  const H = r.head, fur = mat(b.fur), muzzle = mat('#c99a6a');
  ball(H, 0.2, fur, [0, 0, 0], [1.08, 0.95, 0.95]);
  for (const s of [-1, 1]) { ball(H, 0.065, fur, [s * 0.15, 0.15, -0.02]); ball(H, 0.035, mat('#5a3820'), [s * 0.15, 0.15, 0.025], [1, 1, 0.5]); }
  ball(H, 0.1, muzzle, [0, -0.06, 0.15], [1.05, 0.75, 0.9]);
  ball(H, 0.04, mat('#1a120c', 0.3), [0, -0.025, 0.24], [1.3, 0.85, 0.9]);
  const eo = { r: 0.04, iris: '#6a3a14', mood: 'fierce' as Mood, lid: b.fur };
  eye(H, [-0.075, 0.04, 0.165], { ...eo, side: -1 }); eye(H, [0.075, 0.04, 0.165], { ...eo, side: 1 });
  brow(H, [-0.075, 0.1, 0.18], 0.05, -0.3, mat('#4a2c18'), 0.02); brow(H, [0.075, 0.1, 0.18], 0.05, 0.3, mat('#4a2c18'), 0.02);
  add(H, new THREE.TorusGeometry(0.035, 0.007, 6, 12, Math.PI * 0.7), mat('#2a1810'), [0.01, -0.1, 0.225], [1, 0.8, 1], [0, 0, Math.PI + 0.2]);
  // scar over the eye and a warrior's headband
  add(H, new THREE.BoxGeometry(0.012, 0.09, 0.01), mat('#e0c0a8'), [0.085, 0.05, 0.198], [1, 1, 1], [0, 0, 0.3]);
  add(H, new THREE.TorusGeometry(0.19, 0.022, 8, 32), mat('#2f6fd0', 0.85), [0, 0.08, 0], [1.06, 1, 0.98], [Math.PI / 2 + 0.15, 0, 0]);
  tube(H, [[-0.05, 0.08, -0.18], [-0.08, 0.02, -0.26], [-0.14, -0.04, -0.3]], 0.018, mat('#2f6fd0', 0.85));
  // leather harness across the chest
  tube(r.chest, [[-0.26, 0.15, 0.12], [-0.1, 0.0, 0.21], [0.1, -0.15, 0.2], [0.24, -0.26, 0.12]], 0.022, mat('#4a2c18'));
  ball(r.chest, 0.035, mat('#c9ced6', 0.3, 0.8), [0, -0.07, 0.215], [1, 1, 0.5]);
  for (const A of [r.armL, r.armR]) add(A, new THREE.CylinderGeometry(0.09, 0.095, 0.08, 14), mat('#e8dcc8', 0.9), [0, -0.33, 0]);
  ball(r.hips, 1, mat('#5a3820'), [0, 0.04, 0], [0.24, 0.09, 0.18]);
  tailBushy(r, b, b.fur, undefined, 0.12);
  gearUp(r, b, gear, 'animal');
  return r;
}

function macaque(gear: Gear): Rig {
  const b: Build = { legLen: 0.3, legR: 0.045, stance: 0.09, torso: [0.12, 0.18, 0.1], armLen: 0.36, armR: 0.035, shoulder: 0, headR: 0.17, neck: 0.01, hunch: 0.3,
    fur: '#9a8466', furDark: '#7a6650', belly2: '#d8c2a6', skin: '#e89a8a', footColor: '#7a6650' };
  const gi = mat('#26283a', 0.85);
  const r = rig('macaque', b, gi, gi);
  r.legL.rotation.set(0.3, 0, -0.25); r.legR.rotation.set(-0.5, 0, 0.25); r.hips.position.y -= 0.04; // low ninja crouch
  const H = r.head, fur = mat(b.fur), face = mat('#e89a8a', 0.6);
  ball(H, 0.17, fur, [0, 0, 0], [1.05, 1, 1]);
  ball(H, 0.115, face, [0, -0.02, 0.1], [1, 0.95, 0.7]);
  ball(H, 0.182, gi, [0, 0.01, -0.025], [1.05, 1.02, 1]); // ninja hood, face peeking out
  for (const s of [-1, 1]) ball(H, 0.035, face, [s * 0.18, 0.02, 0.0], [0.5, 1, 0.8]);
  const eo = { r: 0.042, iris: '#c0701a', mood: 'sly' as Mood, lid: '#d88a7a' };
  eye(H, [-0.05, 0.0, 0.17], { ...eo, side: -1 }); eye(H, [0.05, 0.0, 0.17], { ...eo, side: 1 });
  // mask over the mouth, and a headband whose long tails stream behind
  ball(H, 0.1, gi, [0, -0.075, 0.115], [1.1, 0.55, 0.75]);
  const red = mat('#c0302a', 0.8);
  add(H, new THREE.TorusGeometry(0.168, 0.02, 8, 32), red, [0, 0.06, 0], [1.03, 1, 1], [Math.PI / 2 + 0.12, 0, 0]);
  const bandTail = group(H, 'band', [0, 0.06, -0.16]);
  tube(bandTail, [[0, 0, 0], [0.05, -0.02, -0.12], [0.1, 0.0, -0.26], [0.16, -0.03, -0.4]], 0.014, red);
  tube(bandTail, [[0, 0, 0], [-0.03, -0.05, -0.12], [-0.05, -0.05, -0.24], [-0.06, -0.09, -0.34]], 0.012, red);
  (r as any).scarf = bandTail;
  add(r.torso, new THREE.TorusGeometry(0.105, 0.02, 6, 24), red, [0, 0.06, 0], [1, 0.8, 1], [Math.PI / 2, 0, 0]);
  for (const A of [r.armL, r.armR]) add(A, new THREE.CylinderGeometry(0.045, 0.04, 0.12, 10), mat('#d8d2c4'), [0, -0.26, 0]);
  tailLong(r, b, b.fur, [[0, 0, 0], [0, -0.04, -0.12], [0, 0.04, -0.24], [0, 0.18, -0.26], [0, 0.22, -0.18]], 0.03);
  kunai(r.handR); kunai(r.handL, true);
  r.armR.rotation.set(-0.7, 0, 0.3); r.armL.rotation.set(0.5, 0, -0.5);
  gearUp(r, b, gear, 'animal');
  // elusive: faint after-images that slip left and right of him
  // (clone both before adding either, or the second would carry a copy of the first)
  r.ghosts = [-1, 1].map((side) => {
    const gh = r.root.clone(true) as THREE.Group;
    const gm = new THREE.MeshBasicMaterial({ color: side < 0 ? '#7fb0ff' : '#c08fff', transparent: true, opacity: 0.18, depthWrite: false });
    gh.traverse((o) => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).material = gm; o.castShadow = false; } });
    gh.userData.side = side; return gh;
  });
  for (const gh of r.ghosts) { r.root.add(gh); flatten(gh); }
  return r;
}

function wolf(gear: Gear, captain = false): Rig {
  const b: Build = { legLen: 0.44, legR: 0.05, stance: 0.09, torso: [0.17, 0.27, 0.13], armLen: 0.42, armR: 0.042, shoulder: 0, headR: 0.17, neck: 0.03, hunch: 0.35,
    fur: '#6d737c', furDark: '#3a3e45', belly2: '#c4c8cc', skin: '#3a3e45', footColor: '#26292e' };
  const leather = mat('#3a2a20', 0.85);
  const r = rig('wolf', b, leather, mat('#2a2622'));
  // digitigrade feel: knees bent, leaning in to strike
  r.legL.rotation.x = 0.25; r.legR.rotation.x = -0.35;
  const H = r.head, fur = mat(b.fur), light = mat(b.belly2);
  ball(H, 0.16, fur, [0, 0, 0], [1, 0.95, 1.05]);
  ball(H, 0.1, fur, [0, -0.04, 0.17], [0.72, 0.62, 1.2]); // long snout
  ball(H, 0.08, light, [0, -0.08, 0.17], [0.75, 0.5, 1.15]);
  ball(H, 0.032, mat('#111', 0.3), [0, -0.02, 0.29], [1.2, 0.9, 1]);
  for (const s of [-1, 1]) { // ears laid back, fangs out, cheek ruff
    cone(H, 0.06, 0.18, fur, [s * 0.1, 0.15, -0.04], [-0.7, 0, -s * 0.35], 8);
    cone(H, 0.017, 0.06, mat('#fffbe6', 0.4), [s * 0.04, -0.12, 0.25], [Math.PI, 0, 0], 6);
    for (let i = 0; i < 3; i++) cone(H, 0.04, 0.12, light, [s * (0.14 + i * 0.01), -0.06 - i * 0.04, -0.01], [0, 0, s * (1.9 + i * 0.25)], 6);
  }
  add(H, new THREE.TorusGeometry(0.06, 0.009, 6, 16, Math.PI * 0.7), mat('#1a0a0a'), [0, -0.1, 0.22], [1, 0.6, 1], [0, 0, 0.35 * 0]);
  const eo = { r: 0.036, iris: captain ? '#ff5a2a' : '#ffd23a', mood: 'angry' as Mood, lid: b.fur, glow: true };
  eye(H, [-0.065, 0.025, 0.14], { ...eo, side: -1 }); eye(H, [0.065, 0.025, 0.14], { ...eo, side: 1 });
  brow(H, [-0.065, 0.075, 0.16], 0.06, -0.55, mat('#26292e'), 0.02); brow(H, [0.065, 0.075, 0.16], 0.06, 0.55, mat('#26292e'), 0.02);
  add(H, new THREE.BoxGeometry(0.012, 0.11, 0.01), mat('#d8b8b8'), [-0.07, 0.03, 0.172], [1, 1, 1], [0, 0, -0.4]);
  // spiked pauldron on one shoulder, belt of trophies, ragged cape
  const iron = mat('#4a4f56', 0.4, 0.7);
  ball(r.chest, 1, iron, [-0.19, 0.15, 0], [0.11, 0.08, 0.12]);
  for (let i = 0; i < 3; i++) cone(r.chest, 0.02, 0.1, mat('#b8bec6', 0.3, 0.8), [-0.2 - i * 0.02, 0.22, -0.05 + i * 0.05], [0, 0, 0.5], 6);
  tube(r.chest, [[-0.17, 0.15, 0.08], [0, 0.0, 0.14], [0.16, -0.18, 0.1]], 0.016, mat('#2a1a10'));
  const cape = new THREE.PlaneGeometry(0.4, 0.55, 6, 6);
  const cp = cape.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i); cp.setZ(i, -0.15 * x * x - (0.27 - y) * 0.15); if (y < -0.2) cp.setY(i, y + Math.sin(x * 40) * 0.03); }
  cape.computeVertexNormals();
  add(r.chest, cape, new THREE.MeshStandardMaterial({ color: captain ? '#8a1e1e' : '#3a2e2a', roughness: 0.9, side: THREE.DoubleSide }), [0, -0.12, -0.15], [1, 1, 1], [0.25, 0, 0]);
  if (captain) {
    ball(H, 0.17, mat('#7a828c', 0.35, 0.8), [0, 0.04, -0.01], [1.02, 0.7, 1.02]);
    tube(H, [[0, 0.16, 0.05], [0, 0.26, -0.05], [0, 0.22, -0.2]], 0.03, mat('#c0302a'));
  }
  tailBushy(r, b, b.fur, b.furDark, 0.4, true);
  axe(r.handR);
  r.armR.rotation.set(-0.5, 0, 0.25); r.armL.rotation.set(0.4, 0, -0.35);
  gearUp(r, b, gear, 'animal');
  return r;
}

function boar(gear: Gear): Rig {
  const b: Build = { legLen: 0.3, legR: 0.085, stance: 0.14, torso: [0.3, 0.3, 0.26], armLen: 0.36, armR: 0.07, shoulder: 0, headR: 0.2, neck: -0.05, hunch: 0.3, belly: true, muscle: true,
    fur: '#5a3e2b', furDark: '#2a1c12', belly2: '#7d5a40', footColor: '#1a120c' };
  const r = rig('boar', b);
  const H = r.head, fur = mat(b.fur);
  ball(H, 0.19, fur, [0, 0, 0], [1.05, 0.9, 1.05]);
  ball(H, 0.1, mat('#8a5a4e', 0.6), [0, -0.05, 0.19], [0.95, 0.8, 0.7]);
  for (const s of [-1, 1]) {
    ball(H, 0.02, mat('#2a1010'), [s * 0.035, -0.05, 0.255], [1, 1.3, 0.4]);
    const tusk = new THREE.TorusGeometry(0.07, 0.018, 6, 12, Math.PI * 0.6);
    add(H, tusk, mat('#fff6dc', 0.4), [s * 0.08, -0.07, 0.17], [1, 1, 1], [0, s * 0.3, s > 0 ? -0.3 : Math.PI + 0.3]);
    cone(H, 0.05, 0.12, fur, [s * 0.15, 0.15, 0.0], [0, 0, -s * 0.6], 6);
  }
  const eo = { r: 0.03, iris: '#ff3a2a', mood: 'angry' as Mood, lid: b.fur, glow: true };
  eye(H, [-0.075, 0.05, 0.15], { ...eo, side: -1 }); eye(H, [0.075, 0.05, 0.15], { ...eo, side: 1 });
  brow(H, [-0.075, 0.095, 0.17], 0.06, -0.6, mat('#1a120c'), 0.025); brow(H, [0.075, 0.095, 0.17], 0.06, 0.6, mat('#1a120c'), 0.025);
  for (let i = 0; i < 6; i++) cone(H, 0.035, 0.14, mat('#1a120c'), [0, 0.16 - i * 0.015, 0.06 - i * 0.06], [-0.4 - i * 0.18, 0, 0], 6); // mohawk spikes
  // iron helmet with horns, chain belt, spiked club
  const iron = mat('#4a4f56', 0.4, 0.7);
  ball(H, 0.195, iron, [0, 0.06, -0.01], [1.06, 0.6, 1.06]);
  for (const s of [-1, 1]) cone(H, 0.03, 0.15, mat('#e6dcc4', 0.5), [s * 0.17, 0.12, 0.02], [0, 0, -s * 1.0], 8);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; add(r.torso, new THREE.TorusGeometry(0.025, 0.008, 6, 10), iron, [Math.cos(a) * 0.27, 0.12, Math.sin(a) * 0.24], [1, 1, 1], [0, a, Math.PI / 2]); }
  for (const s of [-1, 1]) { ball(r.chest, 1, iron, [s * 0.3, 0.17, 0], [0.12, 0.09, 0.14]); cone(r.chest, 0.025, 0.11, mat('#b8bec6', 0.3, 0.8), [s * 0.33, 0.26, 0], [0, 0, -s * 0.3], 6); }
  club(r.handR);
  r.armR.rotation.set(-0.3, 0, 0.3);
  tailLong(r, b, b.furDark, [[0, 0, 0], [0, 0.02, -0.06], [0.03, 0.06, -0.08], [0.0, 0.08, -0.05]], 0.012);
  gearUp(r, b, gear, 'animal');
  return r;
}

const JOINTS = ['root', 'hips', 'torso', 'chest', 'head', 'armL', 'armR', 'legL', 'legR', 'tail'] as const;
type Joint = typeof JOINTS[number];
function captureBase(r: Rig): Rig {
  const base: Partial<Record<Joint, { r: THREE.Euler; p: THREE.Vector3; s: THREE.Vector3 }>> = {};
  for (const j of JOINTS) { const o = (r as any)[j] as THREE.Object3D | undefined; if (o) base[j] = { r: o.rotation.clone(), p: o.position.clone(), s: o.scale.clone() }; }
  (r as any).base = base;
  return r;
}
function resetPose(r: Rig) {
  const base = (r as any).base as Record<Joint, { r: THREE.Euler; p: THREE.Vector3; s: THREE.Vector3 }>;
  for (const j of JOINTS) { const o = (r as any)[j] as THREE.Object3D | undefined; const bj = base[j]; if (o && bj) { o.rotation.copy(bj.r); o.position.copy(bj.p); o.scale.copy(bj.s); } }
}
/** Bake a group that never moves inside itself (an after-image) into one mesh. */
function flatten(g: THREE.Group) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert();
  const meshes: THREE.Mesh[] = [];
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  if (!meshes.length) return;
  const geos = meshes.map((m) => {
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', m.geometry.getAttribute('position').clone());
    out.setAttribute('normal', m.geometry.getAttribute('normal').clone());
    if (m.geometry.index) out.setIndex(m.geometry.index.clone());
    return out.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)).toNonIndexed();
  });
  const merged = mergeGeometries(geos, false);
  if (!merged) return;
  const one = new THREE.Mesh(merged, meshes[0].material);
  for (const c of [...g.children]) g.remove(c);
  g.add(one);
}
/**
 * Join the plain parts that hang off the same joint and share a material into one mesh,
 * so a whole team costs a few hundred draw calls instead of a few thousand. Named groups
 * (weapon, shield, eye, tail...) stay as they are, so the rig still moves the same.
 */
export function compact(root: THREE.Object3D) {
  const parents: THREE.Object3D[] = [];
  root.traverse((o) => { if (!(o as THREE.Mesh).isMesh) parents.push(o); });
  for (const g of parents) {
    const buckets = new Map<string, THREE.Mesh[]>();
    for (const c of g.children) {
      const m = c as THREE.Mesh;
      if (!m.isMesh || m.name || m.children.length || Array.isArray(m.material) || !m.visible) continue;
      const key = `${(m.material as THREE.Material).uuid}|${m.geometry.index ? 1 : 0}|${m.castShadow ? 1 : 0}`;
      const list = buckets.get(key) ?? []; list.push(m); buckets.set(key, list);
    }
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const geos = list.map((m) => {
        m.updateMatrix();
        const src = m.geometry, out = new THREE.BufferGeometry();
        for (const a of ['position', 'normal', 'uv']) { const at = src.getAttribute(a); if (at) out.setAttribute(a, at.clone()); }
        if (src.index) out.setIndex(src.index.clone());
        return out.applyMatrix4(m.matrix);
      });
      if (geos.some((x) => !x.getAttribute('uv') || !x.getAttribute('normal'))) continue;
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      const one = new THREE.Mesh(merged, list[0].material);
      one.castShadow = list[0].castShadow; one.receiveShadow = true;
      for (const m of list) g.remove(m);
      g.add(one);
    }
  }
}
export const built = (f: (g: Gear) => Rig) => (g: Gear) => { const r = captureBase(f(g)); compact(r.root); return r; };
export { mat, glow, add, ball, group, limbDown, cone, tube, eye, brow, rig, tailBushy, tailLong, gearUp, sword, bow, staff, kunai, claws, axe, club };
export type { V3, Mood, Build };
export const CHARS: Record<string, (g: Gear) => Rig> = { hero: built(hero), bear: built(bear), macaque: built(macaque), wolf: built((g) => wolf(g)), fang: built((g) => wolf(g, true)), boar: built(boar) };

/** What a character is doing right now; the view fills this in from the battle. */
export interface Act {
  walk?: number; // walk cycle phase, while moving
  attack?: number; // 0..1 through a swing
  cast?: boolean; aim?: boolean; guard?: boolean; windup?: boolean;
  hurt?: number; // 0..1 after being hit
  ko?: boolean; // knocked out, lying down
  cheer?: boolean;
}

/** Pose a character for this frame: base pose, idle breathing, then whatever it is doing. */
export function animate(r: Rig, t: number, a: Act) {
  resetPose(r);
  const k = t + r.t0;
  if (a.ko) { r.root.rotation.x = -Math.PI / 2 + 0.15; r.root.position.y = 0.12; r.head.rotation.z = 0.3; r.chest.scale.setScalar(1 + Math.sin(k * 1.2) * 0.02); return; }
  r.chest.scale.multiplyScalar(1 + Math.sin(k * 2.4) * 0.018);
  r.head.rotation.z += Math.sin(k * 0.9) * 0.05;
  r.head.rotation.y += Math.sin(k * 0.6) * 0.12;
  if (r.tail) r.tail.rotation.y += Math.sin(k * 3) * 0.35;
  const sc = (r as any).scarf as THREE.Group | undefined;
  if (sc) { sc.rotation.y = Math.sin(k * 3.2) * 0.25; sc.rotation.x = Math.sin(k * 2.1) * 0.12 + (a.walk !== undefined ? -0.4 : 0); }
  r.root.position.y = Math.abs(Math.sin(k * 2.4)) * 0.008;
  if (r.fly) {
    const f = Math.sin(k * 7);
    r.root.position.y += 0.3 + Math.sin(k * 2) * 0.04;
    r.armL.rotation.z -= 0.5 + f * 0.45; r.armR.rotation.z += 0.5 + f * 0.45;
    r.legL.rotation.x += 0.5; r.legR.rotation.x += 0.4;
  }
  for (const o of r.spin ?? []) o.rotation.y = k * 1.6;
  for (const g of r.ghosts ?? []) {
    const ph = (k * 0.8 + (g.userData.side > 0 ? 0.5 : 0)) % 1;
    g.position.set(g.userData.side * (0.08 + ph * 0.25), 0, -0.05 - ph * 0.1);
    g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m && (o as THREE.Mesh).isMesh) m.opacity = 0.22 * (1 - ph); });
  }
  if (a.walk !== undefined) {
    const s = Math.sin(a.walk * Math.PI * 2);
    r.legL.rotation.x += s * 0.7; r.legR.rotation.x -= s * 0.7;
    r.armL.rotation.x -= s * 0.5; r.armR.rotation.x += s * 0.35;
    r.root.position.y += Math.abs(Math.cos(a.walk * Math.PI * 2)) * 0.05;
    r.torso.rotation.x += 0.12;
  }
  if (a.guard) { r.armL.rotation.x -= 0.9; r.armL.rotation.z += 0.5; r.torso.rotation.x += 0.1; r.legL.rotation.x += 0.3; r.legR.rotation.x -= 0.25; }
  if (a.windup) { r.armR.rotation.x += 0.9; r.torso.rotation.y += 0.35; r.torso.rotation.x -= 0.1; }
  if (a.aim) { r.armL.rotation.set(-1.45, 0.1, -0.1); r.armR.rotation.set(-1.3, -0.5, 0.2); r.torso.rotation.y += 0.25; }
  if (a.cast) { r.armL.rotation.set(-2.6, 0, -0.35); r.armR.rotation.set(-2.6, 0, 0.35); r.head.rotation.x -= 0.25; r.root.position.y += 0.06 + Math.sin(k * 8) * 0.015; }
  if (a.attack !== undefined) {
    const p = a.attack;
    const wind = p < 0.3 ? p / 0.3 : p < 0.5 ? 1 - ((p - 0.3) / 0.2) * 2 : -1 + (p - 0.5) / 0.5;
    r.armR.rotation.x -= wind * 1.5;
    r.armL.rotation.x += wind * 0.4;
    r.torso.rotation.y -= wind * 0.3;
    r.torso.rotation.x += Math.max(0, -wind) * 0.25;
  }
  if (a.hurt !== undefined) {
    const h = Math.sin(Math.min(1, a.hurt) * Math.PI);
    r.torso.rotation.x -= h * 0.35; r.head.rotation.x -= h * 0.3;
    r.armL.rotation.x -= h * 0.5; r.armR.rotation.x -= h * 0.5;
  }
  if (a.cheer) { r.armR.rotation.set(-2.8, 0, 0.2); r.root.position.y += Math.abs(Math.sin(k * 6)) * 0.08; }
}

