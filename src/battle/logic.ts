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
  /** Knocked out: turns left to be revived. */
  ko?: number;
  /** Not revived in time: out for the rest of the battle. */
  fallen?: boolean;
  /** Which way the unit faces (one of the four directions). */
  fx?: number;
  fy?: number;
  /** Guarding: blocks more until its next turn. */
  guard?: boolean;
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
export const KO_TURNS = 3;
/** Knocked-out teammates next to a spot who can still be revived. */
export const revivable = (b: Battle, u: Unit, pos: { x: number; y: number } = u) =>
  b.units.filter((t) => t.team === u.team && t !== u && t.hp <= 0 && (t.ko ?? 0) > 0 && dist(pos, t) === 1);
/** Bring a knocked-out teammate back. A right answer brings them back stronger. */
export function revive(t: Unit, right: boolean): number {
  t.hp = Math.max(1, Math.round(t.maxHp * (right ? 0.5 : 0.25)));
  t.ko = undefined;
  t.stunned = false;
  return t.hp;
}
export const unitAt = (b: Battle, x: number, y: number) =>
  b.units.find((u) => (u.hp > 0 || (u.ko ?? 0) > 0) && u.x === x && u.y === y);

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
  /** Where the hit came from, seen by the target. */
  side?: Side;
  blocked?: boolean;
}

// ----- Facing and blocking -----
export type Side = 'front' | 'side' | 'back';
/** Hits to the side hurt a bit more, hits from behind more again. */
export const SIDE_MULT: Record<Side, number> = { front: 1, side: 1.15, back: 1.3 };
export const GUARD_BLOCK = 35;
export const BLOCK_CAP = 75;
/** Blocking costs teammates 1 MP. */
export const BLOCK_MP = 1;

/** The main direction from a to b, as a unit step. */
export function dirTo(a: { x: number; y: number }, b: { x: number; y: number }): [number, number] {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (!dx && !dy) return [0, 1];
  return Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
}
export function faceTowards(u: Unit, to: { x: number; y: number }): void {
  if (to.x === u.x && to.y === u.y) return;
  [u.fx, u.fy] = dirTo(u, to);
}
/** Where an attack from `from` lands on `target`, given which way the target faces. */
export function sideOf(target: Unit, from: { x: number; y: number }): Side {
  const [ax, ay] = dirTo(target, from);
  const fx = target.fx ?? 0, fy = target.fy ?? (target.team === 'ally' ? -1 : 1);
  if (ax === fx && ay === fy) return 'front';
  if (ax === -fx && ay === -fy) return 'back';
  return 'side';
}
export const baseBlock = (u: Unit) => u.def.block ?? u.def.def * 3;
/** Chance in % that `target` blocks a hit coming from `side`. */
export function blockChance(target: Unit, side: Side): number {
  if (side === 'back') return 0;
  if (target.team === 'ally' && (target.mp ?? 0) < BLOCK_MP) return 0;
  const c = baseBlock(target) + (target.guard ? GUARD_BLOCK : 0);
  return Math.min(BLOCK_CAP, side === 'side' ? c / 2 : c);
}

/**
 * Resolve an attack. A Power Move answered correctly is 2x with its effect;
 * answered wrong it still lands as a lighter hit so kids are never stuck.
 */
export function resolveAttack(
  b: Battle,
  attacker: Unit,
  target: Unit,
  opts: { power: boolean; correct: boolean; hinted?: boolean; rng?: () => number },
): HitResult[] {
  const rng = opts.rng ?? Math.random;
  const effect: Effect = opts.power && opts.correct ? attacker.def.power.effect : 'none';
  const mult = !opts.power ? 1 : opts.correct ? (opts.hinted ? 1.5 : 2) : 0.75;
  const results: HitResult[] = [];
  const hit = (t: Unit, m: number) => {
    const pierce = effect === 'pierce' && t === target;
    const side = sideOf(t, attacker);
    let amount = damage(attacker, t, m * SIDE_MULT[side], b, pierce);
    const blocked = !pierce && rng() * 100 < blockChance(t, side);
    if (blocked) {
      amount = Math.max(1, Math.floor(amount / 2));
      if (t.team === 'ally') t.mp = Math.max(0, (t.mp ?? 0) - BLOCK_MP);
    }
    amount = Math.min(t.hp, amount);
    t.hp -= amount;
    results.push({ target: t, amount, kind: 'damage', side, blocked });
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

export type AiLevel = 'easy' | 'smart';

/** Enemy AI. 'easy': attack the weakest reachable foe. 'smart': score every tile (see planSmart). */
export function planEnemyTurn(
  b: Battle,
  u: Unit,
  level: AiLevel = 'smart',
): { move: { x: number; y: number }; target?: Unit } {
  return level === 'easy' ? planEasy(b, u) : planSmart(b, u);
}

/** How many living foes of `u` could hit each tile next turn (indexed y * w + x). */
function dangerMap(b: Battle, u: Unit): number[] {
  const map = new Array<number>(b.w * b.h).fill(0);
  for (const f of alive(b)) {
    if (f.team === u.team) continue;
    const hit = new Set<number>();
    for (const t of reachable(b, f)) {
      const r = effRange(b, f, t);
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const x = t.x + dx, y = t.y + dy;
          if (Math.abs(dx) + Math.abs(dy) > r || x < 0 || y < 0 || x >= b.w || y >= b.h) continue;
          hit.add(y * b.w + x);
        }
      }
    }
    for (const i of hit) map[i]++;
  }
  return map;
}

/**
 * Smart AI. Attack tiles score 100 + damage (capped at the foe's hp) + 60 for a KO
 * + healer / already-hurt bonuses, plus cover/hill and ranged-spacing bonuses, minus
 * 4 per foe that could hit the tile next turn. A badly hurt unit with no KO available
 * retreats to the least dangerous tile. With nothing to attack it closes in on the nearest foe.
 * Fully deterministic (ties keep the first tile found).
 */
function planSmart(b: Battle, u: Unit): { move: { x: number; y: number }; target?: Unit } {
  const foes = alive(b).filter((t) => t.team !== u.team);
  const tiles = reachable(b, u);
  if (!foes.length) return { move: { x: u.x, y: u.y } };
  const danger = dangerMap(b, u);
  const dangerAt = (t: { x: number; y: number }) => danger[t.y * b.w + t.x] ?? 0;
  const terrainAt = (t: { x: number; y: number }) => {
    const c = tileAt(b, t.x, t.y);
    return c === 'f' || c === '^' ? 6 : 0;
  };

  // Best attack per tile.
  const attacks = tiles.map((tile) => {
    const at: Unit = { ...u, x: tile.x, y: tile.y };
    const range = effRange(b, u, tile);
    let target: Unit | undefined;
    let tScore = -Infinity;
    let ko = false;
    for (const f of foes) {
      if (dist(tile, f) > range) continue;
      const dmg = damage(at, f, 1, b);
      const score =
        100 + 3 * Math.min(dmg, f.hp) + (dmg >= f.hp ? 60 : 0) +
        (f.def.power.effect === 'heal' ? 15 : 0) + 10 * (1 - f.hp / f.maxHp);
      if (score > tScore) { tScore = score; target = f; ko = dmg >= f.hp; }
    }
    return { tile, target, tScore, ko };
  });

  const retreat = u.hp <= 0.3 * u.maxHp && !attacks.some((a) => a.target && a.ko);
  let best: { move: { x: number; y: number }; target?: Unit; score: number } | null = null;
  for (const { tile, target, tScore } of attacks) {
    const near = Math.min(...foes.map((f) => dist(tile, f)));
    let score: number;
    if (retreat) {
      score = -20 * dangerAt(tile) + near + terrainAt(tile) / 100;
    } else if (target) {
      score = tScore + terrainAt(tile) - 4 * dangerAt(tile);
      if (u.def.range > 1 && dist(tile, target) >= 2) score += 4;
    } else {
      score = -near + (terrainAt(tile) - 4 * dangerAt(tile)) / 100;
    }
    if (!best || score > best.score) best = { move: tile, target, score };
  }
  return best ? { move: best.move, target: best.target } : { move: { x: u.x, y: u.y } };
}

/** Simple enemy AI: get in range of the weakest reachable foe and attack it. */
function planEasy(b: Battle, u: Unit): { move: { x: number; y: number }; target?: Unit } {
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
