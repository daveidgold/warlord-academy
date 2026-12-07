import type { Line } from './world';

/**
 * Overworld maps. Legend:
 * . grass   , flowers   = dirt path   ~ water   # bridge
 * T forest  M mountain  h house  f blossom trees
 * Letters mark things to visit (see each map's pois).
 */
export const BLOCKED = new Set(['T', 'M', 'h', '~', 'f']);

export type PoiKind = 'academy' | 'elder' | 'merchant' | 'friend' | 'chest' | 'stone' | 'battle' | 'dock';

export interface Poi {
  id: string;
  kind: PoiKind;
  x: number;
  y: number;
  name: string;
  /** World place id this leads to. */
  place?: string;
  icon?: string;
  loot?: { wood?: number; herbs?: number; iron?: number; gold?: number; items?: Record<string, number> };
}

export interface Theme {
  trees: string[];
  blossoms: string[];
  houses: string[];
  mountains: string[];
  flowers: string[];
  /** CSS class for the whole map's colours. */
  cls: string;
}

export interface OverworldDef {
  country: string;
  map: string[];
  start: { x: number; y: number };
  pois: Poi[];
  theme: Theme;
  friend: Line[][];
  merchant: Line[];
}

export const IRONHOLD_OW: OverworldDef = {
  country: 'ironhold',
  map: [
    'TTTTTTTTTTTTTMMMMMMMMM',
    'T...,....TTTT.MMM.K.MM',
    'T.A====...T$...MM.=.MM',
    'T..,..=....T....M.=..M',
    'T.....=.........M.=.SM',
    'T.S...=====.....===..M',
    'TT....,...=.....=....T',
    'T.hhh.....=.~~~~#~~~~T',
    'T.hVh..m..=D~~~~#~~~~T',
    'T...=======.....=....T',
    'T.N...,.........=TTT.T',
    'T.$....TTT......==P..T',
    'T...,..TTTT..,....,.$T',
    'TTTTTTTTTTTTTTTTTTTTTT',
  ],
  start: { x: 3, y: 3 },
  theme: { trees: ['🌲', '🌳', '🌲', '🌲'], blossoms: ['🌳'], houses: ['🏠', '🏡'], mountains: ['⛰️', '⛰️', '🏔️'], flowers: ['🌼', '🌷', '🌸', '🌻'], cls: 'theme-ironhold' },
  pois: [
    { id: 'academy', kind: 'academy', x: 2, y: 2, name: 'Free Peoples Academy', place: 'academy', icon: '🏫' },
    { id: 'elder', kind: 'elder', x: 3, y: 8, name: 'Elder Maren', place: 'village', icon: '👵' },
    { id: 'merchant', kind: 'merchant', x: 7, y: 8, name: 'Market stall', icon: '🛒' },
    { id: 'pip', kind: 'friend', x: 2, y: 10, name: 'Pip the Red Squirrel', icon: '🐿️' },
    { id: 'dock', kind: 'dock', x: 11, y: 8, name: 'River dock', icon: '⛵' },
    { id: 'chest-hill', kind: 'chest', x: 11, y: 2, name: 'Hidden chest', loot: { wood: 3, iron: 2 } },
    { id: 'chest-woods', kind: 'chest', x: 2, y: 11, name: 'Mossy chest', loot: { herbs: 3, items: { herb_potion: 1 } } },
    { id: 'chest-river', kind: 'chest', x: 20, y: 12, name: 'River chest', loot: { gold: 30, items: { mp_tonic: 1 } } },
    { id: 'stone-west', kind: 'stone', x: 2, y: 5, name: 'Study Stone' },
    { id: 'stone-east', kind: 'stone', x: 20, y: 4, name: 'Study Stone' },
    { id: 'thornwood', kind: 'battle', x: 18, y: 11, name: 'Thornwood Pass', place: 'thornwood' },
    { id: 'keep', kind: 'battle', x: 18, y: 1, name: 'Ironhold Keep', place: 'keep', icon: '🏰' },
  ],
  friend: [
    [{ who: 'Pip the Red Squirrel', text: 'Hi! I am a red squirrel. I bury nuts in the fall and dig them up in winter!' }],
    [{ who: 'Pip the Red Squirrel', text: 'Did you know? Squirrels use their fluffy tails like a blanket and like an umbrella!' }],
    [{ who: 'Pip the Red Squirrel', text: 'My front teeth never stop growing. Chewing nuts keeps them short.' }],
    [{ who: 'Pip the Red Squirrel', text: 'Psst! Glowing Study Stones give your team MP. Answer questions there before a big fight!' }],
  ],
  merchant: [
    { who: 'Tobin the Trader', text: 'Welcome, welcome! Swords, armor, charms and potions!', replies: ['Show me!', 'Just looking.'] },
  ],
};

export const ISLES_OW: OverworldDef = {
  country: 'isles',
  map: [
    '~~~~~~~~~~~~~~~~~~~~~~',
    '~~TT..TT~~~~~~~MMM.K~~',
    '~T..,...T~~~~~...M.=.~',
    '~T.D..=..~~~#~..TT.=.~',
    '~..hhh.=.~~~#~.....=.~',
    '~..hVh.=====#===S..=.~',
    '~.m....=..~~~~...=.=.~',
    '~~..,..=..~~~~.f.=.$.~',
    '~~T....=......ff.=...~',
    '~T..S..===P.,....===F~',
    '~T$....T..=.....T..T.~',
    '~~.N...TT.=A..,.TT...~',
    '~~~..,....~~~...~~~~~~',
    '~~~~~~~~~~~~~~~~~~~~~~',
  ],
  start: { x: 4, y: 3 },
  theme: { trees: ['🎋', '🎋', '🌲'], blossoms: ['🌸'], houses: ['🏘️', '🏠'], mountains: ['🗻', '⛰️'], flowers: ['🌸', '🌺', '🌼'], cls: 'theme-isles' },
  pois: [
    { id: 'isles-dock', kind: 'dock', x: 3, y: 3, name: "Captain Suzu's ship", icon: '⛵' },
    { id: 'harbor', kind: 'elder', x: 4, y: 5, name: 'Headwoman Aiko', place: 'harbor', icon: '👵' },
    { id: 'isles-merchant', kind: 'merchant', x: 2, y: 6, name: 'Harbor market', icon: '🏮' },
    { id: 'ume', kind: 'friend', x: 3, y: 11, name: 'Ume the Mandarin Duck', icon: '🦆' },
    { id: 'shrine', kind: 'academy', x: 11, y: 11, name: 'Mountain Shrine', place: 'shrine', icon: '⛩️' },
    { id: 'chest-cove', kind: 'chest', x: 2, y: 10, name: 'Cove chest', loot: { gold: 40, items: { herb_potion: 2 } } },
    { id: 'chest-cliff', kind: 'chest', x: 19, y: 7, name: 'Cliff chest', loot: { iron: 3, wood: 2, items: { mp_tonic: 1 } } },
    { id: 'stone-harbor', kind: 'stone', x: 4, y: 9, name: 'Scroll Stone' },
    { id: 'stone-bridge', kind: 'stone', x: 16, y: 5, name: 'Scroll Stone' },
    { id: 'bamboo', kind: 'battle', x: 10, y: 9, name: 'Bamboo Grove', place: 'bamboo', icon: '🎋' },
    { id: 'falls', kind: 'battle', x: 20, y: 9, name: 'Misty Falls', place: 'falls', icon: '🌊' },
    { id: 'fortress', kind: 'battle', x: 19, y: 1, name: 'Shadow Fortress', place: 'fortress', icon: '🏯' },
  ],
  friend: [
    [{ who: 'Ume the Mandarin Duck', text: 'Quack! Boy mandarin ducks have bright orange, purple and green feathers. Girls are soft brown and gray.' }],
    [{ who: 'Ume the Mandarin Duck', text: 'Mandarin ducks nest in tree holes, high above the ground!' }],
    [{ who: 'Ume the Mandarin Duck', text: 'Scroll Stones ask about the history of these islands. Read carefully!' }],
  ],
  merchant: [
    { who: 'Tobin the Trader', text: 'You again! I sailed here too. The islands have great tea... and great armor!', replies: ['Show me!', 'Just looking.'] },
  ],
};

export const OVERWORLDS: Record<string, OverworldDef> = { ironhold: IRONHOLD_OW, isles: ISLES_OW };

export const poiAt = (def: OverworldDef, x: number, y: number) => def.pois.find((p) => p.x === x && p.y === y);

export const walkable = (def: OverworldDef, x: number, y: number): boolean =>
  y >= 0 && y < def.map.length && x >= 0 && x < def.map[0].length && !BLOCKED.has(def.map[y][x]);

/** Shortest walking path (BFS), excluding the start, or null if none. */
export function findPath(def: OverworldDef, from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number }[] | null {
  if (!walkable(def, to.x, to.y)) return null;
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
      if (!walkable(def, nx, ny) || prev.has(key(nx, ny))) continue;
      // Walk through things to visit only if they are the goal.
      if (poiAt(def, nx, ny) && !(nx === to.x && ny === to.y)) continue;
      prev.set(key(nx, ny), key(x, y));
      q.push([nx, ny]);
    }
  }
  return null;
}
