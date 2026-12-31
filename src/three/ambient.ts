/**
 * Everything on the 3D world map that lives or moves on its own: the sky with its sun, moon, stars
 * and clouds, daylight, rain, snow and lightning, birds, butterflies, fish, chimney smoke,
 * drifting leaves and fireflies.
 */
import * as THREE from 'three';
import { goldenAt, nightAt, Sky } from '../data/weather';
import type { Look } from './board';
import { U } from './nature';

// ------------------------------------------------------------------ the sky and daylight
const SKY_FRAG = /* glsl */`
varying vec3 vDir; uniform vec3 top, low, sunC; uniform vec3 sunDir, moonDir; uniform float night, cloud, uTime;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return n(p) * .5 + n(p * 2.1 + 3.) * .27 + n(p * 4.3 + 9.) * .15 + n(p * 9.) * .08; }
void main() {
  vec3 d = normalize(vDir); float up = max(d.y, 0.);
  vec3 c = mix(low, top, smoothstep(.0, .32, up));
  float s = max(dot(d, sunDir), 0.);
  c += sunC * (pow(s, 6.) * .28 + pow(s, 60.) * .4) * (1. - cloud * .7) * smoothstep(0., .1, up);
  c = mix(c, vec3(1., .97, .86), smoothstep(.9985, .9992, s) * (1. - cloud * .8));
  float mo = dot(d, moonDir);
  c = mix(c, vec3(.93, .95, 1.), smoothstep(.9988, .9992, mo) * night * (1. - cloud * .7));
  c += vec3(.4, .5, .8) * pow(max(mo, 0.), 80.) * .35 * night * smoothstep(0., .1, up);
  vec2 g = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1., 1.))) * 30.; vec2 q = floor(g); float r = h(q);
  c += step(.93, r) * smoothstep(.22, .0, length(fract(g) - .5)) * night * (1. - cloud) * smoothstep(.02, .2, up) * (.6 + .4 * sin(uTime * 2. + r * 90.));
  float k = fbm(d.xz / (up + .16) * 1.1 + vec2(uTime * .012, 0.));
  float amt = smoothstep(.72 - cloud * .42, .92 - cloud * .3, k) * smoothstep(.0, .05, up);
  vec3 cc = mix(mix(vec3(1.), vec3(.55, .58, .64), cloud * .8), vec3(.1, .13, .22), night * .9) + sunC * .25 * (1. - cloud);
  gl_FragColor = vec4(mix(c, cc, amt * .85), 1.);
  #include <colorspace_fragment>
}`;

const C = (s: string) => new THREE.Color(s);
const NIGHT_TOP = C('#0b1638'), NIGHT_LOW = C('#2b4274'), GOLD_TOP = C('#5a6ab4'), GOLD_LOW = C('#ffb46a'), GREY_TOP = C('#7a8794'), GREY_LOW = C('#aab4bb'), RAINY = C('#76838f'), MIST = C('#dfe6e8');
const SUN_DAY = C('#fff1d6'), SUN_GOLD = C('#ff9a4a'), MOON = C('#9ab8ff');

/** Sky dome, sun or moon, and fill light, all driven by the hour and the weather. */
export function createDaylight(scene: THREE.Scene, look: Look, fogDay: string) {
  const u = {
    top: { value: C(look.sky[0]) }, low: { value: C(fogDay) }, sunC: { value: C('#ffffff') }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, moonDir: { value: new THREE.Vector3(0.3, 0.16, -1).normalize() },
    night: { value: 0 }, cloud: { value: 0 }, uTime: U.uTime,
  };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 24), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: SKY_FRAG,
  }));
  dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
  const fog = new THREE.Fog(fogDay, 20, 75); scene.fog = fog;
  const hemi = new THREE.HemisphereLight('#cfe8ff', '#5a4a2a', 0.85); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.5);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight('#a8d0ff', 1); rim.position.set(6, 5, -8); scene.add(rim);
  const dayTop = C(look.sky[0]), dayLow = C(fogDay).lerp(C(look.sky[1]), 0.55), a = new THREE.Color(), b = new THREE.Color();
  const hemiDay = C('#cfe8ff'), hemiNight = C('#6f8fe0'), gndDay = C('#5a4a2a'), gndNight = C('#26304e');
  return {
    sun,
    /** `flash` is lightning, 0 to 1. Returns how dark the night is, 0 to 1. */
    set(hour: number, sky: Sky, target: THREE.Vector3, cam: THREE.Vector3, flash: number): number {
      const night = nightAt(hour), gold = goldenAt(hour) * (1 - sky.cloud * 0.55), grey = Math.max(0, (sky.cloud - 0.55) / 0.45) * (1 - night);
      a.copy(dayTop).lerp(GOLD_TOP, gold).lerp(GREY_TOP, grey * 0.85).lerp(NIGHT_TOP, night);
      b.copy(dayLow).lerp(GOLD_LOW, gold * 0.9).lerp(GREY_LOW, grey * 0.8).lerp(RAINY, sky.rain * 0.7).lerp(NIGHT_LOW, night).lerp(MIST, sky.mist * 0.55 * (1 - sky.rain) * (1 - night * 0.85));
      a.addScalar(flash * 0.25); b.addScalar(flash * 0.3);
      u.top.value.copy(a); u.low.value.copy(b); u.night.value = night; u.cloud.value = sky.cloud;
      u.sunC.value.copy(SUN_DAY).lerp(SUN_GOLD, gold).multiplyScalar(1 - night);
      // the sun rises on the right and sets on the left, always over the far horizon where you can see it
      const day = (hour - 6) / 13.2, up = Math.sin(Math.max(-0.2, Math.min(1.2, day)) * Math.PI);
      u.sunDir.value.set(Math.cos(day * Math.PI) * 0.75, up * 0.9 + 0.03, -1).normalize();
      fog.color.copy(b); fog.near = 20 - sky.mist * 14; fog.far = 75 - sky.mist * 37 - sky.snow * 12;
      U.uSky.value.copy(b).lerp(a, 0.4);
      const low = Math.max(gold, 0);
      sun.color.copy(SUN_DAY).lerp(SUN_GOLD, low * 0.85).lerp(MOON, night);
      sun.intensity = (2.6 * (1 - night) + 0.85 * night) * (1 - grey * 0.62) * (1 - sky.rain * 0.35) + flash * 2.5;
      // light comes from the south side so faces are lit; low in the morning and evening for long shadows
      const x = night > 0.5 ? 5 : (day < 0.5 ? 1 : -1) * (5 + 6 * Math.abs(Math.cos(day * Math.PI))), y = night > 0.5 ? 13 : 5 + 7 * Math.max(0, up);
      sun.position.set(target.x + x, y, target.z + 4); sun.target.position.copy(target);
      hemi.color.copy(hemiDay).lerp(hemiNight, night); hemi.groundColor.copy(gndDay).lerp(gndNight, night);
      hemi.intensity = 0.8 - night * 0.2 + grey * 0.25 - sky.rain * 0.4 * (1 - night) + flash * 0.8;
      rim.intensity = 1 - 0.55 * night;
      scene.environmentIntensity = 0.35 - 0.2 * night;
      U.uShade.value = (0.12 + sky.cloud * 0.35) * (1 - night) * (1 - grey * 0.7);
      dome.position.copy(cam);
      return night;
    },
  };
}

// ------------------------------------------------------------------ small living things
export interface Spots {
  /** Middle of flower meadows, open water, chimneys and lamps, in world units. */
  flowers: THREE.Vector3[]; water: THREE.Vector3[]; chimneys: THREE.Vector3[]; lamps: THREE.Vector3[]; grass: THREE.Vector3[];
}
const COLORS: Record<string, { wing: string[]; bird: string; fish: string; fall: string[] }> = {
  ironhold: { wing: ['#ffd84a', '#ff9a3a', '#ffffff'], bird: '#3a3a4a', fish: '#e8a03a', fall: ['#e8a03a', '#c4553a', '#8fbf4a'] },
  isles: { wing: ['#ffb3d1', '#9fd8ff', '#ffd84a'], bird: '#f6f6f6', fish: '#ff7a3a', fall: ['#ffc4da', '#ffb0cc', '#fff0f6'] },
  aurelia: { wing: ['#ffcf3a', '#ffffff', '#ff8a3a'], bird: '#4a3a30', fish: '#c0c8d0', fall: ['#d8c060', '#a8b050', '#e8a050'] },
  olympos: { wing: ['#7fb7ff', '#ffffff', '#ffd84a'], bird: '#ffffff', fish: '#9ab8d0', fall: ['#a8c080', '#ffffff', '#ffb8d0'] },
};
const wingGeo = (side: number, w: number, l: number) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -l * 0.3, side * w, 0, -l * 0.1, side * w * 0.8, 0, l * 0.45, 0, 0, -l * 0.3, side * w * 0.8, 0, l * 0.45, 0, 0, l * 0.3], 3));
  g.computeVertexNormals(); return g;
};
function flyer(color: string, w: number, l: number, body: string) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8 });
  const L = new THREE.Mesh(wingGeo(-1, w, l), m), R = new THREE.Mesh(wingGeo(1, w, l), m);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshStandardMaterial({ color: body, roughness: 0.8 })); b.scale.set(l * 0.22, l * 0.22, l);
  for (const o of [L, R, b]) o.castShadow = true;
  g.add(L, R, b);
  return { g, flap: (a: number) => { L.rotation.z = -a; R.rotation.z = a; } };
}
const softDot = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ffffff90'); g.addColorStop(1, '#ffffff00');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

/** Drops, flakes or leaves in a box that follows the camera; each one wraps round when it leaves. */
function falling(n: number, w: number, h: number, vertex: string, fragment: string, extra: Record<string, THREE.IUniform> = {}, blending: THREE.Blending = THREE.NormalBlending) {
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(w, h);
  g.index = p.index; g.setAttribute('position', p.getAttribute('position')); g.setAttribute('uv', p.getAttribute('uv'));
  const seed = new Float32Array(n * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
  const uniforms = { uTime: U.uTime, uWind: U.uWind, amount: { value: 0 }, light: { value: new THREE.Color('#fff') }, mid: { value: new THREE.Vector3() }, ...extra };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending,
    vertexShader: `attribute vec4 seed; uniform float uTime, uWind, amount; uniform vec3 mid; uniform sampler2D uDepth; uniform vec2 uSize; varying vec2 vUv; varying vec4 vSeed;
      const vec3 BOX = vec3(24., 9., 20.);
      vec3 around(vec3 p) { vec3 lo = mid - vec3(12., 0., 13.); return lo + mod(p - lo, BOX); }
      void main() { vUv = uv; vSeed = seed; ${vertex} if (seed.w > amount || gl_Position.w < 2.6) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `uniform vec3 light; uniform float uTime; varying vec2 vUv; varying vec4 vSeed; ${fragment}`,
  }));
  m.frustumCulled = false;
  return { m, uniforms };
}

export function createLife(scene: THREE.Scene, land: string, spots: Spots, land3: { tex: THREE.Texture; size: THREE.Vector2 }) {
  const K = COLORS[land] ?? COLORS.ironhold, R = Math.random;
  const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
  const root = new THREE.Group(); scene.add(root);

  // birds: flocks that cross the land in a loose V, wings beating and then gliding
  const flocks = Array.from({ length: 3 }, (_, i) => {
    const birds = Array.from({ length: 4 + i }, (_, k) => {
      const f = flyer(K.bird, 0.3, 0.2, K.bird), side = k % 2 ? 1 : -1, row = Math.ceil(k / 2);
      f.g.position.set(side * row * 0.42, R() * 0.15, row * 0.4); return { ...f, ph: R() * 6 };
    });
    const g = new THREE.Group(); g.add(...birds.map((b) => b.g)); root.add(g);
    return { g, birds, from: new THREE.Vector3(), dir: new THREE.Vector3(), t: 99, wait: i * 7 + 2, len: 1 };
  });
  // butterflies near flowers
  const homes = spots.flowers.length ? spots.flowers : spots.grass;
  const flies = homes.length ? Array.from({ length: 16 }, () => ({ ...flyer(pick(K.wing), 0.085, 0.11, '#2b1d14'), home: pick(homes), ph: R() * 60, sp: 0.5 + R() * 0.5 })) : [];
  root.add(...flies.map((f) => f.g));
  // fish that jump, with a ring where they land
  const fishMat = new THREE.MeshStandardMaterial({ color: K.fish, roughness: 0.3, metalness: 0.2 });
  const fish = (spots.water.length ? [0, 1, 2, 3] : []).map((i) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), fishMat); body.scale.set(0.5, 0.8, 1.6);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.13, 4), fishMat); tail.position.z = -0.2; tail.rotation.x = Math.PI / 2; tail.scale.x = 0.3;
    g.add(body, tail); g.visible = false;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 28), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.visible = false;
    root.add(g, ring);
    return { g, ring, t: -1 - i * 2.2, at: new THREE.Vector3(), yaw: 0 };
  });
  // chimney smoke
  const dot = softDot();
  const smoke = spots.chimneys.slice(0, 10).flatMap((at) => Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: '#e8e8ea', transparent: true, depthWrite: false })); root.add(s);
    return { s, at, ph: i / 6 + at.x * 0.13 };
  }));
  // warm lamps by the houses, only lit at night
  const lamps = Array.from({ length: 5 }, (_, i) => {
    const l = new THREE.PointLight('#ffb45a', 0, 4.5, 1.6), at = spots.lamps[Math.floor((i * spots.lamps.length) / 5)];
    if (at) l.position.copy(at); scene.add(l); return l;
  });

  const rain = falling(2600, 0.012, 0.42, `
      vec3 p = around(vec3(seed.x * 24. + uTime * uWind * 1.6, -uTime * (11. + seed.z * 4.) + seed.y * 9., seed.z * 20.));
      vec4 v = viewMatrix * vec4(p + vec3(position.y * uWind * .14, position.y, 0.), 1.); v.x += position.x; gl_Position = projectionMatrix * v;`,
    'void main() { gl_FragColor = vec4(light * vec3(.82, .9, 1.), .6 * vUv.y); }');
  const snow = falling(2600, 0.075, 0.075, `
      vec3 p = around(vec3(seed.x * 24. + uTime * uWind * .7 + sin(uTime * .8 + seed.w * 40.) * .4, -uTime * (.7 + seed.z * .6) + seed.y * 9., seed.z * 20. + cos(uTime * .6 + seed.y * 30.) * .3));
      vec4 v = viewMatrix * vec4(p, 1.); v.xy += position.xy * (.5 + seed.y); gl_Position = projectionMatrix * v;`,
    'void main() { float a = smoothstep(.5, .15, length(vUv - .5)); gl_FragColor = vec4(light, a * .9); }');
  const leaves = falling(110, 0.1, 0.07, `
      float t = uTime * (.8 + seed.z) + seed.w * 50.; float a = sin(t * 1.4) * 1.4, b = t * .9;
      vec3 q = vec3(position.x * cos(b) - position.y * sin(a) * sin(b), position.y * cos(a), position.x * sin(b) + position.y * sin(a) * cos(b));
      vec3 p = around(vec3(seed.x * 24. + uTime * uWind * 1.1 + sin(t) * .3, -uTime * (.35 + seed.z * .3) + seed.y * 9., seed.z * 20. + uTime * uWind * .3));
      gl_Position = projectionMatrix * viewMatrix * vec4(p + q, 1.);`,
    `uniform vec3 c0, c1, c2; void main() { vec2 d = (vUv - .5) * 2.; if (d.x * d.x + d.y * d.y * (1.2 + d.x) > .9) discard; gl_FragColor = vec4((vSeed.y < .33 ? c0 : vSeed.y < .66 ? c1 : c2) * light, 1.); }`,
    { c0: { value: C(K.fall[0]).convertLinearToSRGB() }, c1: { value: C(K.fall[1]).convertLinearToSRGB() }, c2: { value: C(K.fall[2]).convertLinearToSRGB() } });
  const glow = falling(150, 0.16, 0.16, `
      vec3 p = around(vec3(seed.x * 24., 0., seed.z * 20.));
      p += vec3(sin(uTime * .5 + seed.w * 60.) * .8, .3 + seed.y * .8 + sin(uTime * .9 + seed.x * 40.) * .2, cos(uTime * .4 + seed.y * 50.) * .8);
      vec4 v = viewMatrix * vec4(p, 1.); v.xy += position.xy; gl_Position = projectionMatrix * v;
      if (texture2D(uDepth, p.xz / uSize + .5).r < .66) gl_Position = vec4(2., 2., 2., 1.); // over land only
      `,
    'void main() { float d = length(vUv - .5) * 2.; float a = pow(max(0., 1. - d), 2.2) + smoothstep(.22, .1, d); gl_FragColor = vec4(vec3(.85, 1., .35), a * (.35 + .65 * pow(.5 + .5 * sin(uTime * 1.8 + vSeed.x * 60.), 2.))); }', { uDepth: { value: land3.tex }, uSize: { value: land3.size } }, THREE.AdditiveBlending);
  root.add(rain.m, snow.m, leaves.m, glow.m);

  const v = new THREE.Vector3();
  return {
    root,
    tick(t: number, dt: number, sky: Sky, night: number, look3: THREE.Vector3, hero: THREE.Vector3 | null, reduced = false) {
      lamps.forEach((l, i) => { l.intensity = spots.lamps.length ? night * (1 - sky.snow * 0.45) * (2.1 + Math.sin(t * 7 + i * 2) * 0.25 + Math.sin(t * 13 + i) * 0.15) : 0; });
      if (reduced) return; // only the lamps, everything else here moves
      const wet = Math.max(sky.rain, sky.snow * 0.8), light = 1 - night * 0.55;
      for (const f of [rain, snow, leaves, glow]) f.uniforms.mid.value.copy(look3);
      rain.uniforms.amount.value = sky.rain; rain.uniforms.light.value.setScalar(light); rain.m.visible = sky.rain > 0.02;
      snow.uniforms.amount.value = sky.snow; snow.uniforms.light.value.setScalar(0.45 + light * 0.55); snow.m.visible = sky.snow > 0.02;
      leaves.uniforms.amount.value = Math.min(1, 0.15 + sky.wind * 0.45) * (1 - wet * 0.7); leaves.uniforms.light.value.setScalar(light);
      glow.uniforms.amount.value = night * (1 - wet); glow.m.visible = night > 0.05;
      // birds stay home at night and in heavy weather
      for (const f of flocks) {
        if (f.t > 1) {
          f.wait -= dt; f.g.visible = false;
          if (f.wait < 0) {
            if (night > 0.4 || wet > 0.4) { f.wait = 5; continue; }
            const s = R() > 0.5 ? 1 : -1; f.from.set(look3.x - s * 17, 2.2 + R() * 1.6, look3.z - 1 - R() * 9); f.dir.set(s * 34, R() * 1.2, (R() - 0.5) * 8);
            f.len = 11 + R() * 5; f.t = 0; f.wait = 5 + R() * 12;
          }
          continue;
        }
        f.t += dt / f.len; f.g.visible = true;
        f.g.position.copy(f.from).addScaledVector(f.dir, f.t); f.g.rotation.y = Math.atan2(-f.dir.x, -f.dir.z);
        for (const b of f.birds) b.flap(Math.sin(t * 9 + b.ph) * (0.35 + 0.35 * Math.sin(t * 0.8 + b.ph)) + 0.12);
      }
      // butterflies flutter in loops, and dart up when the hero comes close
      for (const f of flies) {
        f.g.visible = night < 0.5 && wet < 0.35; if (!f.g.visible) continue;
        const a = t * f.sp + f.ph;
        v.set(f.home.x + Math.sin(a) * 0.8 + Math.sin(a * 2.3) * 0.3, f.home.y + 0.35 + Math.sin(a * 3.1) * 0.12 + Math.abs(Math.sin(a * 0.7)) * 0.3, f.home.z + Math.cos(a * 1.2) * 0.7);
        if (hero) { const d = v.distanceTo(hero); if (d < 1.3) v.y += (1.3 - d) * 0.8; }
        f.g.rotation.y = Math.atan2(f.g.position.x - v.x, f.g.position.z - v.z); f.g.position.copy(v); f.flap(0.2 + Math.abs(Math.sin(t * 11 + f.ph)) * 1.1);
      }
      for (const f of fish) {
        const was = f.t; f.t += dt;
        if (f.t < 0) continue;
        if (was < 0) { f.at.copy(pick(spots.water)); f.yaw = R() * 6.28; f.g.rotation.order = 'YXZ'; }
        const k = f.t / 0.9;
        f.g.visible = k < 1;
        if (k < 1) { f.g.position.set(f.at.x + Math.sin(f.yaw) * (k - 0.5) * 0.9, -0.3 + Math.sin(k * Math.PI) * 0.75, f.at.z + Math.cos(f.yaw) * (k - 0.5) * 0.9); f.g.rotation.set((k - 0.5) * 2.6, f.yaw, 0); }
        const q = (f.t - 0.75) / 1.1; f.ring.visible = q > 0 && q < 1;
        if (f.ring.visible) { f.ring.position.set(f.at.x + Math.sin(f.yaw) * 0.4, -0.13, f.at.z + Math.cos(f.yaw) * 0.4); f.ring.scale.setScalar(0.08 + q * 0.5); (f.ring.material as THREE.MeshBasicMaterial).opacity = (1 - q) * 0.8; }
        if (f.t > 2) f.t = -1.5 - R() * 6;
      }
      for (const p of smoke) {
        const k = (((t * 0.16 + p.ph) % 1) + 1) % 1;
        p.s.position.set(p.at.x + k * k * 0.9 * sky.wind + Math.sin(k * 7 + p.ph * 9) * 0.05, p.at.y + k * 1.1, p.at.z + k * k * 0.25 * sky.wind);
        p.s.scale.setScalar(0.12 + k * 0.42); p.s.material.opacity = Math.min(1, k * 8) * (1 - k) * 0.55; p.s.material.color.setScalar(0.35 + 0.55 * light);
      }
    },
  };
}
