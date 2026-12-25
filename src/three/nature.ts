/**
 * Surfaces for the 3D world map: textures drawn by code (grass, dirt, rock, sand, leaves, wood,
 * roof tiles, stone blocks), wind that bends plants, snow that settles, and living water.
 * They are added to three's own materials, so light, shadow and fog keep working as usual.
 */
import * as THREE from 'three';

export type Kind = 'rock' | 'peak' | 'far' | 'leaf' | 'wood' | 'roof' | 'brick' | 'plaster';

/** Shared by every surface, so one change moves the whole land. */
export const U = {
  uTime: { value: 0 }, uWind: { value: 0.5 }, uSnow: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uShade: { value: 0.3 },
  uHero: { value: new THREE.Vector3(0, -99, 0) },
  uSky: { value: new THREE.Color('#a8d8f5') },
  uTexA: { value: null as THREE.Texture | null }, uTexB: { value: null as THREE.Texture | null },
};

// ------------------------------------------------------------------ textures
const SIZE = 512;
const hash = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (n: number, m: number) => ((n % m) + m) % m;
/** Smooth noise that repeats every `px` by `py` cells, so the texture tiles without a seam. */
function noise(u: number, v: number, px: number, py: number, s: number): number {
  const x = u * px, y = v * py, x0 = Math.floor(x), y0 = Math.floor(y);
  let fx = x - x0, fy = y - y0; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const h = (i: number, j: number) => hash(wrap(x0 + i, px), wrap(y0 + j, py), s);
  const a = h(0, 0), b = h(1, 0), c = h(0, 1), d = h(1, 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
/** Distance to the nearest of a scatter of points: pebbles and leaf clumps. */
function cells(u: number, v: number, n: number, s: number): number {
  const x = u * n, y = v * n, x0 = Math.floor(x), y0 = Math.floor(y);
  let best = 9;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = wrap(x0 + i, n), cy = wrap(y0 + j, n);
    const dx = x0 + i + hash(cx, cy, s) - x, dy = y0 + j + hash(cx, cy, s + 1) - y;
    best = Math.min(best, dx * dx + dy * dy);
  }
  return Math.sqrt(best);
}
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const PAINT: ((u: number, v: number) => number)[] = [
  // grass: short strokes over soft patches
  (u, v) => 0.2 + 0.3 * noise(u, v, 8, 8, 1) + 0.35 * noise(u + 0.02 * noise(u, v, 6, 6, 2), v, 128, 28, 3) + 0.2 * noise(u, v, 90, 90, 4),
  // dirt: packed earth with pebbles
  (u, v) => { const p = cells(u, v, 22, 5); return 0.24 + 0.3 * noise(u, v, 10, 10, 6) + 0.22 * noise(u, v, 80, 80, 7) + (p < 0.24 ? 0.34 * (1 - p / 0.3) : 0); },
  // rock: cracks and layers
  (u, v) => { const n = noise(u, v, 6, 9, 8) + 0.5 * noise(u, v, 14, 22, 9) + 0.25 * noise(u, v, 40, 50, 10); return clamp(0.12 + 0.7 * Math.abs(n - 0.88) * 1.5 + 0.35 * noise(u, v, 24, 60, 11)); },
  // sand: wind ripples
  (u, v) => 0.4 + 0.12 * Math.sin((v * 18 + 0.7 * noise(u, v, 5, 5, 12)) * Math.PI * 2) + 0.25 * noise(u, v, 128, 128, 13),
  // leaves: overlapping clumps
  (u, v) => clamp(1.02 - 0.75 * cells(u, v, 30, 14) - 0.3 * noise(u, v, 12, 12, 16)),
  // wood: long grain and plank gaps
  (u, v) => { const plank = wrap(u * 10, 1); return plank < 0.06 ? 0.12 : 0.3 + 0.35 * noise(u, v, 90, 6, 17) + 0.2 * hash(Math.floor(u * 10), 0, 18); },
  // roof: rows of overlapping tiles
  (u, v) => { const row = Math.floor(v * 16), y = wrap(v * 16, 1), x = wrap(u * 16 + (row % 2) * 0.5, 1); const edge = Math.abs(x - 0.5) * 2; return clamp((edge > 0.9 ? 0.2 : 0.5) + 0.3 * (1 - y) - (y > 0.88 ? 0.35 : 0) + 0.2 * hash(Math.floor(u * 16 + (row % 2) * 0.5) % 16, row, 19)); },
  // brick: stone blocks with mortar
  (u, v) => { const row = Math.floor(v * 12), y = wrap(v * 12, 1), x = wrap(u * 8 + (row % 2) * 0.5, 1); return x < 0.06 || y < 0.1 ? 0.16 : 0.42 + 0.3 * hash(Math.floor(u * 8 + (row % 2) * 0.5) % 8, row, 20) + 0.2 * noise(u, v, 60, 60, 21); },
];
function paint(four: typeof PAINT): THREE.DataTexture {
  const d = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) for (const f of four) d[i++] = clamp(f(x / SIZE, y / SIZE)) * 255;
  const t = new THREE.DataTexture(d, SIZE, SIZE, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
/** Draw the textures once; every land shares them. */
export function loadTextures() { U.uTexA.value ??= paint(PAINT.slice(0, 4)); U.uTexB.value ??= paint(PAINT.slice(4)); }

// ------------------------------------------------------------------ shader parts
const COMMON = /* glsl */`
uniform float uTime, uWind, uSnow, uWet, uRain, uShade; uniform vec3 uHero, uSky;
varying vec3 vWP;
float waHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float waNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(waHash(i), waHash(i + vec2(1, 0)), f.x), mix(waHash(i + vec2(0, 1)), waHash(i + vec2(1, 1)), f.x), f.y); }
`;
const FRAG = COMMON + /* glsl */`
uniform sampler2D uTexA, uTexB;
vec3 waBump(vec3 n, float h) {
  vec3 p = -vViewPosition, sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1);
  return normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
}
vec3 waFace() { return normalize(cross(dFdx(vWP), dFdy(vWP))); }
/** Shadows of clouds sliding over the land. */
float waClouds() { vec2 p = vWP.xz * .16 - vec2(uTime * .05, uTime * .018); return 1. - uShade * smoothstep(.45, .7, waNoise(p) * .7 + waNoise(p * 2.3) * .3); }
vec3 waSnowy(vec3 c, float up, float n) { float k = smoothstep(.35, .75, up + n * .35 - .25) * smoothstep(1. - uSnow, 1.35 - uSnow, n * .5 + .5); return mix(c, vec3(.86, .9, .97), k * step(.01, uSnow)); }
`;
/** Wind: plants lean in slow gusts that travel over the land, with a quick flutter on top. */
const SWAY = /* glsl */`
vec2 waSway(vec2 at, float up) {
  float gust = waNoise(at * .22 - vec2(uTime * .55, uTime * .2));
  float lean = (gust * 1.3 - .25) * uWind + .3 * sin(uTime * 1.7 + at.x * .8 + at.y * .5) * uWind;
  float flutter = sin(uTime * 5.3 + at.x * 7. + at.y * 9.) * .12 * uWind;
  return vec2(lean + flutter, lean * .4 - flutter) * up;
}
`;
type Shader = THREE.WebGLProgramParametersWithUniforms;
const addWorld = (s: Shader) => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${COMMON}${SWAY}`)
    .replace('#include <project_vertex>', `#include <project_vertex>
      vec4 waP = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
      waP = instanceMatrix * waP;
      #endif
      vWP = (modelMatrix * waP).xyz;`);
};

const CHANNEL: Record<Kind, [string, number, number]> = { // where the texture is, its size in tiles, its depth
  rock: ['uTexA|b', 0.55, 0.05], peak: ['uTexA|b', 0.4, 0.09], far: ['uTexA|b', 0.13, 0.25], leaf: ['uTexB|r', 0.8, 0.04], wood: ['uTexB|g', 0.8, 0.012],
  roof: ['uTexB|b', 0.8, 0.02], brick: ['uTexB|a', 0.7, 0.016], plaster: ['uTexA|a', 0.7, 0.004],
};
/** Kept only as long as the plain material they came from. */
const skins = new WeakMap<THREE.Material, Map<string, THREE.MeshStandardMaterial>>();
const depths = new Map<string, THREE.MeshDepthMaterial>();

/** A textured copy of a plain material. `sway` lets the wind move it (its mesh needs an aSway attribute). */
export function skin(base: THREE.MeshStandardMaterial, kind: Kind, sway = false): THREE.MeshStandardMaterial {
  const id = `${kind}|${sway}`, mine = skins.get(base) ?? new Map<string, THREE.MeshStandardMaterial>();
  skins.set(base, mine);
  let m = mine.get(id);
  if (m) return m;
  m = base.clone();
  const [src, scale, depth] = CHANNEL[kind], [tex, ch] = src.split('|');
  m.onBeforeCompile = (s) => {
    addWorld(s);
    if (sway) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSway;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz += waSway(aSway.yz, aSway.x * aSway.x * .11);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 waN = waFace(), waW = pow(abs(waN), vec3(5.)); waW /= waW.x + waW.y + waW.z;
        vec3 waQ = vWP * ${scale.toFixed(3)};
        float waT = texture2D(${tex}, waQ.zy).${ch} * waW.x + texture2D(${tex}, waQ.xz).${ch} * waW.y + texture2D(${tex}, waQ.xy).${ch} * waW.z;
        diffuseColor.rgb *= ${kind === 'plaster' ? '.82 + .4 * waT' : '.5 + 1.0 * waT'};
        ${kind === 'peak' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .95, 1.) * (.8 + .3 * waT), smoothstep(.0, .12, vWP.y - 1.0 - waNoise(vWP.xz * 3.) * .35 - waT * .3) * smoothstep(-.1, .35, waN.y));' : ''}
        ${kind === 'far' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .95, 1.), smoothstep(.0, .5, vWP.y - 4.2 - waNoise(vWP.xz * .8) * 1.4));' : ''}
        diffuseColor.rgb = waSnowy(diffuseColor.rgb, waN.y, waT) * waClouds() * (1. - .22 * uWet);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= 1. - .45 * uWet;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal = waBump(normal, waT * ${depth.toFixed(4)});`);
  };
  m.customProgramCacheKey = () => `wa-${kind}-${sway}`;
  mine.set(id, m);
  return m;
}
/** Shadows of swaying plants sway too. */
export function swayDepth(): THREE.MeshDepthMaterial {
  let m = depths.get('sway');
  if (!m) {
    m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${COMMON}${SWAY}\nattribute vec3 aSway;`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = transformed; transformed.xz += waSway(aSway.yz, aSway.x * aSway.x * .11);');
    };
    m.customProgramCacheKey = () => 'wa-depth-sway';
    depths.set('sway', m);
  }
  return m;
}

/** The ground: grass, path, rock and sand that meet in ragged edges. Needs an aSplat attribute (their shares). */
export function groundMaterial(c: { grass: string[]; path: string; rock: string; sand: string }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  const u = { cG: { value: new THREE.Color(c.grass[0]) }, cG2: { value: new THREE.Color(c.grass[1]) }, cP: { value: new THREE.Color(c.path) }, cR: { value: new THREE.Color(c.rock) }, cS: { value: new THREE.Color(c.sand) } };
  m.onBeforeCompile = (s) => {
    addWorld(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSplat; varying vec4 vSplat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat = aSplat;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG}\nvarying vec4 vSplat; uniform vec3 cG, cG2, cP, cR, cS;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec4 waA = texture2D(uTexA, vWP.xz * .5), waB = texture2D(uTexA, vWP.zx * .17 + .3);
        vec4 waT4 = mix(waA, waB, .35);
        vec4 waK = vSplat * (.35 + waT4) ; waK = max(waK - max(max(waK.x, waK.y), max(waK.z, waK.w)) + .16, 0.); waK /= dot(waK, vec4(1.));
        float waBig = waNoise(vWP.xz * .45) * .65 + waNoise(vWP.xz * 1.7) * .35;
        vec3 waG = mix(cG, cG2, smoothstep(.25, .75, waBig)) * mix(vec3(1.), vec3(1.16, 1.06, .72), smoothstep(.6, .95, waNoise(vWP.xz * .8 + 40.)) * .6);
        float waT = dot(waK, waT4);
        diffuseColor.rgb = (waG * waK.x + cP * waK.y + cR * waK.z + cS * waK.w) * (.36 + 1.02 * waT);
        float waShore = 1. - smoothstep(-.17, -.04, vWP.y);
        diffuseColor.rgb *= 1. - .35 * waShore;
        diffuseColor.rgb = waSnowy(diffuseColor.rgb, waFace().y, mix(waT, waBig, .5) - waShore) * waClouds() * (1. - .3 * uWet);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= 1. - uWet * .38;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = waBump(normal, waT * .05);');
  };
  m.customProgramCacheKey = () => 'wa-ground';
  return m;
}

/** Grass blades (instanced): they bend with the wind and part around the hero. */
export function grassMaterial(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    addWorld(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vUp = position.y / .2;
        vec2 waAt = instanceMatrix[3].xz, waD = waAt - uHero.xz; float waL = length(waD);
        transformed.xz += waSway(waAt, vUp * vUp * .075) + (waD / max(waL, .01)) * smoothstep(.55, .1, waL) * vUp * .16;
        transformed.y *= 1. - .45 * smoothstep(.45, .1, waL) - .3 * uSnow;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG}\nvarying float vUp;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= (.55 + .75 * vUp) * waClouds() * (1. - .2 * uWet);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .97), uSnow * smoothstep(.2, .9, vUp) * .8);`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);');
  };
  m.customProgramCacheKey = () => 'wa-grass';
  return m;
}

/**
 * Water that knows how deep it is: clear and pale at the shore with foam that laps in and out,
 * deep blue further out, ripples that catch the sun, and rings when it rains.
 */
export function waterMaterial(color: string, depth: THREE.Texture, size: THREE.Vector2): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0, transparent: true, envMapIntensity: 0.3 });
  const u = { uDepth: { value: depth }, uSize: { value: size } };
  m.onBeforeCompile = (s) => {
    addWorld(s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.y += (sin(position.x * 1.3 + uTime * 1.4) + cos(position.z * 1.1 + uTime * 1.1)) * .02 * (.6 + .4 * uWind);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG}
      uniform sampler2D uDepth; uniform vec2 uSize;
      float waWave(vec2 p) { float t = uTime * .6; return waNoise(p * 2.2 + vec2(t, t * .4)) * .5 + waNoise(p * 4.7 - vec2(t * .9, -t * .7)) * .3 + waNoise(p * 10. + vec2(-t, t * 1.6)) * .14; }
      vec3 waRings(vec2 p) { vec2 c = floor(p), f = fract(p) - .5; float r = waHash(c), t = fract(uTime * .9 + r); vec2 d = f - (vec2(waHash(c + 3.), waHash(c + 7.)) - .5) * .5; float l = length(d); return vec3(normalize(d + .0001) * smoothstep(.05, .0, abs(l - t * .3)) * (1. - t), 0.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 waUv = vWP.xz / uSize + .5;
        bool waOut = any(lessThan(waUv, vec2(0.))) || any(greaterThan(waUv, vec2(1.)));
        float waDeep = vWP.y - (waOut ? -.6 : texture2D(uDepth, waUv).r - .7);
        float waH = waWave(vWP.xz);
        float waFar = smoothstep(.02, .34, waDeep);
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(.5, .95, .86), .55), diffuseColor.rgb * .62, waFar);
        diffuseColor.rgb *= .8 + .42 * waH;
        float waEdge = waDeep + (waH - .45) * .1 + sin(uTime * .9 + vWP.x * .7 + vWP.z * .5) * .018;
        float waFoam = smoothstep(.075, .03, waEdge) + .55 * smoothstep(.018, .0, abs(waEdge - .13 - .02 * sin(uTime * .7))) * smoothstep(.4, .55, waH + .1);
        waFoam += smoothstep(.72, .8, waH) * .5 * (.4 + uWind * .4) * waFar;
        waFoam = clamp(waFoam, 0., 1.);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.96, .99, 1.), waFoam * .85) * waClouds();
        diffuseColor.a = max(mix(.45, .94, waFar), waFoam * .9);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float waE = .06; vec3 waWn = vec3(waH - waWave(vWP.xz + vec2(waE, 0.)), 0., waH - waWave(vWP.xz + vec2(0., waE))) / waE * .16;
        if (uRain > .02) { vec3 rg = waRings(vWP.xz * 2.6) + waRings(vWP.xz * 3.7 + 11.); waWn.xz += rg.xy * uRain * .8; }
        normal = normalize((viewMatrix * vec4(normalize(vec3(waWn.x, 1., waWn.z)), 0.)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float waFres = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.);
        totalEmissiveRadiance += uSky * (.05 + .55 * waFres);`);
  };
  m.customProgramCacheKey = () => 'wa-water';
  return m;
}
