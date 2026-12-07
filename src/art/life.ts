/**
 * Ambient life for the painted overworld: butterflies, birds, jumping fish,
 * drifting petals or leaves, and soft cloud shadows. Pure CSS animation on a
 * handful of elements, so it stays light on phones.
 */
import { rngFor } from './world';

const O = '#2b1d14';
const el = (cls: string, style: string, html: string) => {
  const d = document.createElement('div');
  d.className = cls;
  d.setAttribute('style', style);
  d.innerHTML = html;
  return d;
};

const butterfly = (c: string) => `<svg viewBox="0 0 40 30"><g class="wing l"><path d="M20 15 Q6 0 4 10 Q2 20 20 16Z" fill="${c}" stroke="${O}" stroke-width="2"/></g><g class="wing r"><path d="M20 15 Q34 0 36 10 Q38 20 20 16Z" fill="${c}" stroke="${O}" stroke-width="2"/></g><path d="M20 8 V24" stroke="${O}" stroke-width="3" stroke-linecap="round"/></svg>`;
const bird = (c: string) => `<svg viewBox="0 0 40 20"><path class="flap" d="M2 8 Q10 0 20 10 Q30 0 38 8" stroke="${c}" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`;
const fish = (c: string) => `<svg viewBox="0 0 40 24"><path d="M6 12 Q18 0 32 12 Q18 24 6 12Z M32 12 L40 4 V20Z" fill="${c}" stroke="${O}" stroke-width="2"/><circle cx="12" cy="10" r="2" fill="${O}"/></svg>`;

const COLORS: Record<string, { fly: string[]; bird: string; fish: string; fall?: string[]; fallKind?: string }> = {
  ironhold: { fly: ['#ffd84a', '#ff9a3a', '#ffffff'], bird: '#3a3a4a', fish: '#e8a03a', fall: ['#e8a03a', '#c4553a', '#8fbf4a'], fallKind: 'leaf' },
  isles: { fly: ['#ffb3d1', '#9fd8ff', '#ffd84a'], bird: '#2a2a3a', fish: '#ff7a3a', fall: ['#ffc4da', '#ffb0cc', '#fff0f6'], fallKind: 'petal' },
  aurelia: { fly: ['#ffcf3a', '#ffffff', '#ff8a3a'], bird: '#3a3030', fish: '#c0c8d0' },
  olympos: { fly: ['#7fb7ff', '#ffffff', '#ffd84a'], bird: '#ffffff', fish: '#9ab8d0', fall: ['#ffffff'], fallKind: 'feather' },
};

export function lifeFor(land: string, map: string[], reduced: boolean): { world: HTMLElement[]; view: HTMLElement[] } {
  if (reduced) return { world: [], view: [] };
  const C = COLORS[land] ?? COLORS.ironhold;
  const H = map.length, W = map[0].length;
  const r = rngFor(W, H, land.length);
  const tiles = (test: (c: string, x: number, y: number) => boolean) => {
    const out: [number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (test(map[y][x], x, y)) out.push([x, y]);
    return out;
  };
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const world: HTMLElement[] = [];
  const view: HTMLElement[] = [];

  // Butterflies near flowers or grass.
  const meadow = tiles((c) => c === ',' || c === '.');
  const flowersAt = tiles((c) => c === ',');
  for (let k = 0; k < 5 && meadow.length; k++) {
    const [x, y] = pick(flowersAt.length && k < 3 ? flowersAt : meadow);
    world.push(el('ow-bfly', `--x:${x};--y:${y};--d:${(9 + r() * 6).toFixed(1)}s;--dl:-${(r() * 8).toFixed(1)}s;--fx:${(r() * 2 - 1).toFixed(2)};--fy:${(r() * 2 - 1).toFixed(2)}`, butterfly(pick(C.fly))));
  }

  // Fish jumping in open water.
  const sea = tiles((c, x, y) => c === '~' && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => (map[y + dy]?.[x + dx] ?? '~') === '~'));
  const river = sea.length ? sea : tiles((c) => c === '~');
  for (let k = 0; k < 3 && river.length; k++) {
    const [x, y] = pick(river);
    world.push(el('ow-fish', `--x:${x};--y:${y};--d:${(6 + r() * 5).toFixed(1)}s;--dl:-${(r() * 6).toFixed(1)}s`, `<div class="jump">${fish(C.fish)}</div><span class="splash"></span>`));
  }

  // A small flock that crosses the sky now and then, with shadows on the ground.
  for (let k = 0; k < 2; k++) {
    const y = 1 + Math.floor(r() * (H - 3));
    const flock = Array.from({ length: 3 }, (_, i) => `<span class="b" style="--i:${i}">${bird(C.bird)}</span>`).join('');
    world.push(el('ow-flock', `--y:${y};--cols:${W};--d:${(20 + r() * 10).toFixed(1)}s;--dl:-${(r() * 20 + k * 12).toFixed(1)}s`, `<div class="sky">${flock}</div><div class="shade">${flock}</div>`));
  }

  // Falling petals, leaves or feathers drift over the whole view.
  if (C.fall) for (let k = 0; k < 10; k++) {
    view.push(el(`ow-fall ${C.fallKind}`, `left:${(r() * 100).toFixed(1)}%;--c:${pick(C.fall)};--d:${(9 + r() * 8).toFixed(1)}s;--dl:-${(r() * 16).toFixed(1)}s;--sx:${(20 + r() * 50).toFixed(0)}px`, ''));
  }

  // Cloud shadows sliding across.
  for (let k = 0; k < 3; k++) {
    view.push(el('ow-cloudshade', `top:${(10 + r() * 70).toFixed(0)}%;--d:${(40 + r() * 30).toFixed(0)}s;--dl:-${(r() * 60).toFixed(0)}s;--s:${(0.8 + r() * 0.8).toFixed(2)}`, ''));
  }
  return { world, view };
}
