import { Effect, UnitDef } from '../data/units';

export type Team = 'ally' | 'enemy';

export interface Unit {
  uid: number;
  def: UnitDef;
  team: Team;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  stunned: boolean;
  /** Save id for allies ('hero' or animal id). */
  key?: string;
  mp?: number;
  maxMp?: number;
}

export interface Battle {
  map: string[];
  units: Unit[];
  w: number;
  h: number;
}

export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export const alive = (b: Battle) => b.units.filter((u) => u.hp > 0);
export const unitAt = (b: Battle, x: number, y: number) =>
  b.units.find((u) => u.hp > 0 && u.x === x && u.y === y);

// ----- Terrain -----
// ^ hill: +2 attack on lower foes, ranged units reach 1 further
// f bamboo/thicket: +2 defense for whoever stands in it
// , shallow water: costs 2 movement to enter
export const tileAt = (b: Battle, x: number, y: number) => b.map[y]?.[x] ?? 'X';
export const HILL_ATK = 2;
export const COVER_DEF = 2;

export const moveCost = (b: Battle, x: number, y: number, flying = false) =>
  !flying && tileAt(b, x, y) === ',' ? 2 : 1;

/** Attack range from a position, including the hill bonus for ranged units. */
export const effRange = (b: Battle, u: Unit, pos: { x: number; y: number }) =>
  u.def.range + (u.def.range > 1 && tileAt(b, pos.x, pos.y) === '^' ? 1 : 0);

export function terrainNote(t: string): string {
  if (t === '^') return '⛰️ Hill: +2 attack on lower enemies, archers reach 1 further';
  if (t === 'f') return '🎋 Cover: +2 defense here';
  if (t === ',') return '💧 Shallow water: costs 2 moves';
  return '';
}

export function isBlocked(b: Battle, x: number, y: number, flying = false): boolean {
  if (x < 0 || y < 0 || x >= b.w || y >= b.h) return true;
  const t = b.map[y][x];
  if (flying) return false;
  return t === 'T' || t === 'R' || t === '~';
}

/** Tiles a unit can move to this turn (BFS; allies can be passed, enemies cannot). */
export function reachable(b: Battle, u: Unit): { x: number; y: number }[] {
  const flying = !!u.def.flying;
  const best = new Map<string, number>([[`${u.x},${u.y}`, 0]]);
  const queue: [number, number, number][] = [[u.x, u.y, 0]];
  while (queue.length) {
    queue.sort((a, c) => a[2] - c[2]);
    const [x, y, d] = queue.shift()!;
    if (d > (best.get(`${x},${y}`) ?? Infinity)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, key = `${nx},${ny}`;
      if (isBlocked(b, nx, ny, flying)) continue;
      const other = unitAt(b, nx, ny);
      if (other && other.team !== u.team) continue;
      const nd = d + moveCost(b, nx, ny, flying);
      if (nd > u.def.move || nd >= (best.get(key) ?? Infinity)) continue;
      best.set(key, nd);
      queue.push([nx, ny, nd]);
    }
  }
  const out: { x: number; y: number }[] = [];
  for (const key of best.keys()) {
    const [x, y] = key.split(',').map(Number);
    if ((x === u.x && y === u.y) || !unitAt(b, x, y)) out.push({ x, y });
  }
  return out;
}

export const targetsFrom = (b: Battle, u: Unit, pos: { x: number; y: number }) =>
  alive(b).filter((t) => t.team !== u.team && dist(pos, t) <= effRange(b, u, pos));

export function damage(attacker: Unit, defender: Unit, mult: number, b?: Battle, pierce = false): number {
  let atk = attacker.def.atk;
  let def = pierce ? 0 : defender.def.def;
  if (b) {
    if (tileAt(b, attacker.x, attacker.y) === '^' && tileAt(b, defender.x, defender.y) !== '^') atk += HILL_ATK;
    if (!pierce && tileAt(b, defender.x, defender.y) === 'f') def += COVER_DEF;
  }
  const base = atk - Math.floor(def / 2);
  return Math.max(1, Math.round(Math.max(1, base) * mult));
}

export interface HitResult {
  target: Unit;
  amount: number;
  kind: 'damage' | 'heal';
}

/**
 * Resolve an attack. A Power Move answered correctly is 2x with its effect;
 * answered wrong it still lands as a lighter hit so kids are never stuck.
 */
export function resolveAttack(
  b: Battle,
  attacker: Unit,
  target: Unit,
  opts: { power: boolean; correct: boolean; hinted?: boolean },
): HitResult[] {
  const effect: Effect = opts.power && opts.correct ? attacker.def.power.effect : 'none';
  const mult = !opts.power ? 1 : opts.correct ? (opts.hinted ? 1.5 : 2) : 0.75;
  const results: HitResult[] = [];
  const hit = (t: Unit, m: number) => {
    const amount = Math.min(t.hp, damage(attacker, t, m, b, effect === 'pierce' && t === target));
    t.hp -= amount;
    results.push({ target: t, amount, kind: 'damage' });
  };
  hit(target, mult);
  if (effect === 'stun' && target.hp > 0) target.stunned = true;
  if (effect === 'area') {
    for (const t of alive(b)) {
      if (t !== target && t.team === target.team && dist(t, target) === 1) hit(t, 1);
    }
  }
  if (effect === 'heal') {
    for (const a of alive(b)) {
      if (a.team !== attacker.team) continue;
      const amount = Math.min(a.maxHp - a.hp, Math.ceil(a.maxHp * 0.3));
      if (amount > 0) {
        a.hp += amount;
        results.push({ target: a, amount, kind: 'heal' });
      }
    }
  }
  return results;
}

/** Round order: fastest first; allies win ties. */
export function turnOrder(b: Battle): Unit[] {
  return alive(b).sort((a, c) => c.def.speed - a.def.speed || (a.team === 'ally' ? -1 : 1));
}

export function outcome(b: Battle): 'win' | 'lose' | null {
  const living = alive(b);
  if (!living.some((u) => u.team === 'enemy')) return 'win';
  if (!living.some((u) => u.team === 'ally')) return 'lose';
  return null;
}

/** Simple enemy AI: get in range of the weakest reachable foe and attack it. */
export function planEnemyTurn(b: Battle, u: Unit): { move: { x: number; y: number }; target?: Unit } {
  const foes = alive(b).filter((t) => t.team !== u.team);
  const tiles = reachable(b, u);
  let best: { move: { x: number; y: number }; target?: Unit; score: number } | null = null;
  for (const tile of tiles) {
    const inRange = foes.filter((f) => dist(tile, f) <= effRange(b, u, tile));
    if (inRange.length) {
      const target = inRange.reduce((a, c) => (c.hp < a.hp ? c : a));
      // Prefer weak targets, then staying at max range.
      const score = 1000 - target.hp * 10 + dist(tile, target);
      if (!best || score > best.score) best = { move: tile, target, score };
    } else {
      const near = Math.min(...foes.map((f) => dist(tile, f)));
      const score = -near;
      if (!best || score > best.score) best = { move: tile, score };
    }
  }
  return best ?? { move: { x: u.x, y: u.y } };
}

/** Every tile an enemy could hit next turn: where it can move, plus its attack range. */
export function threatTiles(b: Battle, u: Unit): { x: number; y: number }[] {
  const out = new Map<string, { x: number; y: number }>();
  for (const t of reachable(b, u)) {
    const r = effRange(b, u, t);
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        const x = t.x + dx, y = t.y + dy;
        if (Math.abs(dx) + Math.abs(dy) > r || x < 0 || y < 0 || x >= b.w || y >= b.h) continue;
        out.set(`${x},${y}`, { x, y });
      }
    }
  }
  return [...out.values()];
}
