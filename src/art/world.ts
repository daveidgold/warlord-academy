/**
 * Painted overworld: a ground layer drawn as one SVG, plus props (trees, houses,
 * mountains, flowers) and buildings in the same chunky cartoon style as the
 * battle sprites. All art is original and generated here, so the game stays
 * one offline file.
 */

const O = '#2b1d14'; // outline
const sw = 'stroke="#2b1d14" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

export interface LandPalette {
  grass: string; grassDark: string; grassLight: string;
  path: string; pathEdge: string; pathDot: string;
  sand: string; water: string; waterDeep: string; foam: string;
  forest: string; rock: string; rockDark: string;
  flowers: string[];
  paved?: boolean; // stone road instead of dirt
}

export const PALETTES: Record<string, LandPalette> = {
  ironhold: {
    grass: '#6fae4f', grassDark: '#5e9a42', grassLight: '#86c262', path: '#d9b77a', pathEdge: '#a9844d', pathDot: '#c29e62',
    sand: '#e6d39a', water: '#3f8fd0', waterDeep: '#2f6fae', foam: '#e9f6ff', forest: '#3f7a34', rock: '#8f8a7a', rockDark: '#6f6a5c',
    flowers: ['#ffd84a', '#ff7aa8', '#ffffff', '#b98cff'],
  },
  isles: {
    grass: '#78b85a', grassDark: '#64a249', grassLight: '#93cc72', path: '#d8c79a', pathEdge: '#a8956a', pathDot: '#bfae80',
    sand: '#f0e2b0', water: '#2f8fc0', waterDeep: '#22709e', foam: '#e6fbff', forest: '#4a8a3c', rock: '#8b8f86', rockDark: '#686d64',
    flowers: ['#ffb3d1', '#ff6f91', '#fff1f6', '#ffd84a'],
  },
  aurelia: {
    grass: '#a9b866', grassDark: '#93a352', grassLight: '#c0cd7e', path: '#d7cdb2', pathEdge: '#9d917a', pathDot: '#b9ad93',
    sand: '#ecdcaa', water: '#2a7fb8', waterDeep: '#1f6496', foam: '#e6f6ff', forest: '#6f8b3e', rock: '#a08a6e', rockDark: '#7d6a52',
    flowers: ['#ffcf3a', '#ff8a3a', '#ffffff', '#d94c4c'], paved: true,
  },
  olympos: {
    grass: '#9cc46b', grassDark: '#86ae58', grassLight: '#b4d684', path: '#eee5cf', pathEdge: '#b9ad91', pathDot: '#d8ccb0',
    sand: '#f5e9c4', water: '#1f9ad6', waterDeep: '#167bb0', foam: '#ecfbff', forest: '#6c9a4c', rock: '#b9b2a2', rockDark: '#918a7a',
    flowers: ['#ffffff', '#ff8fb5', '#7fb7ff', '#ffd84a'], paved: true,
  },
};

/** Small seeded random number generator, so a tile always looks the same. */
export function rngFor(x: number, y: number, salt = 0): () => number {
  let a = (((x + 1) * 73856093) ^ ((y + 1) * 19349663) ^ (salt * 83492791)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => +n.toFixed(3);
const puffs = (cx: number, cy: number, c = '#e8e8e8') =>
  [0, 1, 2].map((i) => `<circle class="ow-puff" cx="${cx}" cy="${cy}" r="7" fill="${c}" style="animation-delay:${i}s"/>`).join('');

// ---------------------------------------------------------------- ground

export interface GroundInput {
  map: string[];
  land: string;
  /** Tiles with something to visit (get a little paved pad and road links). */
  pois: { x: number; y: number }[];
}

/** One SVG for the whole map, in tile units (viewBox 0 0 W H). */
export function groundSvg({ map, land, pois }: GroundInput): string {
  const P = PALETTES[land] ?? PALETTES.ironhold;
  const H = map.length, W = map[0].length;
  const at = (x: number, y: number) => (y < 0 || y >= H || x < 0 || x >= W ? '~' : map[y][x]);
  const isPoi = (x: number, y: number) => pois.some((p) => p.x === x && p.y === y);
  const isWater = (x: number, y: number) => at(x, y) === '~' || at(x, y) === '#';
  const isLand = (x: number, y: number) => !isWater(x, y);
  const isRoad = (x: number, y: number) => at(x, y) === '=' || at(x, y) === '#';

  /** Union of tiles with rounded outer corners: a pad per tile, bands to neighbours, and fills for 2x2 blocks. */
  const blob = (test: (x: number, y: number) => boolean, e: number, r: number, fill: string, extra = '') => {
    let s = '';
    const hf = 0.5 + e;
    for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) {
      if (!test(x, y)) continue;
      const cx = x + 0.5, cy = y + 0.5;
      s += `<rect x="${f(cx - hf)}" y="${f(cy - hf)}" width="${f(hf * 2)}" height="${f(hf * 2)}" rx="${r}"/>`;
      const R = test(x + 1, y), D = test(x, y + 1);
      if (R) s += `<rect x="${f(cx)}" y="${f(cy - hf)}" width="1" height="${f(hf * 2)}"/>`;
      if (D) s += `<rect x="${f(cx - hf)}" y="${f(cy)}" width="${f(hf * 2)}" height="1"/>`;
      if (R && D && test(x + 1, y + 1)) s += `<rect x="${f(cx)}" y="${f(cy)}" width="1" height="1"/>`;
    }
    return `<g fill="${fill}"${extra}>${s}</g>`;
  };

  /** Roads: a rounded pad per tile and a band to each connected neighbour. */
  const roads = (half: number, fill: string) => {
    let s = '';
    const links = (x: number, y: number) => isRoad(x, y) || (isPoi(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isRoad(x + dx, y + dy)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!links(x, y) || at(x, y) === '#') continue;
      const cx = x + 0.5, cy = y + 0.5;
      s += `<rect x="${f(cx - half)}" y="${f(cy - half)}" width="${f(half * 2)}" height="${f(half * 2)}" rx="${f(half * 0.8)}"/>`;
      if (links(x + 1, y)) s += `<rect x="${f(cx)}" y="${f(cy - half)}" width="1" height="${f(half * 2)}"/>`;
      if (links(x, y + 1)) s += `<rect x="${f(cx - half)}" y="${f(cy)}" width="${f(half * 2)}" height="1"/>`;
    }
    return `<g fill="${fill}">${s}</g>`;
  };

  let out = '';
  // Sea floor shading and waves.
  out += `<rect width="${W}" height="${H}" fill="${P.waterDeep}"/>`;
  out += blob(isLand, 0.55, 0.6, P.water);
  // Foam, beach, then grass.
  out += blob(isLand, 0.2, 0.4, P.foam, ' opacity=".5"');
  out += blob(isLand, 0.12, 0.35, P.sand);
  out += blob(isLand, -0.05, 0.3, P.grass);

  // Grass patches and tufts.
  let patches = '', tufts = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = at(x, y);
    if (isWater(x, y)) continue;
    const r = rngFor(x, y, 1);
    if (r() < 0.45) patches += `<ellipse cx="${f(x + r())}" cy="${f(y + r())}" rx="${f(0.25 + r() * 0.3)}" ry="${f(0.15 + r() * 0.15)}" fill="${r() < 0.5 ? P.grassLight : P.grassDark}" opacity=".3"/>`;
    if (c === '=' || c === 'T' || c === 'M') continue;
    for (let k = 0; k < 2; k++) if (r() < 0.6) {
      const tx = x + 0.15 + r() * 0.7, ty = y + 0.2 + r() * 0.7;
      tufts += `<path d="M${f(tx - 0.07)} ${f(ty)}l.04 -.11M${f(tx)} ${f(ty)}l0 -.14M${f(tx + 0.07)} ${f(ty)}l-.04 -.11"/>`;
    }
  }
  out += patches;
  out += `<g stroke="${P.grassDark}" stroke-width=".03" stroke-linecap="round" fill="none">${tufts}</g>`;

  // Forest floor and rocky ground.
  out += blob((x, y) => at(x, y) === 'T' || at(x, y) === 'f', 0.06, 0.35, P.forest, ' opacity=".9"');
  out += blob((x, y) => at(x, y) === 'M', 0.08, 0.35, P.rockDark);
  out += blob((x, y) => at(x, y) === 'M', -0.02, 0.3, P.rock);

  // Roads with darker edges, then dots or paving.
  out += roads(0.34, P.pathEdge);
  out += roads(0.28, P.path);
  let dots = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(x, y) !== '=') continue;
    const r = rngFor(x, y, 2);
    if (P.paved) {
      const ox = r() * 0.2;
      dots += `<path d="M${f(x + 0.25 + ox)} ${f(y + 0.3)}h.3M${f(x + 0.15)} ${f(y + 0.55)}h.35M${f(x + 0.4 + ox)} ${f(y + 0.78)}h.3"/>`;
    } else for (let k = 0; k < 3; k++) dots += `<circle cx="${f(x + 0.2 + r() * 0.6)}" cy="${f(y + 0.2 + r() * 0.6)}" r="${f(0.025 + r() * 0.03)}"/>`;
  }
  out += P.paved
    ? `<g stroke="${P.pathDot}" stroke-width=".035" stroke-linecap="round">${dots}</g>`
    : `<g fill="${P.pathDot}">${dots}</g>`;

  // Bridges.
  let br = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(x, y) !== '#') continue;
    const vertical = isRoad(x, y - 1) || isRoad(x, y + 1) || at(x, y - 1) !== '~' && at(x, y + 1) !== '~' && at(x - 1, y) === '~';
    if (vertical) {
      br += `<rect x="${x + 0.12}" y="${y - 0.05}" width=".76" height="1.1" fill="#9b6a3a"/>`;
      for (let k = 0; k < 5; k++) br += `<path d="M${x + 0.12} ${f(y + k * 0.22 + 0.1)}h.76" stroke="#6e4522" stroke-width=".035"/>`;
      br += `<path d="M${x + 0.12} ${y - 0.05}v1.1M${x + 0.88} ${y - 0.05}v1.1" stroke="${O}" stroke-width=".06"/>`;
    } else {
      br += `<rect x="${x - 0.05}" y="${y + 0.12}" width="1.1" height=".76" fill="#9b6a3a"/>`;
      for (let k = 0; k < 5; k++) br += `<path d="M${f(x + k * 0.22 + 0.1)} ${y + 0.12}v.76" stroke="#6e4522" stroke-width=".035"/>`;
      br += `<path d="M${x - 0.05} ${y + 0.12}h1.1M${x - 0.05} ${y + 0.88}h1.1" stroke="${O}" stroke-width=".06"/>`;
    }
  }
  out += br;

  // Water shimmer: short wave strokes that drift.
  let waves = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(x, y) !== '~') continue;
    const r = rngFor(x, y, 3);
    if (r() < 0.55) {
      const wx = x + 0.15 + r() * 0.5, wy = y + 0.2 + r() * 0.6;
      waves += `<path d="M${f(wx)} ${f(wy)}q.08 -.07 .16 0t.16 0"/>`;
    }
  }
  const vb = `viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"`;
  // Waves live in their own layer so their motion does not repaint the ground.
  return `<svg class="ow-ground" ${vb}>${out}</svg><svg class="ow-ground ow-waves" ${vb}><g stroke="#ffffff" stroke-opacity=".45" stroke-width=".035" fill="none" stroke-linecap="round">${waves}</g></svg>`;
}

// ---------------------------------------------------------------- props

export interface Prop {
  svg: string;
  /** Size in tiles. */
  w: number; h: number;
  /** Offset of the prop's bottom centre from the tile's bottom centre, in tiles. */
  dx: number; dy: number;
  cls?: string;
}

const svg = (w: number, h: number, body: string, cls = '') =>
  `<svg viewBox="0 0 ${w} ${h}" class="${cls}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const shadow = (cx: number, cy: number, rx: number) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.28}" fill="#0000002e"/>`;

// Trees (viewBox 100 wide, anchored at bottom centre).
function pine(dark = '#2f7a3a', light = '#4a9a4a'): string {
  return svg(100, 140, `${shadow(50, 134, 30)}
    <rect x="44" y="108" width="12" height="26" rx="3" fill="#7a4a26" ${sw}/>
    <path d="M50 8 L80 52 H66 L88 84 H70 L94 116 H6 L30 84 H12 L34 52 H20 Z" fill="${dark}" ${sw}/>
    <path d="M50 16 L66 44 H56 L70 70 H58 Z" fill="${light}" opacity=".8"/>`);
}
function oak(leaf = '#4f9a3c', light = '#6fbb55'): string {
  return svg(100, 130, `${shadow(50, 124, 30)}
    <path d="M44 124 V90 Q40 80 34 76 M56 124 V90 Q60 80 66 76" stroke="${O}" stroke-width="3" fill="none"/>
    <rect x="43" y="84" width="14" height="40" rx="4" fill="#7a4a26" ${sw}/>
    <path d="M20 70 Q6 52 22 38 Q22 14 46 14 Q62 4 76 20 Q96 26 90 50 Q98 68 80 78 Q66 92 48 84 Q28 92 20 70 Z" fill="${leaf}" ${sw}/>
    <path d="M30 44 Q34 26 52 26 Q44 34 42 48 Z" fill="${light}"/>
    <circle cx="68" cy="56" r="6" fill="${light}" opacity=".7"/>`);
}
function blossom(): string {
  return svg(100, 130, `${shadow(50, 124, 30)}
    <path d="M50 124 V86 Q48 74 36 66 M50 92 Q58 78 70 72" stroke="#6b3b2a" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M50 124 V86 Q48 74 36 66 M50 92 Q58 78 70 72" stroke="${O}" stroke-width="2" fill="none" opacity=".4"/>
    <path d="M14 62 Q4 44 22 34 Q24 12 48 16 Q66 4 80 22 Q98 30 90 52 Q96 70 76 74 Q62 86 46 76 Q24 82 14 62 Z" fill="#ffb7d0" ${sw}/>
    ${[[30, 40], [52, 30], [70, 46], [40, 58], [62, 64], [78, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#ff86ad"/>`).join('')}
    <path d="M28 36 Q36 24 50 24" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`);
}
function bamboo(): string {
  const stalk = (x: number, top: number, lean: number) => `
    <path d="M${x} 132 Q${x + lean / 2} 80 ${x + lean} ${top}" stroke="${O}" stroke-width="11" fill="none" stroke-linecap="round"/>
    <path d="M${x} 132 Q${x + lean / 2} 80 ${x + lean} ${top}" stroke="#7cc04a" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${[0.25, 0.5, 0.75].map((t) => { const yy = 132 - (132 - top) * t; const xx = x + lean * t * t; return `<path d="M${xx - 4} ${yy}h8" stroke="#3f7a2a" stroke-width="3"/>`; }).join('')}
    <path d="M${x + lean} ${top + 8} q12 -6 22 2 q-12 6 -22 -2Z M${x + lean} ${top + 20} q-12 -6 -22 2 q12 6 22 -2Z" fill="#5aa83a" ${sw}/>`;
  return svg(100, 140, `${shadow(50, 134, 28)}${stalk(34, 18, -6)}${stalk(52, 8, 4)}${stalk(68, 26, 10)}`);
}
function cypress(): string {
  return svg(100, 150, `${shadow(50, 144, 22)}
    <rect x="45" y="120" width="10" height="24" rx="3" fill="#7a4a26" ${sw}/>
    <path d="M50 6 Q74 50 70 96 Q66 126 50 128 Q34 126 30 96 Q26 50 50 6 Z" fill="#2f6b34" ${sw}/>
    <path d="M50 20 Q60 50 58 84" stroke="#4f8f45" stroke-width="5" fill="none" stroke-linecap="round"/>`);
}
function umbrellaPine(): string {
  return svg(110, 130, `${shadow(55, 124, 30)}
    <path d="M52 124 Q50 90 58 60" stroke="${O}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M52 124 Q50 90 58 60" stroke="#8a5a32" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M8 56 Q12 26 50 22 Q92 18 102 50 Q98 66 74 64 Q56 72 36 64 Q12 68 8 56 Z" fill="#4c7d36" ${sw}/>
    <path d="M24 42 Q40 30 64 32" stroke="#6fa04e" stroke-width="5" fill="none" stroke-linecap="round"/>`);
}
function olive(): string {
  return svg(100, 120, `${shadow(50, 114, 30)}
    <path d="M46 114 Q40 96 50 84 Q58 74 52 62 M50 84 Q64 80 68 66" stroke="${O}" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M46 114 Q40 96 50 84 Q58 74 52 62 M50 84 Q64 80 68 66" stroke="#8b7356" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M12 54 Q6 34 26 28 Q34 10 56 14 Q78 8 88 28 Q100 44 86 58 Q74 70 52 64 Q30 72 12 54 Z" fill="#8fae7a" ${sw}/>
    <path d="M26 36 Q38 22 58 24" stroke="#c4d8b4" stroke-width="5" fill="none" stroke-linecap="round"/>
    ${[[36, 48], [62, 40], [74, 52], [48, 56]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="5" fill="#4a3a5a"/>`).join('')}`);
}
function vines(): string {
  return svg(100, 110, `${shadow(50, 104, 34)}
    <path d="M18 104 V40 M82 104 V40 M14 44 H86" stroke="${O}" stroke-width="7" stroke-linecap="round"/>
    <path d="M18 104 V40 M82 104 V40 M14 44 H86" stroke="#9b6a3a" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M10 46 Q30 28 50 40 Q70 26 90 46 Q86 70 70 64 Q54 76 40 64 Q22 72 10 46Z" fill="#5f9a3a" ${sw}/>
    ${[[30, 62], [56, 66], [74, 60]].map(([x, y]) => `<g fill="#6a3a8a" stroke="${O}" stroke-width="1.5">${[[0, 0], [7, 0], [3.5, 6], [-3.5, 6], [10.5, 6], [0, 12], [7, 12], [3.5, 18]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="4"/>`).join('')}</g>`).join('')}`);
}

// Houses (viewBox 120 wide).
function cottage(): string {
  return svg(120, 120, `${shadow(60, 114, 46)}
    <rect x="76" y="14" width="14" height="30" fill="#9a8a7a" ${sw}/>
    ${puffs(83, 8)}
    <rect x="20" y="56" width="80" height="56" fill="#f2e2bf" ${sw}/>
    <path d="M20 74 H100 M40 56 V112 M80 56 V112 M20 56 L40 74 M100 56 L80 74" stroke="#7a4a26" stroke-width="5"/>
    <path d="M8 62 L60 18 L112 62 Z" fill="#e3b34a" ${sw}/>
    <path d="M22 54 L60 24 M34 58 L60 34 M98 54 L60 24" stroke="#c48f2a" stroke-width="3"/>
    <rect x="52" y="84" width="16" height="28" rx="7" fill="#8a5a32" ${sw}/>
    <rect x="26" y="82" width="12" height="12" fill="#ffe28a" ${sw}/>
    <rect x="84" y="82" width="12" height="12" fill="#ffe28a" ${sw}/>`, 'house');
}
function pagodaHouse(): string {
  return svg(120, 120, `${shadow(60, 114, 46)}
    <rect x="22" y="62" width="76" height="50" fill="#f6efe0" ${sw}/>
    <path d="M22 62 V112 M48 62 V112 M72 62 V112 M98 62 V112" stroke="#6b3b2a" stroke-width="5"/>
    <path d="M4 66 Q20 60 26 46 L94 46 Q100 60 116 66 Q60 58 4 66 Z" fill="#3c4a5c" ${sw}/>
    <path d="M24 46 Q60 18 96 46 Z" fill="#4c5c70" ${sw}/>
    <rect x="52" y="84" width="16" height="28" fill="#c23b2c" ${sw}/>
    <circle cx="34" cy="80" r="7" fill="#ff5a3a" ${sw}/><path d="M34 73 v-6" stroke="${O}" stroke-width="2"/>`, 'house');
}
function villa(): string {
  return svg(130, 120, `${shadow(65, 114, 50)}
    <rect x="16" y="56" width="98" height="56" fill="#f3e3c3" ${sw}/>
    <path d="M6 60 L65 26 L124 60 Z" fill="#d0643a" ${sw}/>
    <path d="M24 54 L65 30 M40 56 L65 40 M106 54 L65 30" stroke="#a84a26" stroke-width="3"/>
    ${[30, 50, 80, 100].map((x) => `<rect x="${x - 4}" y="64" width="8" height="48" fill="#fffaf0" ${sw}/>`).join('')}
    <rect x="57" y="80" width="16" height="32" fill="#8a5a32" ${sw}/>`, 'house');
}
function whiteHouse(): string {
  return svg(120, 120, `${shadow(60, 114, 46)}
    <rect x="18" y="52" width="84" height="60" rx="4" fill="#ffffff" ${sw}/>
    <path d="M36 52 Q36 22 60 22 Q84 22 84 52 Z" fill="#2f7fd6" ${sw}/>
    <path d="M60 22 v-10" stroke="${O}" stroke-width="3"/><path d="M55 14 h10 M60 9 v8" stroke="${O}" stroke-width="3"/>
    <rect x="52" y="80" width="16" height="32" rx="8" fill="#2f7fd6" ${sw}/>
    <rect x="28" y="70" width="14" height="14" rx="3" fill="#2f7fd6" ${sw}/>
    <rect x="78" y="70" width="14" height="14" rx="3" fill="#2f7fd6" ${sw}/>`, 'house');
}

// Mountains (viewBox 140 x 130).
function peak(rock: string, dark: string, snow: boolean, volcano = false): string {
  return svg(140, 130, `${shadow(70, 124, 56)}
    <path d="M8 122 L52 30 L70 46 L84 18 L132 122 Z" fill="${rock}" ${sw}/>
    <path d="M84 18 L132 122 H96 L80 60 Z" fill="${dark}" opacity=".7"/>
    ${volcano
      ? `<path d="M74 26 L84 18 L94 26 Z" fill="#ff7a2a" ${sw}/>${puffs(84, 10, '#8a8070')}`
      : snow ? `<path d="M68 44 L84 18 L100 50 L92 44 L86 52 L78 42 Z" fill="#ffffff" ${sw}/><path d="M42 50 L52 30 L62 40 L56 46 L50 42 Z" fill="#ffffff" ${sw}/>` : ''}`);
}

// Small things.
function flowers(colors: string[], r: () => number): string {
  let s = '';
  for (let k = 0; k < 4; k++) {
    const x = 20 + r() * 60, y = 40 + r() * 40, c = colors[Math.floor(r() * colors.length)];
    s += `<path d="M${f(x)} ${f(y + 4)} v10" stroke="#3f7a2a" stroke-width="3"/>`;
    s += [0, 72, 144, 216, 288].map((a) => `<circle cx="${f(x + Math.cos(a * Math.PI / 180) * 5)}" cy="${f(y + Math.sin(a * Math.PI / 180) * 5)}" r="4" fill="${c}" stroke="${O}" stroke-width="1.5"/>`).join('');
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="3" fill="#ffcf3a"/>`;
  }
  return svg(100, 100, s);
}
const bush = (c = '#4f9a3c') => svg(100, 80, `${shadow(50, 74, 32)}
  <path d="M18 70 Q8 50 26 42 Q34 24 54 30 Q74 22 82 42 Q96 54 84 70 Z" fill="${c}" ${sw}/>
  <circle cx="40" cy="52" r="4" fill="#e8384a"/><circle cx="62" cy="46" r="4" fill="#e8384a"/><circle cx="70" cy="60" r="4" fill="#e8384a"/>`);
const rock = (c: string, d: string) => svg(100, 70, `${shadow(50, 64, 30)}
  <path d="M22 64 Q16 40 38 30 Q60 20 76 36 Q88 50 80 64 Z" fill="${c}" ${sw}/>
  <path d="M60 30 Q78 40 78 62 H66 Q68 46 60 30Z" fill="${d}" opacity=".6"/>`);
const mushroom = () => svg(100, 80, `
  <rect x="44" y="50" width="12" height="22" rx="4" fill="#fff4dc" ${sw}/>
  <path d="M26 54 Q28 26 50 26 Q72 26 74 54 Z" fill="#e8384a" ${sw}/>
  <circle cx="42" cy="40" r="4" fill="#fff"/><circle cx="58" cy="44" r="3" fill="#fff"/>`);
const lantern = () => svg(80, 100, `${shadow(40, 94, 22)}
  <rect x="34" y="56" width="12" height="36" fill="#a6a69a" ${sw}/>
  <rect x="24" y="36" width="32" height="22" fill="#c9c9bc" ${sw}/><rect x="32" y="42" width="16" height="10" fill="#ffd56a"/>
  <path d="M16 38 L40 20 L64 38 Z" fill="#8b8b80" ${sw}/>`);
const amphora = () => svg(80, 100, `${shadow(40, 94, 20)}
  <path d="M30 20 h20 v8 Q66 40 60 70 Q56 90 40 92 Q24 90 20 70 Q14 40 30 28 Z" fill="#c8693a" ${sw}/>
  <path d="M30 30 Q18 30 20 44 M50 30 Q62 30 60 44" stroke="${O}" stroke-width="3" fill="none"/>
  <path d="M22 60 H58" stroke="#2b1d14" stroke-width="5"/>`);
const brokenColumn = () => svg(80, 110, `${shadow(40, 104, 24)}
  <rect x="18" y="92" width="44" height="12" fill="#f2ede2" ${sw}/>
  <path d="M24 92 V40 L34 34 L44 42 L56 32 V92 Z" fill="#fbf8f0" ${sw}/>
  <path d="M34 44 V90 M46 44 V90" stroke="#cfc6b3" stroke-width="3"/>`);
const reeds = () => svg(80, 90, `
  ${[20, 34, 48, 60].map((x, i) => `<path d="M${x} 88 Q${x + 4} 50 ${x + (i % 2 ? 8 : -4)} 24" stroke="#5a8a3a" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('')}
  <rect x="31" y="30" width="7" height="20" rx="3.5" fill="#7a4a26" ${sw}/><rect x="56" y="22" width="7" height="20" rx="3.5" fill="#7a4a26" ${sw}/>`);
const lily = () => svg(100, 60, `
  <path d="M20 34 a18 12 0 1 0 36 0 a18 12 0 1 0 -36 0 Z M38 34 L52 26" fill="#4f9a3c" ${sw}/>
  <path d="M60 40 a12 8 0 1 0 24 0 a12 8 0 1 0 -24 0Z" fill="#5fae4a" ${sw}/>
  <circle cx="40" cy="30" r="5" fill="#ffb7d0" stroke="${O}" stroke-width="1.5"/>`);
const seaRock = () => svg(100, 60, `
  <ellipse cx="50" cy="46" rx="40" ry="10" fill="#ffffff" opacity=".55"/>
  <path d="M24 46 Q22 26 42 20 Q62 14 74 30 Q80 40 76 46 Z" fill="#7d8a8f" ${sw}/>`);

// Windmill for Ironhold, with turning sails.
const windmill = () => svg(120, 160, `${shadow(60, 154, 36)}
  <path d="M38 152 L46 70 H74 L82 152 Z" fill="#f2e2bf" ${sw}/>
  <path d="M40 72 L60 46 L80 72 Z" fill="#c4553a" ${sw}/>
  <rect x="54" y="124" width="12" height="28" rx="5" fill="#8a5a32" ${sw}/>
  <g class="ow-sails" style="transform-origin:60px 66px">
    ${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 60 66)"><rect x="57" y="18" width="6" height="48" fill="#7a4a26" ${sw}/><rect x="63" y="22" width="16" height="38" fill="#fffaf0" ${sw}/></g>`).join('')}
    <circle cx="60" cy="66" r="6" fill="#5a3a20" ${sw}/>
  </g>`);

export type PropKind = 'tree' | 'blossom' | 'house' | 'mountain' | 'flowers' | 'decor' | 'water';

/** The props for one map tile (may be none). */
export function propsFor(land: string, c: string, x: number, y: number, map: string[], free: boolean): Prop[] {
  const P = PALETTES[land] ?? PALETTES.ironhold;
  const r = rngFor(x, y, 7);
  const jitter = () => (r() - 0.5) * 0.3;
  const at = (xx: number, yy: number) => map[yy]?.[xx] ?? '~';
  if (c === 'T') {
    const make = (): string => {
      const k = r();
      if (land === 'isles') return k < 0.75 ? bamboo() : pine('#2f6a3a', '#4f8f4a');
      if (land === 'aurelia') return k < 0.5 ? cypress() : k < 0.8 ? umbrellaPine() : oak('#6f9a3c', '#8fbb55');
      if (land === 'olympos') return k < 0.55 ? olive() : cypress();
      return k < 0.65 ? pine() : oak();
    };
    // Two trees per forest tile, back one higher.
    return [
      { svg: make(), w: 0.95, h: 1.3, dx: -0.2 + jitter(), dy: -0.3 },
      { svg: make(), w: 1.0, h: 1.35, dx: 0.22 + jitter(), dy: 0.02 },
    ];
  }
  if (c === 'f') {
    const art = land === 'isles' ? blossom() : land === 'aurelia' ? vines() : olive();
    return [{ svg: art, w: 1.15, h: land === 'aurelia' ? 1.1 : 1.4, dx: jitter(), dy: 0 }];
  }
  if (c === 'h') {
    const art = land === 'isles' ? pagodaHouse() : land === 'aurelia' ? villa() : land === 'olympos' ? whiteHouse() : cottage();
    return [{ svg: art, w: 1.25, h: 1.25, dx: 0, dy: 0, cls: 'house' }];
  }
  if (c === 'M') {
    const volcano = land === 'aurelia' && (x + y) % 4 === 0;
    const snow = land !== 'aurelia';
    return [{ svg: peak(P.rock, P.rockDark, snow, volcano), w: 1.55, h: 1.45, dx: jitter(), dy: 0.05, cls: volcano ? 'volcano' : '' }];
  }
  if (c === ',') return [{ svg: flowers(P.flowers, r), w: 0.9, h: 0.9, dx: jitter(), dy: 0, cls: 'flowers' }];
  if (c === '~') {
    const nearLand = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) !== '~' && at(x + dx, y + dy) !== '#');
    const k = r();
    if (nearLand && land === 'ironhold' && k < 0.3) return [{ svg: lily(), w: 0.7, h: 0.42, dx: jitter(), dy: -0.25 }];
    if (nearLand && k < 0.22) return [{ svg: reeds(), w: 0.6, h: 0.7, dx: jitter(), dy: -0.15 }];
    if (!nearLand && k < 0.05) return [{ svg: seaRock(), w: 0.8, h: 0.48, dx: jitter(), dy: -0.25 }];
    return [];
  }
  if (land === 'ironhold' && x === 14 && y === 3) return [{ svg: windmill(), w: 1.2, h: 1.6, dx: 0, dy: -0.1, cls: 'mill' }];
  if (c === '.' && free) {
    const k = r();
    if (k > 0.22) return [];
    const pick = r();
    let art: string;
    if (land === 'isles') art = pick < 0.15 ? lantern() : pick < 0.55 ? bush('#5aa83a') : pick < 0.8 ? rock(P.rock, P.rockDark) : flowers(P.flowers, r);
    else if (land === 'aurelia') art = pick < 0.18 ? amphora() : pick < 0.55 ? bush('#7a9a3c') : pick < 0.8 ? rock(P.rock, P.rockDark) : flowers(P.flowers, r);
    else if (land === 'olympos') art = pick < 0.18 ? brokenColumn() : pick < 0.5 ? bush('#7aa84c') : pick < 0.75 ? rock(P.rock, P.rockDark) : flowers(P.flowers, r);
    else art = pick < 0.18 ? mushroom() : pick < 0.55 ? bush() : pick < 0.8 ? rock(P.rock, P.rockDark) : flowers(P.flowers, r);
    return [{ svg: art, w: 0.55, h: 0.5, dx: jitter() * 1.5, dy: -0.1 - r() * 0.3, cls: 'small' }];
  }
  return [];
}

// ---------------------------------------------------------------- buildings for places to visit

const flag = (x: number, y: number, c: string) =>
  `<path d="M${x} ${y} v-26" stroke="${O}" stroke-width="3"/><path class="ow-flag" d="M${x} ${y - 26} h18 l-5 6 l5 6 h-18 Z" fill="${c}" ${sw}/>`;

function academy(): string {
  return svg(160, 150, `${shadow(80, 144, 64)}
    <rect x="20" y="70" width="120" height="72" fill="#f2e2bf" ${sw}/>
    <path d="M10 76 L80 40 L150 76 Z" fill="#3f6fb6" ${sw}/>
    <rect x="62" y="20" width="36" height="60" fill="#f2e2bf" ${sw}/>
    <path d="M56 24 L80 4 L104 24 Z" fill="#3f6fb6" ${sw}/>
    <circle cx="80" cy="44" r="11" fill="#fff" ${sw}/><path d="M80 37 V44 L86 47" stroke="${O}" stroke-width="3" fill="none"/>
    <rect x="68" y="104" width="24" height="38" rx="12" fill="#8a5a32" ${sw}/>
    ${[32, 116].map((x) => `<rect x="${x}" y="92" width="14" height="18" rx="7" fill="#ffe28a" ${sw}/>`).join('')}
    ${flag(80, 4, '#ffcf3a')}`);
}
function castleBody(dark: boolean): string {
  const wall = dark ? '#5a5670' : '#b8b0a0', top = dark ? '#3c3850' : '#8f8778';
  return `<rect x="22" y="70" width="116" height="80" fill="${wall}" ${sw}/>
    <path d="M22 70 v-10 h12 v10 h12 v-10 h12 v10 h12 v-10 h12 v10 h12 v-10 h12 v10 h12 v-10 h12 v10 h4" fill="${wall}" ${sw}/>
    ${[14, 116].map((x) => `<rect x="${x}" y="40" width="30" height="110" fill="${wall}" ${sw}/><path d="M${x - 4} 42 L${x + 15} 14 L${x + 34} 42 Z" fill="${dark ? '#7a3a8a' : '#c4553a'}" ${sw}/>`).join('')}
    <path d="M62 150 V116 Q80 96 98 116 V150 Z" fill="${top}" ${sw}/>
    <path d="M66 120 H94 M66 130 H94 M66 140 H94" stroke="${O}" stroke-width="2" opacity=".5"/>
    ${[29, 131].map((x) => `<rect x="${x - 4}" y="70" width="8" height="14" rx="4" fill="${dark ? '#c86aff' : '#3a3a3a'}"/>`).join('')}
    ${flag(29, 14, dark ? '#7a3a8a' : '#e8384a')}${flag(131, 14, dark ? '#7a3a8a' : '#e8384a')}`;
}
const castle = () => svg(160, 160, shadow(80, 154, 66) + castleBody(false));
function pagodaFort(): string {
  return svg(150, 170, `${shadow(75, 164, 60)}
    <rect x="22" y="128" width="106" height="34" fill="#8b8f86" ${sw}/>
    <rect x="36" y="100" width="78" height="30" fill="#f6efe0" ${sw}/>
    <path d="M14 104 Q40 96 44 86 H106 Q110 96 136 104 Q75 96 14 104 Z" fill="#2f3a4c" ${sw}/>
    <rect x="48" y="62" width="54" height="26" fill="#f6efe0" ${sw}/>
    <path d="M26 66 Q48 58 52 48 H98 Q102 58 124 66 Q75 58 26 66 Z" fill="#2f3a4c" ${sw}/>
    <rect x="60" y="30" width="30" height="20" fill="#f6efe0" ${sw}/>
    <path d="M40 34 Q58 26 60 14 H90 Q92 26 110 34 Q75 26 40 34 Z" fill="#2f3a4c" ${sw}/>
    <path d="M75 14 V2" stroke="#d4a020" stroke-width="5"/>`);
}
function torii(): string {
  return svg(140, 130, `${shadow(70, 124, 54)}
    <path d="M10 26 Q70 14 130 26 L126 38 Q70 28 14 38 Z" fill="#d23a2a" ${sw}/>
    <rect x="18" y="46" width="104" height="10" fill="#d23a2a" ${sw}/>
    <rect x="30" y="34" width="12" height="90" fill="#d23a2a" ${sw}/><rect x="98" y="34" width="12" height="90" fill="#d23a2a" ${sw}/>
    <rect x="64" y="38" width="12" height="16" fill="#2b1d14"/>`);
}
function temple(roof = '#f4efe2', accent = '#c9a24a'): string {
  return svg(160, 140, `${shadow(80, 134, 66)}
    <rect x="12" y="120" width="136" height="14" fill="#e8e1d0" ${sw}/>
    <rect x="20" y="110" width="120" height="12" fill="#f4efe2" ${sw}/>
    ${[30, 54, 78, 102, 126].map((x) => `<rect x="${x - 6}" y="50" width="12" height="60" fill="#fffdf7" ${sw}/><path d="M${x - 2} 56 V104 M${x + 2} 56 V104" stroke="#d8d0bc" stroke-width="1.5"/>`).join('')}
    <rect x="16" y="40" width="128" height="12" fill="${roof}" ${sw}/>
    <path d="M10 42 L80 8 L150 42 Z" fill="${roof}" ${sw}/>
    <path d="M44 34 L80 18 L116 34 Z" fill="${accent}" opacity=".8"/>`);
}
function arena(): string {
  return svg(170, 130, `${shadow(85, 124, 72)}
    <path d="M10 120 V46 Q85 14 160 46 V120 Q85 100 10 120 Z" fill="#e2c99a" ${sw}/>
    ${[0, 1, 2].map((row) => [24, 46, 68, 90, 112, 134].map((x) => `<rect x="${x + (row % 2) * 4}" y="${54 + row * 20}" width="12" height="14" rx="6" fill="#8a6a40"/>`).join('')).join('')}
    <path d="M10 50 Q85 20 160 50" stroke="#c4a46a" stroke-width="6" fill="none"/>
    ${flag(40, 34, '#c23b2c')}${flag(130, 34, '#c23b2c')}`);
}
function theatre(): string {
  return svg(160, 120, `${shadow(80, 114, 66)}
    ${[0, 1, 2, 3].map((k) => `<path d="M${14 + k * 10} ${100 - k * 16} Q80 ${60 - k * 20} ${146 - k * 10} ${100 - k * 16}" stroke="${O}" stroke-width="12" fill="none"/><path d="M${14 + k * 10} ${100 - k * 16} Q80 ${60 - k * 20} ${146 - k * 10} ${100 - k * 16}" stroke="#efe6d2" stroke-width="8" fill="none"/>`).join('')}
    <ellipse cx="80" cy="104" rx="30" ry="9" fill="#d8cdb2" ${sw}/>
    <text x="80" y="110" font-size="18" text-anchor="middle">🎭</text>`);
}
function aqueduct(): string {
  return svg(170, 120, `${shadow(85, 114, 76)}
    <rect x="6" y="20" width="158" height="16" fill="#d9c7a0" ${sw}/>
    <rect x="6" y="14" width="158" height="8" fill="#5aa0d8" ${sw}/>
    <path d="M6 36 H164 V114 H146 V70 Q132 50 118 70 V114 H98 V70 Q85 50 72 70 V114 H52 V70 Q38 50 24 70 V114 H6 Z" fill="#e6d4ae" ${sw}/>`);
}
function tent(c = '#c23b2c'): string {
  return svg(140, 120, `${shadow(70, 114, 56)}
    <path d="M10 112 L70 26 L130 112 Z" fill="#e8d6aa" ${sw}/>
    <path d="M70 26 L130 112 H96 Z" fill="${c}" opacity=".85"/>
    <path d="M58 112 L70 70 L82 112 Z" fill="#5a3a20" ${sw}/>
    ${flag(70, 26, c)}`);
}
function falls(): string {
  return svg(150, 140, `${shadow(75, 134, 60)}
    <path d="M10 132 L24 30 L60 10 L96 16 L132 34 L140 132 Z" fill="#8b8f86" ${sw}/>
    <path class="ow-fall" d="M56 20 Q74 16 92 22 L96 128 H52 Z" fill="#9fd8ff" ${sw}/>
    <path class="ow-fall-lines" d="M62 30 V120 M74 26 V124 M86 30 V120" stroke="#ffffff" stroke-width="4" stroke-dasharray="12 10"/>
    <ellipse cx="74" cy="128" rx="34" ry="8" fill="#ffffff" opacity=".8"/>`);
}
function storm(): string {
  return `<svg viewBox="0 -44 160 204" xmlns="http://www.w3.org/2000/svg">${shadow(80, 154, 66)}${castleBody(true)}
    <g class="ow-storm"><path d="M30 -10 Q36 -28 58 -24 Q70 -38 92 -28 Q114 -34 122 -16 Q140 -12 132 2 H34 Q20 0 30 -10 Z" fill="#4a4660" ${sw}/>
    <path class="ow-bolt" d="M86 2 L76 22 H88 L80 40" stroke="#ffe24a" stroke-width="4" fill="none"/></g></svg>`;
}
function stall(c: string): string {
  return svg(130, 120, `${shadow(65, 114, 50)}
    <rect x="20" y="70" width="90" height="42" fill="#b07a42" ${sw}/>
    <path d="M24 34 V70 M106 34 V70" stroke="${O}" stroke-width="6"/>
    <path d="M12 46 L22 24 H108 L118 46 Z" fill="#fff" ${sw}/>
    ${[0, 1, 2, 3, 4].map((k) => `<path d="M${22 + k * 21.2} 24 h10.6 L${32 + k * 21.6 + 4} 46 h-11 Z" fill="${c}"/>`).join('')}
    <path d="M12 46 L22 24 H108 L118 46 Z" fill="none" ${sw}/>
    <circle cx="44" cy="66" r="8" fill="#e8384a" ${sw}/><circle cx="64" cy="64" r="8" fill="#ffcf3a" ${sw}/><circle cx="84" cy="66" r="8" fill="#6fbb55" ${sw}/>`);
}
function chest(open: boolean): string {
  return svg(100, 90, `${shadow(50, 84, 34)}
    <rect x="18" y="42" width="64" height="40" rx="5" fill="#a0602e" ${sw}/>
    ${open
      ? `<path d="M18 42 L26 14 H74 L82 42" fill="#7a4520" ${sw}/><rect x="24" y="40" width="52" height="8" fill="#2b1d14"/>`
      : `<path d="M18 46 V34 Q50 14 82 34 V46 Z" fill="#b8703a" ${sw}/><circle class="ow-sparkle" cx="70" cy="26" r="3" fill="#fff"/>`}
    <path d="M18 56 H82" stroke="#e0b040" stroke-width="5"/>
    <rect x="44" y="50" width="12" height="14" rx="3" fill="#ffcf3a" ${sw}/>`);
}
function stone(scroll: boolean): string {
  return svg(90, 110, `${shadow(45, 104, 30)}
    <path d="M18 104 L22 30 Q45 6 68 30 L72 104 Z" fill="#9aa3ad" ${sw}/>
    <path d="M58 26 Q70 36 68 104 H60 Q62 50 52 24 Z" fill="#7a838d" opacity=".7"/>
    ${scroll
      ? `<rect x="30" y="46" width="30" height="34" rx="4" fill="#f5e6c0" ${sw}/><path d="M36 56 h18 M36 64 h18 M36 72 h12" stroke="#8a6a40" stroke-width="2.5"/>`
      : `<path class="ow-rune" d="M45 40 L34 62 H56 L45 84 M38 50 L52 50" stroke="#6fd0ff" stroke-width="5" fill="none" stroke-linecap="round"/>`}`);
}
function dock(): string {
  return svg(140, 120, `
    <rect x="10" y="74" width="80" height="20" fill="#9b6a3a" ${sw}/>
    ${[18, 42, 66, 86].map((x) => `<rect x="${x - 3}" y="90" width="6" height="22" fill="#6e4522" ${sw}/>`).join('')}
    <g class="ow-boat">
      <path d="M70 92 Q74 112 104 112 Q128 112 136 92 Z" fill="#c4553a" ${sw}/>
      <path d="M102 92 V26" stroke="${O}" stroke-width="4"/>
      <path d="M104 30 Q130 54 106 84 Z" fill="#fffaf0" ${sw}/>
      <path class="ow-flag" d="M102 26 h14 l-4 5 l4 5 h-14 Z" fill="#ffcf3a" ${sw}/>
    </g>`);
}

/** A building for a place to visit, or null to keep the emoji icon. */
export function poiArt(land: string, poi: { id: string; kind: string }, state: { done?: boolean }): { svg: string; w: number; h: number } | null {
  const id = poi.id;
  if (id === 'academy') return { svg: academy(), w: 1.9, h: 1.8 };
  if (id === 'keep') return { svg: castle(), w: 1.8, h: 1.8 };
  if (id === 'fortress') return { svg: pagodaFort(), w: 1.7, h: 1.9 };
  if (id === 'shrine') return { svg: torii(), w: 1.5, h: 1.4 };
  if (id === 'villa' || id === 'temple' || id === 'acropolis') return { svg: temple(id === 'acropolis' ? '#f4efe2' : '#f4efe2', id === 'villa' ? '#d0643a' : '#c9a24a'), w: 1.8, h: 1.6 };
  if (id === 'arena') return { svg: arena(), w: 1.9, h: 1.45 };
  if (id === 'theatre') return { svg: theatre(), w: 1.8, h: 1.35 };
  if (id === 'aqueduct') return { svg: aqueduct(), w: 1.9, h: 1.35 };
  if (id === 'camp') return { svg: tent(), w: 1.5, h: 1.3 };
  if (id === 'falls') return { svg: falls(), w: 1.6, h: 1.5 };
  if (id === 'citadel') return { svg: storm(), w: 1.9, h: 2.1 };
  if (poi.kind === 'merchant') return { svg: stall(land === 'isles' ? '#d23a2a' : land === 'aurelia' ? '#c8693a' : land === 'olympos' ? '#2f7fd6' : '#3f8a4a'), w: 1.4, h: 1.3 };
  if (poi.kind === 'chest') return { svg: chest(!!state.done), w: 0.9, h: 0.8 };
  if (poi.kind === 'stone') return { svg: stone(land !== 'ironhold'), w: 0.8, h: 1.0 };
  if (poi.kind === 'dock') return { svg: dock(), w: 1.5, h: 1.3 };
  return null;
}
