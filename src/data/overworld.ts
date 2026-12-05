import type { Line } from './world';

/**
 * Ironhold overworld. Legend:
 * . grass   , flowers   = dirt path   ~ water   # bridge
 * T forest  M mountain  h house
 * Letters for things to visit: A academy, V village elder, m merchant,
 * N animal friend, $ chest, S study stone, P Thornwood Pass, K Ironhold Keep
 */
export const OVERWORLD: string[] = [
  'TTTTTTTTTTTTTMMMMMMMMM',
  'T...,....TTTT.MMM.K.MM',
  'T.A====...T$...MM.=.MM',
  'T..,..=....T....M.=..M',
  'T.....=.........M.=.SM',
  'T.S...=====.....===..M',
  'TT....,...=.....=....T',
  'T.hhh.....=.~~~~#~~~~T',
  'T.hVh..m..=.~~~~#~~~~T',
  'T...=======.....=....T',
  'T.N...,.........=TTT.T',
  'T.$....TTT......==P..T',
  'T...,..TTTT..,....,.$T',
  'TTTTTTTTTTTTTTTTTTTTTT',
];

export const START = { x: 3, y: 3 };

export const BLOCKED = new Set(['T', 'M', 'h', '~']);

export type PoiKind = 'academy' | 'elder' | 'merchant' | 'friend' | 'chest' | 'stone' | 'battle';

export interface Poi {
  id: string;
  kind: PoiKind;
  x: number;
  y: number;
  name: string;
  /** World place id this leads to (academy, village, thornwood, keep). */
  place?: string;
  loot?: { wood?: number; herbs?: number; iron?: number; gold?: number; items?: Record<string, number> };
}

export const POIS: Poi[] = [
  { id: 'academy', kind: 'academy', x: 2, y: 2, name: 'Free Peoples Academy', place: 'academy' },
  { id: 'elder', kind: 'elder', x: 3, y: 8, name: 'Elder Maren', place: 'village' },
  { id: 'merchant', kind: 'merchant', x: 7, y: 8, name: 'Market stall' },
  { id: 'pip', kind: 'friend', x: 2, y: 10, name: 'Pip the Red Squirrel' },
  { id: 'chest-hill', kind: 'chest', x: 11, y: 2, name: 'Hidden chest', loot: { wood: 3, iron: 2 } },
  { id: 'chest-woods', kind: 'chest', x: 2, y: 11, name: 'Mossy chest', loot: { herbs: 3, items: { herb_potion: 1 } } },
  { id: 'chest-river', kind: 'chest', x: 20, y: 12, name: 'River chest', loot: { gold: 30, items: { mp_tonic: 1 } } },
  { id: 'stone-west', kind: 'stone', x: 2, y: 5, name: 'Study Stone' },
  { id: 'stone-east', kind: 'stone', x: 20, y: 4, name: 'Study Stone' },
  { id: 'thornwood', kind: 'battle', x: 18, y: 11, name: 'Thornwood Pass', place: 'thornwood' },
  { id: 'keep', kind: 'battle', x: 18, y: 1, name: 'Ironhold Keep', place: 'keep' },
];

export const poiAt = (x: number, y: number) => POIS.find((p) => p.x === x && p.y === y);

export const walkable = (x: number, y: number): boolean =>
  y >= 0 && y < OVERWORLD.length && x >= 0 && x < OVERWORLD[0].length && !BLOCKED.has(OVERWORLD[y][x]);

/** Shortest walking path (BFS), excluding the start, or null if none. */
export function findPath(from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number }[] | null {
  if (!walkable(to.x, to.y)) return null;
  const key = (x: number, y: number) => y * 100 + x;
  const prev = new Map<number, number>([[key(from.x, from.y), -1]]);
  const q: [number, number][] = [[from.x, from.y]];
  while (q.length) {
    const [x, y] = q.shift()!;
    if (x === to.x && y === to.y) {
      const path: { x: number; y: number }[] = [];
      let k = key(x, y);
      while (k !== key(from.x, from.y)) {
        path.unshift({ x: k % 100, y: Math.floor(k / 100) });
        k = prev.get(k)!;
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!walkable(nx, ny) || prev.has(key(nx, ny))) continue;
      // Walk through things to visit only if they are the goal.
      if (poiAt(nx, ny) && !(nx === to.x && ny === to.y)) continue;
      prev.set(key(nx, ny), key(x, y));
      q.push([nx, ny]);
    }
  }
  return null;
}

export const PIP_FACTS: Line[][] = [
  [{ who: 'Pip the Red Squirrel', text: 'Hi! I am a red squirrel. I bury nuts in the fall and dig them up in winter!' }],
  [{ who: 'Pip the Red Squirrel', text: 'Did you know? Squirrels use their fluffy tails like a blanket and like an umbrella!' }],
  [{ who: 'Pip the Red Squirrel', text: 'My front teeth never stop growing. Chewing nuts keeps them short.' }],
  [{ who: 'Pip the Red Squirrel', text: 'Psst! Glowing Study Stones give your team MP. Answer questions there before a big fight!' }],
];

export const MERCHANT_LINES: Line[] = [
  { who: 'Tobin the Trader', text: 'Welcome, welcome! Swords, armor, charms and potions!', replies: ['Show me!', 'Just looking.'] },
];
