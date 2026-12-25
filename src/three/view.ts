/**
 * The 3D battle view. The battle scene keeps running its own logic and DOM (tiles, unit badges,
 * effects); this view draws the 3D board and characters behind them and mirrors what the DOM says:
 * where units stand, which way they face, and the classes the battle puts on them (swing, hit,
 * casting, ko and so on). Taps on the 3D board are passed on as clicks on the matching DOM tile.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Battle, Unit } from '../battle/logic';
import { buildBoard, fogColor, skyTexture } from './board';
import { animate, Gear, Rig, Act } from './chars';
import { MODELS } from './models';
import { onTap } from './taps';

export interface Look {
  /** Id of a 3D model, if there is one. */
  model?: string;
  gear?: Gear;
  /** Fallback: the 2D sprite, stood up as a card. */
  svg?: string;
  emoji: string;
  filter?: string;
}

export interface BattleView {
  project(fx: number, fy: number): { x: number; y: number; w: number; h: number };
  pt(u: Unit, lift: number, fwd: number, toward?: Unit): { x: number; y: number; s: number };
  tileBase(): number;
  sync(): void;
  focus(units: Unit[], zoom: number, ms: number): void;
  reset(ms: number): void;
  dispose(): void;
}

interface Opts {
  stage: HTMLElement;
  b: Battle;
  theme?: string;
  seed: number;
  tiles: HTMLElement[][];
  sprites: Map<number, HTMLElement>;
  look: (u: Unit) => Look;
  reduced: boolean;
  /** The 3D view stopped working mid-battle (its WebGL context was lost): show the classic board again. */
  lost?: () => void;
  /** Called when the camera moves, so the DOM badges can follow. */
  moved: () => void;
}

const TILE_PX = 64;

interface Entry {
  u: Unit; key: string; holder: THREE.Group; body: THREE.Object3D; rig?: Rig; card?: THREE.Mesh;
  height: number;
  from: THREE.Vector3; to: THREE.Vector3; moveT: number; tileKey: string;
  yaw: number; yawTo: number;
  attackT: number; hurtT: number; flashT: number; lungeX: number; lungeZ: number; lunge: THREE.Vector2;
  was: Set<string>; deadT: number;
  ring: THREE.Mesh;
}

function cardTexture(svg: string, filter?: string): Promise<THREE.Texture> {
  const el = new DOMParser().parseFromString(svg, 'text/html').querySelector('svg');
  return new Promise((res) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; res(t);
    if (!el) return;
    el.setAttribute('width', '256'); el.setAttribute('height', '256');
    el.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const img = new Image();
    img.onload = () => { const g = c.getContext('2d')!; if (filter) g.filter = filter; g.drawImage(img, 0, 0, 256, 256); t.needsUpdate = true; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(el));
  });
}
function emojiTexture(emoji: string): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!; g.font = '180px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emoji, 128, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createBattleView(o: Opts): BattleView | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null; // no WebGL: the caller falls back to the classic board
  }
  const { b, stage } = o;
  const canvas = renderer.domElement;
  canvas.className = 'board3d';
  stage.prepend(canvas);
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new THREE.Scene();
  scene.background = skyTexture(o.theme);
  scene.fog = new THREE.Fog(fogColor(o.theme), 22, 48);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const W = b.w, H = b.h, span = Math.max(W, H);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
  // Start looking from the west, a little south: both sides are seen three-quarter on.
  const homeDir = new THREE.Vector3(-0.95, 1.05, 0.62).normalize();
  const home = { pos: new THREE.Vector3(), target: new THREE.Vector3(0, 0.15, 0.15) };
  const fitDist = () => {
    const r = Math.hypot(W, H) / 2 + 0.4;
    const vf = (camera.fov * Math.PI) / 360, hf = Math.atan(Math.tan(vf) * camera.aspect);
    return (r / Math.sin(Math.min(vf * 1.25, hf))) * 0.82;
  };
  home.pos.copy(home.target).addScaledVector(homeDir, fitDist());
  camera.position.copy(home.pos);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(home.target);
  controls.enableDamping = true; controls.dampingFactor = 0.12;
  controls.minPolarAngle = 0.45; controls.maxPolarAngle = 1.2;
  controls.minDistance = span * 0.6; controls.maxDistance = span * 3; controls.enablePan = false;
  controls.rotateSpeed = 0.7;

  scene.add(new THREE.HemisphereLight('#cfe8ff', '#5a4a2a', 0.8));
  const sun = new THREE.DirectionalLight('#fff1d6', 2.6);
  sun.position.set(-6, 12, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sh = span * 0.75 + 1;
  Object.assign(sun.shadow.camera, { left: -sh, right: sh, top: sh, bottom: -sh, near: 1, far: 40 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#a8d0ff', 1.2); rim.position.set(5, 4, -7); scene.add(rim);

  const board = buildBoard(b.map, b.hts ?? b.map.map((r) => [...r].map(() => 0)), o.theme, o.seed);
  scene.add(board.group);
  const { topY, tx, tz } = board;

  // tile marks: where you can move, what you can hit, which friend you can help, who is acting,
  // where a tapped enemy could reach, and what is under the pointer
  const markGeo = new THREE.PlaneGeometry(0.9, 0.9);
  // (not tone-mapped, so the colours stay the bright blue / red / green the game talks about)
  const markMat = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
  const markMats = {
    move: markMat('#3fb0ff', 0.55),
    target: markMat('#ff4a3a', 0.6),
    help: markMat('#3dff7a', 0.75),
    active: markMat('#ffd84a', 0.55),
    danger: markMat('#ff3a2a', 0.9),
  };
  // the enemy's reach is a red frame, so it never looks like a red "you can hit this" square
  const frameGeo = new THREE.RingGeometry(0.34, 0.44, 4, 1, Math.PI / 4);
  /** Which mark a tile shows when it has several: what you can pick first, the enemy's reach last. */
  const MARK_ORDER = ['target', 'help', 'move', 'active', 'danger'] as const;
  const PICKABLE = /\b(move|target|help)\b/;
  const marks: THREE.Mesh[][] = [];
  for (let y = 0; y < H; y++) {
    marks.push([]);
    for (let x = 0; x < W; x++) {
      const m = new THREE.Mesh(markGeo, markMats.move);
      m.rotation.x = -Math.PI / 2; m.position.set(tx(x), topY(x, y) + 0.065, tz(y)); m.visible = false; m.renderOrder = 2;
      scene.add(m); marks[y].push(m);
    }
  }
  const hover = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.47, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }));
  hover.rotation.x = -Math.PI / 2; hover.visible = false; hover.renderOrder = 3; scene.add(hover);

  // ---------------- units ----------------
  const entries = new Map<number, Entry>();
  const ringGeo = new THREE.TorusGeometry(0.38, 0.03, 8, 32);
  const ringMat = { ally: new THREE.MeshBasicMaterial({ color: '#4aa8ff' }), enemy: new THREE.MeshBasicMaterial({ color: '#ff5a4a' }) };
  const flashMat = new THREE.MeshBasicMaterial({ color: '#ff8a7a' });
  const healMat = new THREE.MeshBasicMaterial({ color: '#9affb0' });
  const cardGeo = new THREE.PlaneGeometry(1.25, 1.25);
  const ground = (u: Unit) => new THREE.Vector3(tx(u.x), topY(u.x, u.y), tz(u.y));
  const yawOf = (u: Unit) => (u.fx || u.fy ? Math.atan2(u.fx ?? 0, u.fy ?? 0) : u.team === 'ally' ? Math.PI / 2 : -Math.PI / 2);

  const makeEntry = (u: Unit): Entry => {
    const look = o.look(u);
    const holder = new THREE.Group();
    let body: THREE.Object3D, rig: Rig | undefined, card: THREE.Mesh | undefined, height = 1.2;
    if (look.model && MODELS[look.model]) {
      // a colour form (Silver Fox...) tints the model the way it tints the flat sprite
      rig = MODELS[look.model]({ ...(look.gear ?? {}), tint: look.filter });
      // flyers hover above their rest pose, so their tap target reaches that high too
      body = rig.root; height = new THREE.Box3().setFromObject(rig.root).getSize(new THREE.Vector3()).y + (rig.fly ? 0.35 : 0);
    } else {
      const m = new THREE.MeshBasicMaterial({ transparent: false, alphaTest: 0.5, side: THREE.DoubleSide, color: '#f2f2f2' });
      card = new THREE.Mesh(cardGeo, m);
      card.position.y = 0.56;
      card.castShadow = true;
      const setTex = (t: THREE.Texture) => { m.map = t; m.needsUpdate = true; card!.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 }); };
      if (look.svg) cardTexture(look.svg, look.filter).then(setTex); else setTex(emojiTexture(look.emoji));
      body = new THREE.Group(); body.add(card);
    }
    holder.add(body);
    const p = ground(u);
    holder.position.copy(p);
    const yaw = yawOf(u);
    if (rig) holder.rotation.y = yaw;
    scene.add(holder);
    const ring = new THREE.Mesh(ringGeo, ringMat[u.team]);
    ring.rotation.x = -Math.PI / 2; ring.position.copy(p).add(new THREE.Vector3(0, 0.05, 0)); scene.add(ring);
    // a fat invisible cylinder so the unit is easy to tap
    const proxy = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, height, 8), new THREE.MeshBasicMaterial({ visible: false }));
    proxy.position.y = height / 2; proxy.userData.uid = u.uid; holder.add(proxy); unitProxies.push(proxy);
    return { u, key: `${u.def.id}`, holder, body, rig, card, height, from: p.clone(), to: p.clone(), moveT: 1, tileKey: `${u.x},${u.y}`, yaw, yawTo: yaw,
      attackT: -1, hurtT: -1, flashT: -1, lungeX: 0, lungeZ: 0, lunge: new THREE.Vector2(), was: new Set(), deadT: -1, ring };
  };
  const unitProxies: THREE.Mesh[] = [];
  const removeEntry = (e: Entry) => {
    scene.remove(e.holder, e.ring);
    const i = unitProxies.findIndex((p) => p.userData.uid === e.u.uid); if (i >= 0) unitProxies.splice(i, 1);
    entries.delete(e.u.uid);
  };

  const sync = () => {
    for (const u of b.units) {
      let e = entries.get(u.uid);
      if (e && e.key !== u.def.id) { removeEntry(e); e = undefined; } // boss changed form
      if (!e) { e = makeEntry(u); entries.set(u.uid, e); }
      const k = `${u.x},${u.y}`;
      if (k !== e.tileKey) {
        e.from.copy(e.holder.position); e.to.copy(ground(u)); e.moveT = 0; e.tileKey = k;
        e.ring.position.copy(e.to).add(new THREE.Vector3(0, 0.05, 0));
        const dx = e.to.x - e.from.x, dz = e.to.z - e.from.z;
        if (dx || dz) e.yawTo = Math.atan2(dx, dz);
      }
    }
  };

  // ---------------- input ----------------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const tileAt = (ev: PointerEvent): { x: number; y: number } | null => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hitU = ray.intersectObjects(unitProxies, false)[0];
    if (hitU) { const u = b.units.find((v) => v.uid === hitU.object.userData.uid && v.hp > 0); if (u) return { x: u.x, y: u.y }; }
    const hitT = ray.intersectObjects(board.pick, false)[0];
    return hitT ? (hitT.object.userData as { x: number; y: number }) : null;
  };
  // a tap picks a tile; drags, pinches and two-finger turns only move the camera
  onTap(canvas, (ev) => {
    const t = tileAt(ev);
    if (t) o.tiles[t.y][t.x].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerType !== 'mouse') return;
    const t = tileAt(ev);
    hover.visible = !!t && PICKABLE.test(o.tiles[t.y][t.x].className);
    if (t) hover.position.set(tx(t.x), topY(t.x, t.y) + 0.07, tz(t.y));
    canvas.style.cursor = hover.visible ? 'pointer' : '';
  });

  // ---------------- camera moves ----------------
  let glide: { t0: number; ms: number; fromT: THREE.Vector3; toT: THREE.Vector3; fromD: number; toD: number } | null = null;
  const dist = () => camera.position.distanceTo(controls.target);
  let homeDist = home.pos.distanceTo(home.target);
  const glideTo = (target: THREE.Vector3, d: number, ms: number) => {
    glide = { t0: performance.now(), ms: Math.max(1, ms), fromT: controls.target.clone(), toT: target, fromD: dist(), toD: d };
  };

  // ---------------- per-frame ----------------
  const size = { w: 0, h: 0, seen: false };
  const resize = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h || (w === size.w && h === size.h)) return;
    size.w = w; size.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const fresh = !glide && camera.position.distanceTo(home.pos) < 0.01;
    home.pos.copy(home.target).addScaledVector(homeDir, fitDist()); homeDist = home.pos.distanceTo(home.target);
    if (fresh || !size.seen) { camera.position.copy(home.pos); controls.target.copy(home.target); size.seen = true; }
    o.moved();
  };
  const ro = new ResizeObserver(resize); ro.observe(stage);
  const lastCam = new THREE.Matrix4();
  const clock = new THREE.Clock();
  let disposed = false;
  // If the graphics card drops this canvas mid-battle, hand the fight back to the classic board
  // rather than leave a blank picture over a battle that is waiting for a tap.
  canvas.addEventListener('webglcontextlost', () => { if (!disposed) o.lost?.(); });

  const has = (el: HTMLElement | undefined, c: string) => !!el && el.classList.contains(c);
  const num = (el: HTMLElement, v: string) => parseFloat(el.style.getPropertyValue(v)) || 0;

  const frame = () => {
    if (!canvas.isConnected) { api.dispose(); return; }
    resize();
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    if (glide) {
      const k = Math.min(1, (performance.now() - glide.t0) / glide.ms), e = 1 - Math.pow(1 - k, 3);
      const off = camera.position.clone().sub(controls.target).normalize();
      controls.target.lerpVectors(glide.fromT, glide.toT, e);
      camera.position.copy(controls.target).addScaledVector(off, glide.fromD + (glide.toD - glide.fromD) * e);
      if (k >= 1) glide = null;
    }
    controls.update();
    if (!o.reduced) board.tick(t);

    // tile marks follow the DOM tiles' classes (they pulse gently, or hold still for reduced motion)
    const pulse = o.reduced ? 0 : Math.sin(t * 4) * 0.12;
    markMats.move.opacity = markMats.active.opacity = 0.5 + pulse;
    markMats.target.opacity = 0.55 + pulse; markMats.help.opacity = 0.72 + pulse;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const cl = o.tiles[y][x].classList, m = marks[y][x];
      const kind = MARK_ORDER.find((k) => cl.contains(k));
      m.visible = !!kind;
      if (kind) { m.material = markMats[kind]; m.geometry = kind === 'danger' ? frameGeo : markGeo; }
    }

    const camYaw = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    for (const e of entries.values()) {
      const el = o.sprites.get(e.u.uid);
      const now = new Set<string>();
      for (const c of ['lunge', 'swing', 'hit', 'healed', 'casting', 'aiming', 'windup', 'vanish', 'ko', 'dead', 'guarding', 'stunned', 'recoil']) if (has(el, c)) now.add(c);
      const rising = (c: string) => now.has(c) && !e.was.has(c);
      if (rising('swing') || (rising('lunge') && !now.has('windup') && !now.has('aiming'))) e.attackT = 0;
      if (rising('hit')) { e.hurtT = 0; e.flashT = 0; e.lunge.set(num(el!, '--kx'), num(el!, '--ky')); }
      if (rising('healed')) e.flashT = 0;
      const healing = now.has('healed');
      e.was = now;

      // walking from tile to tile (a jump straight there for reduced motion)
      if (e.moveT < 1) {
        e.moveT = o.reduced ? 1 : Math.min(1, e.moveT + dt / 0.42);
        const k = e.moveT, hop = Math.sin(k * Math.PI) * (0.08 + Math.max(0, e.to.y - e.from.y) * 0.6);
        e.holder.position.lerpVectors(e.from, e.to, k); e.holder.position.y += hop;
      } else e.holder.position.copy(e.to);
      // lunges toward a target / knock-back from a hit, read from the DOM's offsets
      const shove = !o.reduced;
      const lx = !shove ? 0 : now.has('lunge') ? num(el!, '--lx') : now.has('hit') ? num(el!, '--kx') : 0;
      const ly = !shove ? 0 : now.has('lunge') ? num(el!, '--ly') : now.has('hit') ? num(el!, '--ky') : 0;
      e.lungeX += (lx - e.lungeX) * Math.min(1, dt * 14); e.lungeZ += (ly - e.lungeZ) * Math.min(1, dt * 14);
      e.holder.position.x += e.lungeX; e.holder.position.z += e.lungeZ;
      if (now.has('lunge') && (lx || ly)) e.yawTo = Math.atan2(Math.sign(lx) * (now.has('windup') ? -1 : 1), Math.sign(ly) * (now.has('windup') ? -1 : 1));
      else if (e.moveT >= 1) e.yawTo = yawOf(e.u);
      let dy = e.yawTo - e.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      e.yaw += o.reduced ? dy : dy * Math.min(1, dt * 10);

      const vanish = now.has('vanish');
      const dead = now.has('dead');
      if (dead && e.deadT < 0) e.deadT = 0;
      if (!dead) e.deadT = -1;
      if (e.deadT >= 0) e.deadT += o.reduced ? 1 : dt;
      const sink = e.deadT >= 0 ? Math.min(1, e.deadT / 0.6) : 0;
      e.holder.visible = !vanish && sink < 1;
      e.ring.visible = e.holder.visible && !now.has('ko');
      e.holder.scale.setScalar(1 - sink * 0.6);

      if (e.attackT >= 0) { e.attackT += dt / 0.5; if (e.attackT > 1) e.attackT = -1; }
      if (e.hurtT >= 0) { e.hurtT += dt / 0.4; if (e.hurtT > 1) e.hurtT = -1; }
      if (e.flashT >= 0) { e.flashT += dt / 0.25; if (e.flashT > 1) e.flashT = -1; }

      if (e.rig) {
        e.holder.rotation.y = e.yaw;
        const act: Act = {
          walk: e.moveT < 1 ? e.moveT * 1.5 : undefined,
          attack: e.attackT >= 0 && !o.reduced ? e.attackT : undefined,
          hurt: e.hurtT >= 0 && !o.reduced ? e.hurtT : undefined,
          cast: now.has('casting'), aim: now.has('aiming'), windup: now.has('windup'), guard: now.has('guarding'),
          ko: now.has('ko') || (dead && sink > 0),
        };
        animate(e.rig, o.reduced ? 0 : t, act);
        // hit / heal flash: a quick blink, or one steady tint for reduced motion
        const flash = e.flashT >= 0 && (o.reduced || Math.floor(e.flashT * 6) % 2 === 0);
        e.rig.root.traverse((m) => {
          const mesh = m as THREE.Mesh; if (!mesh.isMesh || mesh.userData.ghost) return;
          if (mesh.userData.mat === undefined) mesh.userData.mat = mesh.material;
          mesh.material = flash ? (healing ? healMat : flashMat) : mesh.userData.mat;
        });
      } else if (e.card) {
        e.holder.rotation.y = camYaw;
        const side = Math.sin(e.yaw - camYaw) < -0.05 ? -1 : Math.sin(e.yaw - camYaw) > 0.05 ? 1 : (e.card.scale.x < 0 ? -1 : 1);
        e.card.scale.x = side;
        const bob = o.reduced ? 0 : Math.abs(Math.sin(t * 2.2 + e.u.uid)) * 0.04;
        const att = e.attackT >= 0 && !o.reduced ? Math.sin(e.attackT * Math.PI) : 0;
        e.card.position.y = 0.56 + bob + (now.has('casting') ? 0.08 : 0);
        e.card.rotation.z = now.has('ko') ? Math.PI / 2 * -side : -att * 0.25 * side;
        if (now.has('ko')) e.card.position.y = 0.2;
        (e.card.material as THREE.MeshBasicMaterial).color.set(e.flashT >= 0 && (o.reduced || Math.floor(e.flashT * 6) % 2 === 0) ? (healing ? '#9affb0' : '#ff8a7a') : '#f2f2f2');
      }
    }

    renderer.render(scene, camera);
    if (!lastCam.equals(camera.matrixWorld)) { lastCam.copy(camera.matrixWorld); o.moved(); }
  };

  const toScreen = (v: THREE.Vector3) => {
    const p = v.clone().project(camera);
    return { x: (p.x * 0.5 + 0.5) * size.w, y: (-p.y * 0.5 + 0.5) * size.h };
  };
  const at = (fx: number, fy: number) => {
    const cx = Math.max(0, Math.min(W - 1, fx)), cy = Math.max(0, Math.min(H - 1, fy));
    return new THREE.Vector3(tx(cx), topY(Math.round(cx), Math.round(cy)), tz(cy));
  };

  const api: BattleView = {
    project(fx, fy) {
      camera.updateMatrixWorld();
      const c = at(fx, fy), p = toScreen(c);
      const a = toScreen(c.clone().add(new THREE.Vector3(-0.5, 0, 0))), bb = toScreen(c.clone().add(new THREE.Vector3(0.5, 0, 0)));
      const n = toScreen(c.clone().add(new THREE.Vector3(0, 0, -0.5))), s = toScreen(c.clone().add(new THREE.Vector3(0, 0, 0.5)));
      return { x: p.x, y: p.y, w: Math.max(8, Math.hypot(bb.x - a.x, bb.y - a.y)), h: Math.max(6, Math.hypot(s.x - n.x, s.y - n.y)) };
    },
    pt(u, lift, fwd, toward) {
      camera.updateMatrixWorld();
      const e = entries.get(u.uid);
      const base = e ? e.to.clone() : at(u.x, u.y);
      const hgt = e?.height ?? 1.2;
      base.y += lift * hgt * 0.9 + 0.05;
      if (fwd && toward) { const d = new THREE.Vector3(toward.x - u.x, 0, toward.y - u.y).normalize(); base.addScaledVector(d, fwd * 0.6); }
      else if (fwd) { base.x += Math.sin(e?.yaw ?? 0) * fwd * 0.6; base.z += Math.cos(e?.yaw ?? 0) * fwd * 0.6; }
      const p = toScreen(base);
      return { x: p.x, y: p.y, s: api.project(u.x, u.y).w / TILE_PX };
    },
    tileBase: () => TILE_PX,
    sync,
    focus(units, zoom, ms) {
      if (!units.length) return;
      const c = new THREE.Vector3();
      for (const u of units) c.add(at(u.x, u.y));
      c.divideScalar(units.length); c.y = Math.max(0.2, c.y);
      glideTo(c, Math.max(controls.minDistance, homeDist / Math.max(1, zoom)), ms);
    },
    reset(ms) { glideTo(home.target.clone(), homeDist, ms); },
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      ro.disconnect(); controls.dispose();
      scene.traverse((m) => { const mesh = m as THREE.Mesh; if (mesh.geometry) mesh.geometry.dispose(); });
      pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
      canvas.remove();
    },
  };
  sync();
  resize();
  renderer.setAnimationLoop(frame);
  if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) (window as any).__wa3d = { api, canvas };
  return api;
}
