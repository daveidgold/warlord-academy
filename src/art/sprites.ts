/**
 * Original chunky-cartoon characters, drawn as inline SVG in code so the game stays one file.
 * Every sprite faces right in a 100x100 box with the ground at y=94.
 * Parts carry classes (.legs-near, .legs-far, .head, .tail, .wing, .arm) that CSS animates.
 */

const INK = '#2a1c14';
const SW = 3; // outline width

type Ears = 'pointy' | 'round' | 'tall' | 'none' | 'tiny';
type Tail = 'bushy' | 'thin' | 'short' | 'tuft' | 'long' | 'none';
type Snout = 'long' | 'short' | 'flat' | 'beakless';

interface Quad {
  kind: 'quad';
  fur: string; belly: string; dark?: string;
  body?: [number, number]; // rx, ry
  leg?: number; // leg length factor
  head?: number; // head radius
  ears?: Ears; tail?: Tail; snout?: Snout;
  extra?: string[]; // names of extra parts
}
interface Bird { kind: 'bird'; fur: string; belly: string; beak: string; owl?: boolean; crest?: string }
interface Biped { kind: 'biped'; fur: string; skin: string; outfit: string; monkey?: boolean; weapon?: string; hair?: string; mask?: boolean; grown?: boolean }
interface Other { kind: 'snake' | 'scorpion' | 'tortoise'; fur: string; belly: string; dark?: string }
type Spec = Quad | Bird | Biped | Other;

const SPECS: Record<string, Spec> = {
  // ----- friends -----
  fox: { kind: 'quad', fur: '#f07a2a', belly: '#fff3e0', dark: '#3a2618', ears: 'pointy', tail: 'bushy', snout: 'long', extra: ['socks', 'tailtip'] },
  eagle: { kind: 'bird', fur: '#7a4a22', belly: '#c08a4a', beak: '#f5c23b', crest: '#d9a441' },
  badger: { kind: 'quad', fur: '#8d8d93', belly: '#3a3a40', dark: '#26262b', body: [26, 15], leg: 0.7, ears: 'tiny', tail: 'short', snout: 'long', extra: ['badgerface'] },
  bear: { kind: 'quad', fur: '#8a5a33', belly: '#b9875c', dark: '#3d2617', body: [30, 20], head: 15, ears: 'round', tail: 'short', snout: 'short', extra: ['hump'] },
  macaque: { kind: 'biped', fur: '#b49a7a', skin: '#f08a8a', outfit: '#b49a7a', monkey: true },
  deer: { kind: 'quad', fur: '#b8723a', belly: '#f3dfc4', dark: '#4a2c16', body: [24, 15], leg: 1.35, head: 11, ears: 'tall', tail: 'tuft', snout: 'long', extra: ['spots', 'antlers'] },
  porcupine: { kind: 'quad', fur: '#4a3b33', belly: '#7a6655', dark: '#1e1612', body: [24, 16], leg: 0.6, head: 11, ears: 'tiny', tail: 'none', snout: 'short', extra: ['quills'] },
  ibex: { kind: 'quad', fur: '#9a7b56', belly: '#e6d6bc', dark: '#3e2f1e', body: [24, 16], leg: 1.15, head: 11, ears: 'pointy', tail: 'short', snout: 'long', extra: ['ibexhorns', 'beard'] },
  owl: { kind: 'bird', fur: '#8a6a4a', belly: '#e7d6b8', beak: '#e0b13a', owl: true },
  tortoise: { kind: 'tortoise', fur: '#8aa05a', belly: '#d9b85a', dark: '#5a4a24' },
  // ----- foes -----
  wolf: { kind: 'quad', fur: '#7d838c', belly: '#d7dade', dark: '#2a2d33', ears: 'pointy', tail: 'bushy', snout: 'long', extra: ['angry'] },
  fang: { kind: 'quad', fur: '#5b6068', belly: '#c4c8cc', dark: '#1f2226', body: [28, 18], head: 14, ears: 'pointy', tail: 'bushy', snout: 'long', extra: ['angry', 'helmet', 'scar'] },
  boar: { kind: 'quad', fur: '#5a3e2b', belly: '#7d5a40', dark: '#2a1c12', body: [28, 18], leg: 0.75, head: 14, ears: 'pointy', tail: 'thin', snout: 'flat', extra: ['tusks', 'angry', 'mohawk'] },
  raven: { kind: 'bird', fur: '#2b2b3a', belly: '#3d3d52', beak: '#3a3a44' },
  tanuki: { kind: 'quad', fur: '#8a6a4a', belly: '#d8c4a4', dark: '#2a1e14', body: [26, 18], leg: 0.75, ears: 'round', tail: 'bushy', snout: 'short', extra: ['mask', 'tailrings'] },
  seaeagle: { kind: 'bird', fur: '#3a2e28', belly: '#f2f0ea', beak: '#f2a922' },
  kurokiba: { kind: 'quad', fur: '#2c2a2e', belly: '#4a474e', dark: '#141316', body: [30, 20], head: 15, ears: 'round', tail: 'short', snout: 'short', extra: ['moon', 'angry', 'helmet'] },
  legionrat: { kind: 'quad', fur: '#8a7a6e', belly: '#cbbdb0', dark: '#2e2620', body: [20, 13], leg: 0.6, head: 10, ears: 'round', tail: 'long', snout: 'long', extra: ['angry', 'helmet'] },
  scorpion: { kind: 'scorpion', fur: '#d9a72e', belly: '#f2cf6b', dark: '#6a4a10' },
  taurox: { kind: 'quad', fur: '#3a2a20', belly: '#6a4e3a', dark: '#140e0a', body: [30, 20], head: 14, ears: 'tiny', tail: 'tuft', snout: 'flat', extra: ['bullhorns', 'angry', 'cape'] },
  viper: { kind: 'snake', fur: '#9a8a6a', belly: '#d8cba8', dark: '#3a3022' },
  jackal: { kind: 'quad', fur: '#c9a064', belly: '#f0e0c0', dark: '#4a3218', body: [22, 14], leg: 1.1, head: 11, ears: 'tall', tail: 'bushy', snout: 'long', extra: ['angry'] },
  leonix: { kind: 'quad', fur: '#e0a84a', belly: '#f3d79a', dark: '#5a3610', body: [29, 19], head: 14, ears: 'round', tail: 'tuft', snout: 'short', extra: ['mane', 'angry', 'helmet'] },
  vexmar: { kind: 'quad', fur: '#7a8a5a', belly: '#c9c08a', dark: '#2e3420', body: [25, 13], leg: 0.6, head: 13, ears: 'none', tail: 'long', snout: 'long', extra: ['scales', 'angry', 'crown', 'tongue'] },
  vexmar2: { kind: 'quad', fur: '#a04a3a', belly: '#e0a060', dark: '#3a1410', body: [25, 14], leg: 0.65, head: 14, ears: 'none', tail: 'long', snout: 'long', extra: ['scales', 'angry', 'crown', 'wings', 'tongue', 'spikes'] },
};

const HERO_OUTFIT: Record<string, Partial<Biped>> = {
  squire: { outfit: '#3b7bd8', weapon: 'sword' },
  archer: { outfit: '#3f8f4a', weapon: 'bow' },
  healer: { outfit: '#e8e2f5', weapon: 'staff' },
  ninja: { outfit: '#2e2e3e', weapon: 'shuriken', mask: true },
  mage: { outfit: '#6a3fb8', weapon: 'staff' },
  sage: { outfit: '#3fa0d8', weapon: 'staff' },
  seer: { outfit: '#1f2a5e', weapon: 'staff' },
  caller: { outfit: '#2f7a78', weapon: 'staff' },
};

export function heroSpec(role: string, grown: boolean): Biped {
  return { kind: 'biped', fur: '#5a3a22', skin: '#f2c49b', outfit: '#3b7bd8', hair: '#5a3a22', grown, ...HERO_OUTFIT[role] };
}

const o = (fill: string, extra = '') => `fill="${fill}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round" ${extra}`;
/** Storybook eye: white, coloured iris, pupil, two shines and a lid line. */
let curIris = '#4a3020';
const eye = (x: number, y: number, r = 4.2, angry = false) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="${Math.min(2, r * 0.36).toFixed(2)}"/>` +
  `<circle cx="${x + r * 0.22}" cy="${y + 0.3}" r="${r * 0.66}" fill="${curIris}"/>` +
  `<circle cx="${x + r * 0.25}" cy="${y + 0.3}" r="${r * 0.34}" fill="#14110e"/>` +
  `<circle cx="${x + r * 0.48}" cy="${y - r * 0.28}" r="${r * 0.24}" fill="#fff"/>` +
  `<circle cx="${x - r * 0.08}" cy="${y + r * 0.42}" r="${r * 0.11}" fill="#fff" opacity=".85"/>` +
  (angry ? `<path d="M${x - r - 1} ${y - r - 2} L${x + r + 1} ${y - r + 1.5}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`
    : `<path d="M${x - r * 0.9} ${y - r * 0.55} Q ${x} ${y - r * 1.25} ${x + r * 0.9} ${y - r * 0.55}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`);

/** Tiny five-point star centred on x,y. */
const star = (x: number, y: number, r: number, fill: string) => {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${(x + rr * Math.cos(a)).toFixed(1)} ${(y + rr * Math.sin(a)).toFixed(1)}`;
  }
  return `<path d="${d}Z" fill="${fill}"/>`;
};

/** Wizard colours per magic job: hat, darker shade, trim, and the charm on the hat. */
const WIZ: Record<string, { hat: string; shade: string; trim: string; charm: 'moon' | 'bolt' | 'eye' }> = {
  mage: { hat: '#6a3fc4', shade: '#3e2088', trim: '#f2c230', charm: 'moon' },
  sage: { hat: '#3f9ee0', shade: '#2266a8', trim: '#ffe24a', charm: 'bolt' },
  seer: { hat: '#232f6e', shade: '#131a44', trim: '#ffe9a8', charm: 'moon' },
  caller: { hat: '#2f8a86', shade: '#1a5552', trim: '#c8fff4', charm: 'eye' },
  mystic: { hat: '#3a4bb0', shade: '#1e2766', trim: '#f2c230', charm: 'eye' },
};

/** Little wizard collar with a glowing clasp, sitting under the chin. */
function mantle(c: string, trim: string, hx: number, hy: number, hr: number): string {
  const y = hy + hr * 0.78, w = hr * 0.95;
  return `<g class="mantle"><path d="M${hx - w} ${y} Q ${hx} ${y + hr * 0.55} ${hx + w} ${y} L ${hx + w * 0.8} ${y + hr * 0.42} Q ${hx} ${y + hr * 0.85} ${hx - w * 0.8} ${y + hr * 0.42} Z" ${o(c, 'stroke-width="2"')}/>` +
    `<path d="M${hx - w * 0.9} ${y + 1} Q ${hx} ${y + hr * 0.55} ${hx + w * 0.9} ${y + 1}" fill="none" stroke="${trim}" stroke-width="2"/>` +
    `<circle cx="${hx}" cy="${y + hr * 0.36}" r="${Math.max(2.4, hr * 0.17)}" fill="#7ae8ff" stroke="${INK}" stroke-width="1.4"/>` +
    `<circle cx="${hx - 0.8}" cy="${y + hr * 0.36 - 0.9}" r="0.9" fill="#fff"/></g>`;
}

/** Job outfit drawn on the head: hats, crowns, helmets and scarves. */
let curJob = '';
function jobGear(job: string, hx: number, hy: number, hr: number): string {
  const top = hy - hr;
  if (WIZ[job]) {
    const w = WIZ[job];
    const bw = hr + 7, by = top + 5; // brim half-width and brim line
    const tipX = hx + hr * 0.9, tipY = top - hr * 1.75;
    const cone = `M${hx - hr * 0.8} ${by} Q ${hx - hr * 0.3} ${top - hr * 0.6} ${hx + hr * 0.25} ${top - hr * 1.35} Q ${hx + hr * 0.6} ${top - hr * 1.95} ${tipX + 6} ${tipY + 2} Q ${tipX - 2} ${tipY + 6} ${hx + hr * 0.55} ${top - hr * 0.9} Q ${hx + hr * 0.6} ${top - hr * 0.2} ${hx + hr * 0.85} ${by} Z`;
    const charm = w.charm === 'moon'
      ? `<path d="M${tipX + 3} ${tipY - 3} a3.6 3.6 0 1 0 4.4 4.4 a2.8 2.8 0 1 1 -4.4 -4.4z" fill="${w.trim}" stroke="${INK}" stroke-width="1.2"/>`
      : w.charm === 'bolt'
        ? `<path d="M${hx + 2} ${top - hr * 1.05} l-3 5 h4 l-3 6" fill="none" stroke="${w.trim}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`
        : `<ellipse cx="${hx + 1}" cy="${top - hr * 0.7}" rx="3.6" ry="2.2" fill="#fff" stroke="${w.trim}" stroke-width="1.2"/><circle cx="${hx + 1}" cy="${top - hr * 0.7}" r="1.2" fill="${INK}"/>`;
    return `<g class="hat"><path d="${cone}" ${o(w.hat)}/>` +
      `<path d="M${hx - hr * 0.45} ${by - 2} Q ${hx - hr * 0.05} ${top - hr * 0.5} ${hx + hr * 0.3} ${top - hr * 1.2}" fill="none" stroke="#ffffff" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/>` +
      `<ellipse cx="${hx}" cy="${by}" rx="${bw}" ry="${hr * 0.28 + 2}" ${o(w.hat)}/>` +
      `<path d="M${hx - bw + 3} ${by + 1} Q ${hx} ${by + hr * 0.3 + 3} ${hx + bw - 3} ${by + 1}" fill="none" stroke="${w.shade}" stroke-width="2"/>` +
      `<path d="M${hx - hr * 0.78} ${by - 1} Q ${hx} ${by + 2} ${hx + hr * 0.83} ${by - 1} L ${hx + hr * 0.78} ${by - 5} Q ${hx} ${by - 2} ${hx - hr * 0.72} ${by - 5} Z" fill="${w.trim}" stroke="${INK}" stroke-width="1.4"/>` +
      `<rect x="${hx - 2.6}" y="${by - 5}" width="5.2" height="4.4" rx="1" fill="#fff3b0" stroke="${INK}" stroke-width="1.2"/>` +
      star(hx - hr * 0.25, top - hr * 0.35, 2.4, '#ffe066') + star(hx + hr * 0.3, top - hr * 0.95, 1.8, '#fff6c0') + charm + '</g>' + mantle(w.hat, w.trim, hx, hy, hr);
  }
  if (job === 'druid') {
    return `<g class="hat">${[-1, -0.5, 0, 0.5, 1].map((k) => {
      const x = hx + k * hr * 0.9, y = top + 3 + Math.abs(k) * 4;
      return `<path d="M${x} ${y} q ${-5 + k * 2} -8 ${k * 3} -12 q ${6 + k * 2} 5 ${-k * 3} 12 z" ${o('#5fae3a', 'stroke-width="2"')}/>`;
    }).join('')}<circle cx="${hx + hr * 0.2}" cy="${top + 1}" r="3" fill="#ff7aa8" stroke="${INK}" stroke-width="1.5"/></g>` + mantle('#3f8f3a', '#c9e86a', hx, hy, hr);
  }
  if (job === 'shield') {
    return `<g class="hat"><path d="M${hx - hr - 1} ${hy - 2} A ${hr + 1} ${hr + 1} 0 0 1 ${hx + hr + 1} ${hy - 2} Z" ${o('#9aa3ad')}/>` +
      `<path d="M${hx - hr - 1} ${hy - 2} H ${hx + hr + 1}" stroke="#6b737c" stroke-width="3"/><path d="M${hx} ${top - 1} q 3 -9 11 -10" fill="none" stroke="#3f6fb6" stroke-width="5" stroke-linecap="round"/></g>`;
  }
  if (job === 'swift') {
    const ny = hy + hr * 0.85;
    return `<g class="scarf"><path d="M${hx - hr * 0.8} ${ny - 3} Q ${hx} ${ny + 4} ${hx + hr * 0.8} ${ny - 3} L ${hx + hr * 0.8} ${ny + 3} Q ${hx} ${ny + 10} ${hx - hr * 0.8} ${ny + 3} Z" ${o('#e8384a', 'stroke-width="2"')}/>` +
      `<path d="M${hx - hr * 0.7} ${ny + 1} q -10 2 -18 -4 l 2 7 q 8 4 16 1 z" ${o('#e8384a', 'stroke-width="2"')}/></g>`;
  }
  return '';
}

function quad(q: Quad): string {
  const [bw, bh] = q.body ?? [26, 16];
  const lf = q.leg ?? 1;
  const hr = q.head ?? 12;
  const ex = new Set(q.extra ?? []);
  const angry = ex.has('angry');
  const by = 94 - 26 * lf - bh * 0.55; // body centre y
  const bx = q.tail === 'long' ? 50 : 46;
  const legTop = by + bh * 0.3;
  const legH = 94 - legTop;
  const leg = (x: number, fill: string, cls: string) =>
    `<g class="${cls}"><rect x="${x - 4.5}" y="${legTop}" width="9" height="${legH}" rx="4.5" ${o(fill)}/>` +
    (ex.has('socks') ? `<rect x="${x - 4.5}" y="${94 - 7}" width="9" height="7" rx="3.5" fill="${q.dark}" stroke="${INK}" stroke-width="2"/>` : '') + '</g>';
  const backX = bx - bw * 0.6, frontX = bx + bw * 0.55;
  const hx = bx + bw * 0.85 + hr * 0.35, hy = by - bh * 0.55 - (q.snout === 'flat' ? 0 : 2);
  let s = '';
  // tail (behind)
  const tx = bx - bw * 0.95, ty = by - bh * 0.2;
  if (q.tail === 'bushy') s += `<g class="tail"><path d="M${tx + 4} ${ty} C ${tx - 14} ${ty - 6}, ${tx - 22} ${ty - 22}, ${tx - 10} ${ty - 28} C ${tx - 6} ${ty - 16}, ${tx + 2} ${ty - 10}, ${tx + 8} ${ty - 6} Z" ${o(q.fur)}/>` +
    (ex.has('tailtip') ? `<path d="M${tx - 10} ${ty - 28} C ${tx - 18} ${ty - 22}, ${tx - 17} ${ty - 16}, ${tx - 14} ${ty - 13} C ${tx - 10} ${ty - 18}, ${tx - 8} ${ty - 22}, ${tx - 10} ${ty - 28} Z" fill="#fff" stroke="${INK}" stroke-width="2"/>` : '') +
    (ex.has('tailrings') ? `<path d="M${tx - 12} ${ty - 12} l6 -3 M${tx - 16} ${ty - 20} l6 -2" stroke="${q.dark}" stroke-width="4" stroke-linecap="round"/>` : '') + '</g>';
  if (q.tail === 'thin') s += `<g class="tail"><path d="M${tx + 4} ${ty} q -8 -2 -9 -9 q 3 2 5 -1" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`;
  if (q.tail === 'long') s += `<g class="tail"><path d="M${tx + 6} ${ty + 2} C ${tx - 8} ${ty + 4}, ${tx - 18} ${ty + 14}, ${tx - 26} ${ty + 10} C ${tx - 16} ${ty + 6}, ${tx - 8} ${ty - 4}, ${tx + 6} ${ty - 6} Z" ${o(q.fur)}/></g>`;
  if (q.tail === 'short') s += `<g class="tail"><ellipse cx="${tx + 2}" cy="${ty - 2}" rx="6" ry="5" ${o(q.fur)}/></g>`;
  if (q.tail === 'tuft') s += `<g class="tail"><path d="M${tx + 4} ${ty} q -10 2 -12 12" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="${tx - 8}" cy="${ty + 13}" r="4" ${o(q.dark ?? q.fur)}/></g>`;
  if (ex.has('wings')) s += `<g class="wing"><path d="M${bx - 4} ${by - bh * 0.6} L ${bx - 24} ${by - bh - 30} L ${bx - 10} ${by - bh - 20} L ${bx - 2} ${by - bh - 32} L ${bx + 6} ${by - bh - 18} L ${bx + 14} ${by - bh * 0.6} Z" ${o('#5a1e1a')}/></g>`;
  if (ex.has('cape')) s += `<path d="M${bx + bw * 0.4} ${by - bh * 0.8} Q ${bx - bw * 0.2} ${by - bh * 0.4} ${bx - bw * 0.9} ${by + bh * 0.4} L ${bx - bw * 0.3} ${by + bh * 0.2} Z" ${o('#b8262a')}/>`;
  // far legs
  s += leg(backX + 6, q.dark ?? q.fur, 'legs-far') + leg(frontX + 6, q.dark ?? q.fur, 'legs-far');
  // body
  s += `<g class="body"><ellipse cx="${bx}" cy="${by}" rx="${bw}" ry="${bh}" ${o(q.fur)}/>` +
    `<path d="M${bx - bw * 0.7} ${by + bh * 0.45} Q ${bx} ${by + bh * 1.05} ${bx + bw * 0.75} ${by + bh * 0.4}" fill="${q.belly}" stroke="none"/>`;
  if (ex.has('hump')) s += `<path d="M${bx + bw * 0.1} ${by - bh * 0.85} q ${bw * 0.35} -10 ${bw * 0.7} 0" ${o(q.fur)}/>`;
  if (ex.has('spots')) s += [[-8, -5], [2, -8], [-14, 2], [8, -2]].map(([dx, dy]) => `<circle cx="${bx + dx}" cy="${by + dy}" r="2.4" fill="#fff6e6"/>`).join('');
  if (ex.has('scales')) s += [-14, -4, 6, 16].map((dx) => `<path d="M${bx + dx} ${by - bh + 1} l4 -6 l4 6" ${o(q.dark ?? q.fur, 'stroke-width="2"')}/>`).join('');
  if (ex.has('spikes')) s += [-18, -8, 2, 12].map((dx) => `<path d="M${bx + dx} ${by - bh + 2} l5 -11 l5 11" ${o('#f0c040', 'stroke-width="2"')}/>`).join('');
  if (ex.has('quills')) s += Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI * (0.95 + i * 0.1), r1 = bh * 0.7, r2 = bh + 14;
    return `<path d="M${bx + Math.cos(a) * bw * 0.8} ${by + Math.sin(a) * r1} L${bx + Math.cos(a) * (bw + 10)} ${by + Math.sin(a) * r2}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M${bx + Math.cos(a) * bw * 0.8} ${by + Math.sin(a) * r1} L${bx + Math.cos(a) * (bw + 9)} ${by + Math.sin(a) * (r2 - 1)}" stroke="${i % 2 ? '#f4efe6' : '#3a2e28'}" stroke-width="2.6" stroke-linecap="round"/>`;
  }).join('');
  s += '</g>';
  // near legs
  s += leg(backX, q.fur, 'legs-near') + leg(frontX, q.fur, 'legs-near');
  // head
  let hd = '';
  const earL = hx - hr * 0.45, earR = hx + hr * 0.25;
  if (q.ears === 'pointy') hd += [earL, earR].map((x) => `<path d="M${x - 5} ${hy - hr * 0.6} L${x} ${hy - hr - 9} L${x + 5} ${hy - hr * 0.6} Z" ${o(q.fur)}/><path d="M${x - 2} ${hy - hr * 0.75} L${x} ${hy - hr - 4} L${x + 2} ${hy - hr * 0.75} Z" fill="${q.dark ?? INK}"/>`).join('');
  if (q.ears === 'tall') hd += [earL, earR].map((x) => `<ellipse cx="${x}" cy="${hy - hr - 4}" rx="4" ry="9" ${o(q.fur)}/>`).join('');
  if (q.ears === 'round') hd += [earL, earR].map((x) => `<circle cx="${x}" cy="${hy - hr * 0.85}" r="5" ${o(q.fur)}/><circle cx="${x}" cy="${hy - hr * 0.85}" r="2.2" fill="${q.dark ?? INK}"/>`).join('');
  if (q.ears === 'tiny') hd += `<circle cx="${earL}" cy="${hy - hr * 0.9}" r="3.2" ${o(q.fur)}/>`;
  if (ex.has('mane')) hd += `<circle cx="${hx - 2}" cy="${hy}" r="${hr + 8}" ${o('#a8551e')}/>` + Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return `<circle cx="${hx - 2 + Math.cos(a) * (hr + 7)}" cy="${hy + Math.sin(a) * (hr + 7)}" r="5" fill="#a8551e"/>`;
  }).join('');
  if (ex.has('ibexhorns')) hd += `<path d="M${hx - 4} ${hy - hr + 2} C ${hx - 16} ${hy - hr - 18}, ${hx - 30} ${hy - hr - 8}, ${hx - 26} ${hy + 2}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M${hx - 4} ${hy - hr + 2} C ${hx - 16} ${hy - hr - 18}, ${hx - 30} ${hy - hr - 8}, ${hx - 26} ${hy + 2}" fill="none" stroke="#c9b48a" stroke-width="4.5" stroke-linecap="round"/>`;
  if (ex.has('antlers')) hd += `<path d="M${hx - 3} ${hy - hr} l-3 -12 l-6 -4 M${hx - 6} ${hy - hr - 10} l5 -6 M${hx + 3} ${hy - hr} l2 -12 l6 -4" fill="none" stroke="#6a4a2a" stroke-width="3.5" stroke-linecap="round"/>`;
  if (ex.has('bullhorns')) hd += `<path d="M${hx - 8} ${hy - hr + 4} q -10 -4 -8 -16 M${hx + 6} ${hy - hr + 4} q 8 -6 4 -16" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${hx - 8} ${hy - hr + 4} q -10 -4 -8 -16 M${hx + 6} ${hy - hr + 4} q 8 -6 4 -16" fill="none" stroke="#efe6d0" stroke-width="3.5" stroke-linecap="round"/>`;
  hd += `<circle cx="${hx}" cy="${hy}" r="${hr}" ${o(q.fur)}/>`;
  if (ex.has('moon')) s += `<path d="M${bx + bw * 0.45} ${by - 4} q 6 6 12 0" fill="none" stroke="#f3ecd6" stroke-width="4" stroke-linecap="round"/>`;
  // snout
  const sx = hx + hr * 0.7;
  if (q.snout === 'long') hd += `<path d="M${hx + 2} ${hy - 3} Q ${sx + 10} ${hy - 2} ${sx + 12} ${hy + 4} Q ${sx + 4} ${hy + 9} ${hx + 2} ${hy + 8} Z" ${o(q.belly)}/><circle cx="${sx + 12}" cy="${hy + 3}" r="3" fill="${INK}"/>`;
  if (q.snout === 'short') hd += `<ellipse cx="${sx + 2}" cy="${hy + 4}" rx="7" ry="5.5" ${o(q.belly)}/><ellipse cx="${sx + 6}" cy="${hy + 2}" rx="2.6" ry="2" fill="${INK}"/>`;
  if (q.snout === 'flat') hd += `<ellipse cx="${sx + 4}" cy="${hy + 4}" rx="5.5" ry="6.5" ${o('#d89a8a')}/><circle cx="${sx + 3.5}" cy="${hy + 2.5}" r="1.3" fill="${INK}"/><circle cx="${sx + 5.5}" cy="${hy + 5.5}" r="1.3" fill="${INK}"/>`;
  if (ex.has('badgerface')) hd += `<path d="M${hx - hr * 0.2} ${hy - hr} Q ${hx + 6} ${hy - 4} ${sx + 10} ${hy + 1}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
  if (ex.has('mask')) hd += `<ellipse cx="${hx + 4}" cy="${hy - 1}" rx="8" ry="5" fill="${q.dark}"/>`;
  if (ex.has('tusks')) hd += `<path d="M${sx} ${hy + 8} q 4 -2 3 -9" fill="#fffbe6" stroke="${INK}" stroke-width="2"/>`;
  if (ex.has('mohawk')) hd += `<path d="M${hx - 8} ${hy - hr + 1} l3 -7 l3 5 l3 -7 l3 5 l3 -6 l2 8" ${o(q.dark ?? INK, 'stroke-width="2"')}/>`;
  if (ex.has('beard')) hd += `<path d="M${sx + 2} ${hy + 8} l-2 8 l-4 -6" ${o(q.dark ?? INK, 'stroke-width="2"')}/>`;
  if (ex.has('tongue')) hd += `<path d="M${sx + 12} ${hy + 6} l8 1 l3 -3 m-3 3 l3 3" fill="none" stroke="#e0405a" stroke-width="2.4" stroke-linecap="round"/>`;
  if (ex.has('scar')) hd += `<path d="M${hx - 6} ${hy - 8} l6 10" stroke="#e8c8c8" stroke-width="2.2" stroke-linecap="round"/>`;
  hd += eye(hx + hr * 0.3, hy - hr * 0.2, Math.max(3.4, hr * 0.33), angry);
  if (ex.has('helmet')) hd += `<path d="M${hx - hr - 1} ${hy - 2} A ${hr + 1} ${hr + 1} 0 0 1 ${hx + hr + 1} ${hy - 2} Z" ${o('#9aa3ad')}/><path d="M${hx - 2} ${hy - hr - 1} q 2 -10 10 -10" fill="none" stroke="#c0302a" stroke-width="5" stroke-linecap="round"/>`;
  if (ex.has('crown')) hd += `<path d="M${hx - 9} ${hy - hr + 2} l2 -10 l4 6 l3 -8 l3 8 l4 -6 l2 10 Z" ${o('#f2c230', 'stroke-width="2"')}/>`;
  hd += jobGear(curJob, hx, hy, hr);
  s += `<g class="head">${hd}</g>`;
  return s;
}

function bird(b: Bird): string {
  const cx = 48, cy = 62;
  let s = `<g class="legs-near"><path d="M${cx - 6} 82 v10 m-4 0 h8 M${cx + 6} 82 v10 m-4 0 h8" stroke="#e0a030" stroke-width="3.5" stroke-linecap="round"/></g>`;
  s += `<g class="tail"><path d="M${cx - 16} 72 L ${cx - 32} 86 L ${cx - 20} 88 L ${cx - 10} 80 Z" ${o(b.fur)}/></g>`;
  s += `<g class="body"><ellipse cx="${cx}" cy="${cy}" rx="${b.owl ? 24 : 20}" ry="${b.owl ? 26 : 24}" ${o(b.fur)}/>` +
    `<ellipse cx="${cx + 6}" cy="${cy + 6}" rx="${b.owl ? 15 : 11}" ry="${b.owl ? 17 : 15}" fill="${b.belly}"/>` +
    (b.owl ? [[2, 4], [8, 10], [4, 16], [12, 2]].map(([dx, dy]) => `<path d="M${cx + dx} ${cy + dy} l2 2 l2 -2" fill="none" stroke="#8a6a4a" stroke-width="1.6"/>`).join('') : '') + '</g>';
  s += `<g class="wing"><path d="M${cx - 8} ${cy - 10} Q ${cx - 30} ${cy - 2} ${cx - 22} ${cy + 22} Q ${cx - 8} ${cy + 14} ${cx + 2} ${cy - 2} Z" ${o(b.fur)}/></g>`;
  let hd = '';
  if (b.owl) {
    hd += `<path d="M${cx - 12} ${cy - 30} l-4 -10 l9 5 Z M${cx + 14} ${cy - 30} l4 -10 l-9 5 Z" ${o(b.fur, 'stroke-width="2"')}/>`;
    hd += `<ellipse cx="${cx + 1}" cy="${cy - 22}" rx="20" ry="16" ${o(b.fur)}/>`;
    hd += `<ellipse cx="${cx - 6}" cy="${cy - 22}" rx="8" ry="7.5" fill="${b.belly}"/><ellipse cx="${cx + 9}" cy="${cy - 22}" rx="8" ry="7.5" fill="${b.belly}"/>`;
    hd += `<circle cx="${cx - 6}" cy="${cy - 22}" r="5.2" fill="#f5c623" stroke="${INK}" stroke-width="2"/><circle cx="${cx - 5}" cy="${cy - 22}" r="2.8" fill="${INK}"/><circle cx="${cx - 4}" cy="${cy - 24}" r="1" fill="#fff"/>`;
    hd += `<circle cx="${cx + 9}" cy="${cy - 22}" r="5.2" fill="#f5c623" stroke="${INK}" stroke-width="2"/><circle cx="${cx + 10}" cy="${cy - 22}" r="2.8" fill="${INK}"/><circle cx="${cx + 11}" cy="${cy - 24}" r="1" fill="#fff"/>`;
    hd += `<path d="M${cx + 0.5} ${cy - 18} l3 6 l3 -6 Z" ${o(b.beak, 'stroke-width="2"')}/>`;
    hd += `<path d="M${cx - 13} ${cy - 29} Q ${cx - 6} ${cy - 32} ${cx + 1} ${cy - 26} Q ${cx + 8} ${cy - 32} ${cx + 16} ${cy - 29}" fill="none" stroke="#f6efe0" stroke-width="2.6" stroke-linecap="round"/>`;
    hd += `<circle cx="${cx - 7.5}" cy="${cy - 20}" r=".7" fill="#fff"/><circle cx="${cx + 7.5}" cy="${cy - 20}" r=".7" fill="#fff"/>`;
  } else {
    hd += `<circle cx="${cx + 8}" cy="${cy - 26}" r="13" ${o(b.fur)}/>`;
    if (b.belly === '#f2f0ea') hd = `<circle cx="${cx + 8}" cy="${cy - 26}" r="13" ${o('#f2f0ea')}/>`; // white-headed sea eagle look
    if (b.crest) hd += `<path d="M${cx - 2} ${cy - 34} q 6 -6 12 -2" fill="none" stroke="${b.crest}" stroke-width="4" stroke-linecap="round"/>`;
    hd += `<path d="M${cx + 18} ${cy - 30} Q ${cx + 32} ${cy - 28} ${cx + 28} ${cy - 18} Q ${cx + 24} ${cy - 22} ${cx + 18} ${cy - 21} Z" ${o(b.beak)}/>`;
    hd += eye(cx + 12, cy - 29, 3.8, b.fur === '#2b2b3a' || b.belly === '#f2f0ea');
  }
  hd += b.owl ? jobGear(curJob, cx + 1, cy - 24, 17) : jobGear(curJob, cx + 8, cy - 26, 13);
  s += `<g class="head">${hd}</g>`;
  return s;
}

function biped(p: Biped): string {
  const g = p.grown ? 1.12 : 1;
  const top = p.grown ? 10 : 18;
  const cx = 50;
  let s = '';
  // legs
  s += `<g class="legs-far"><rect x="${cx - 2}" y="70" width="9" height="24" rx="4" ${o(p.monkey ? p.fur : '#5a4636')}/></g>`;
  if (p.monkey) s += `<g class="tail"><path d="M${cx - 12} 70 q -16 4 -14 -14 q 2 -6 6 -4" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M${cx - 12} 70 q -16 4 -14 -14 q 2 -6 6 -4" fill="none" stroke="${p.fur}" stroke-width="3.5" stroke-linecap="round"/></g>`;
  // body
  s += `<g class="body"><path d="M${cx - 14} ${48 + top * 0.2} Q ${cx} ${40 + top * 0.2} ${cx + 14} ${48 + top * 0.2} L ${cx + 15} 76 Q ${cx} 80 ${cx - 15} 76 Z" ${o(p.outfit)}/>`;
  if (!p.monkey) s += `<path d="M${cx - 15} 70 L ${cx + 15} 70" stroke="#6a4a2a" stroke-width="4"/>`;
  if (p.monkey) s += `<ellipse cx="${cx + 2}" cy="64" rx="8" ry="9" fill="#d8c2a6"/>`;
  s += '</g>';
  s += `<g class="legs-near"><rect x="${cx - 9}" y="72" width="9" height="22" rx="4" ${o(p.monkey ? p.fur : '#6a5442')}/></g>`;
  // weapon arm
  let arm = `<rect x="${cx + 6}" y="${52 + top * 0.2}" width="8" height="20" rx="4" ${o(p.monkey ? p.fur : p.outfit)} transform="rotate(-30 ${cx + 10} ${54 + top * 0.2})"/>`;
  if (p.weapon === 'sword') arm += `<path d="M${cx + 20} 64 L ${cx + 34} 38" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M${cx + 20} 64 L ${cx + 34} 38" stroke="#dfe6ee" stroke-width="3" stroke-linecap="round"/><path d="M${cx + 16} 60 l9 5" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  if (p.weapon === 'bow') arm += `<path d="M${cx + 24} 36 Q ${cx + 40} 56 ${cx + 24} 76" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M${cx + 24} 36 Q ${cx + 40} 56 ${cx + 24} 76" fill="none" stroke="#a8743a" stroke-width="3" stroke-linecap="round"/><path d="M${cx + 24} 36 L ${cx + 24} 76" stroke="#f3f3f3" stroke-width="1.2"/>`;
  if (p.weapon === 'staff') arm += `<path d="M${cx + 20} 90 L ${cx + 26} 30" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M${cx + 20} 90 L ${cx + 26} 30" stroke="#a8743a" stroke-width="3" stroke-linecap="round"/><circle cx="${cx + 26}" cy="28" r="11" fill="#8fe3ff" opacity=".28"/><path d="M${cx + 20} 34 q -2 -8 6 -12 M${cx + 32} 34 q 2 -8 -6 -12" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><circle cx="${cx + 26}" cy="28" r="5.5" ${o('#bff3ff', 'stroke-width="2"')}/><circle cx="${cx + 24.5}" cy="26.5" r="1.6" fill="#fff"/>`;
  if (p.weapon === 'shuriken') arm += `<path d="M${cx + 26} 52 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 Z" ${o('#c9ced6', 'stroke-width="2"')}/>`;
  s += `<g class="arm">${arm}</g>`;
  if (p.weapon === 'sword') s += `<g class="shield"><ellipse cx="${cx - 12}" cy="${62}" rx="9" ry="11" ${o('#c0392b')}/><path d="M${cx - 12} 54 v16 M${cx - 19} 62 h14" stroke="#f2c230" stroke-width="3"/></g>`;
  // head
  const hy = 24 + top * 0.6, hr = 15 * g;
  let hd = '';
  if (p.monkey) {
    hd += `<circle cx="${cx}" cy="${hy}" r="${hr + 3}" ${o(p.fur)}/><circle cx="${cx - hr}" cy="${hy}" r="5" ${o(p.skin)}/>`;
    hd += `<ellipse cx="${cx + 3}" cy="${hy + 2}" rx="${hr * 0.72}" ry="${hr * 0.66}" ${o(p.skin, 'stroke-width="2"')}/>`;
    hd += eye(cx - 1, hy - 1, 3.2) + eye(cx + 8, hy - 1, 3.2);
    hd += `<path d="M${cx + 1} ${hy + 7} q 3 2 6 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
  } else {
    hd += `<circle cx="${cx}" cy="${hy}" r="${hr}" ${o(p.skin)}/>`;
    hd += `<path d="M${cx - hr} ${hy - 2} Q ${cx - hr + 2} ${hy - hr - 6} ${cx + 2} ${hy - hr - 2} Q ${cx + hr + 4} ${hy - hr} ${cx + hr} ${hy - 4} Q ${cx + 4} ${hy - 10} ${cx - hr} ${hy - 2} Z" ${o(p.hair ?? INK)}/>`;
    if (p.mask) hd += `<path d="M${cx - hr} ${hy + 2} L ${cx + hr} ${hy + 2} L ${cx + hr - 2} ${hy + 10} Q ${cx} ${hy + hr + 2} ${cx - hr + 2} ${hy + 10} Z" fill="#2e2e3e" stroke="${INK}" stroke-width="2"/><path d="M${cx - hr} ${hy - 6} L ${cx + hr} ${hy - 6}" stroke="#c0302a" stroke-width="4"/>`;
    curIris = '#3b82c4';
    hd += eye(cx + 1.5, hy, 4.2) + eye(cx + 11, hy, 4.2);
    curIris = '#4a3020';
    hd += `<path d="M${cx - 2.5} ${hy - 6.5} q 4 -2.5 8 -0.5 M${cx + 7} ${hy - 7} q 4 -2 8 0.5" fill="none" stroke="${p.hair ?? INK}" stroke-width="2" stroke-linecap="round"/>`;
    if (!p.mask) hd += `<circle cx="${cx - 4}" cy="${hy + 3}" r=".8" fill="#b07050"/><circle cx="${cx - 1.5}" cy="${hy + 4.5}" r=".8" fill="#b07050"/>`;
    if (!p.mask) hd += `<path d="M${cx + 3} ${hy + 7} q 4 3 8 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><circle cx="${cx - 3}" cy="${hy + 5}" r="2.6" fill="#f29a8a" opacity=".7"/>`;
  }
  hd += jobGear(curJob, cx + 1, WIZ[curJob] && !p.monkey ? hy - 4 : hy, p.monkey ? hr + 2 : hr);
  s += `<g class="head">${hd}</g>`;
  return s;
}

function other(x: Other): string {
  if (x.kind === 'snake') {
    return `<g class="body"><path d="M14 88 C 30 70, 50 98, 64 80 C 74 66, 62 52, 70 40" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round"/>` +
      `<path d="M14 88 C 30 70, 50 98, 64 80 C 74 66, 62 52, 70 40" fill="none" stroke="${x.fur}" stroke-width="10" stroke-linecap="round"/>` +
      `<path d="M22 82 l4 3 M38 86 l4 0 M56 84 l3 -3" stroke="${x.dark}" stroke-width="4" stroke-linecap="round"/></g>` +
      `<g class="head"><ellipse cx="76" cy="36" rx="13" ry="10" ${o(x.fur)}/><path d="M84 32 l3 -6 l2 6" ${o(x.belly, 'stroke-width="2"')}/>` +
      `<path d="M88 40 l8 1 l3 -3 m-3 3 l3 3" fill="none" stroke="#e0405a" stroke-width="2.4" stroke-linecap="round"/>${eye(78, 33, 3.6, true)}` +
      `<path d="M66 28 l8 -3 l8 3" ${o('#9aa3ad', 'stroke-width="2"')}/></g>`;
  }
  if (x.kind === 'scorpion') {
    return `<g class="legs-far"><path d="M30 80 l-8 10 M40 82 l-4 11 M54 82 l4 11 M62 80 l8 10" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>` +
      `<g class="tail"><path d="M28 72 C 8 66, 10 36, 30 30 C 40 28, 44 38, 38 42" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>` +
      `<path d="M28 72 C 8 66, 10 36, 30 30 C 40 28, 44 38, 38 42" fill="none" stroke="${x.fur}" stroke-width="8" stroke-linecap="round"/>` +
      `<path d="M38 42 l6 6 l-8 0 Z" ${o('#3a2a10', 'stroke-width="2"')}/></g>` +
      `<g class="body"><ellipse cx="46" cy="74" rx="22" ry="11" ${o(x.fur)}/><path d="M36 66 v16 M46 64 v20 M56 66 v16" stroke="${x.dark}" stroke-width="2"/></g>` +
      `<g class="arm"><path d="M64 72 Q 76 64 82 70" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M80 62 q 12 -2 12 8 q -6 -2 -10 2 q 6 4 0 8 q -10 -4 -2 -18 Z" ${o(x.fur)}/></g>` +
      `<g class="head">${eye(66, 70, 3, true)}</g>`;
  }
  // tortoise
  return `<g class="legs-far"><rect x="56" y="76" width="9" height="16" rx="4" ${o(x.fur)}/><rect x="28" y="76" width="9" height="16" rx="4" ${o(x.fur)}/></g>` +
    `<g class="tail"><path d="M18 80 l-6 2 l6 3" ${o(x.fur, 'stroke-width="2"')}/></g>` +
    `<g class="head"><ellipse cx="80" cy="68" rx="11" ry="9" ${o(x.fur)}/>${eye(83, 65, 3.4)}${jobGear(curJob, 80, 66, 10)}<path d="M84 72 q 3 2 6 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>` +
    `<g class="body"><path d="M14 82 Q 18 44 48 44 Q 78 44 80 82 Z" ${o(x.belly)}/>` +
    `<path d="M48 48 l-10 10 l10 10 l10 -10 Z M28 62 l10 -4 M68 62 l-10 -4 M22 78 l12 -10 M74 78 l-12 -10 M48 68 v12" fill="none" stroke="${x.dark}" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<path d="M12 82 H 84" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>` +
    `<g class="legs-near"><rect x="62" y="78" width="10" height="15" rx="4" ${o(x.fur)}/><rect x="22" y="78" width="10" height="15" rx="4" ${o(x.fur)}/></g>`;
}

const cache = new Map<string, string>();

/** SVG markup for a character, or '' if we have no art for it (falls back to emoji). */
export function spriteSvg(id: string, opts: { role?: string; job?: string; grown?: boolean } = {}): string {
  const key = `${id}|${opts.role ?? ''}|${opts.job ?? ''}|${opts.grown ? 1 : 0}`;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  const spec: Spec | undefined = id === 'hero' ? heroSpec(opts.role ?? 'squire', !!opts.grown) : SPECS[id];
  let out = '';
  if (spec) {
    curJob = opts.job ?? (id === 'hero' ? opts.role ?? '' : '');
    const inner = spec.kind === 'quad' ? quad(spec) : spec.kind === 'bird' ? bird(spec) : spec.kind === 'biped' ? biped(spec) : other(spec);
    curJob = '';
    out = `<svg class="sprite k-${spec.kind}" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
  }
  cache.set(key, out);
  return out;
}

export const hasSprite = (id: string) => id === 'hero' || id in SPECS;
export const SPRITE_IDS = Object.keys(SPECS);
