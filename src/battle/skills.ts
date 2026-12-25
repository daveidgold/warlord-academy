import type { Skill, Status } from '../data/skills';
import {
  Battle, HitResult, MAX_CLIMB, Unit, alive, dirTo, dist, effRange, faceTowards, heightAt, isBlocked, landHit, revive, unitAt,
} from './logic';

/** How strong a skill is after the question: full, a bit less with a hint, half after a miss. */
export const skillPower = (right: boolean, hinted = false) => (right ? (hinted ? 0.8 : 1) : 0.5);
export const BURN_HP = 3;
export const REGROW_HP = 4;

export const skillRange = (b: Battle, u: Unit, s: Skill) => s.range ?? effRange(b, u, u);
const friends = (b: Battle, u: Unit) => alive(b).filter((t) => t.team === u.team);
const foes = (b: Battle, u: Unit) => alive(b).filter((t) => t.team !== u.team);
/** Healing skills have nothing to do on someone with full HP. */
const useful = (s: Skill, t: Unit) => !!s.status || !!s.again || !s.heal || t.hp < t.maxHp;

/** Units the skill can be aimed at from where the user stands. Empty means it can't be used now. */
export function skillTargets(b: Battle, u: Unit, s: Skill): Unit[] {
  const r = skillRange(b, u, s);
  if (s.aim === 'enemy') return foes(b, u).filter((t) => dist(u, t) <= r);
  if (s.aim === 'friend') return friends(b, u).filter((t) => dist(u, t) <= r && useful(s, t) && !(s.again && t === u));
  if (s.aim === 'fallen') return b.units.filter((t) => t.team === u.team && t.hp <= 0 && (t.ko ?? 0) > 0 && dist(u, t) <= r);
  return affected(b, u, u, s).length ? [u] : [];
}

/** Everyone the skill touches when aimed at `target`. The target comes first. */
export function affected(b: Battle, u: Unit, target: Unit, s: Skill): Unit[] {
  if (s.aim === 'fallen') return [target];
  const pool = s.dmg ? foes(b, u) : friends(b, u);
  if (s.aim === 'self') return pool.filter((t) => dist(u, t) <= (s.area ?? 0) && useful(s, t));
  const out = [target];
  if (s.area) out.push(...pool.filter((t) => t !== target && dist(t, target) <= s.area!));
  let last = target;
  for (let i = 0; i < (s.chain ?? 0); i++) {
    const next = pool.filter((t) => !out.includes(t) && dist(t, last) <= 3).sort((a, c) => dist(a, last) - dist(c, last))[0];
    if (!next) break;
    out.push(next);
    last = next;
  }
  return out;
}

export function addStatus(t: Unit, st: Status, turns: number): void {
  t.status = { ...t.status, [st]: Math.max(turns, t.status?.[st] ?? 0) };
}

/** Move the user to a free square next to the target, behind it when possible. Returns true if it moved. */
export function stepBehind(b: Battle, u: Unit, target: Unit): boolean {
  const fx = target.fx ?? 0, fy = target.fy ?? (target.team === 'ally' ? -1 : 1);
  const spots = [[-fx, -fy], [fy, fx], [-fy, -fx], [fx, fy]].map(([dx, dy]) => ({ x: target.x + dx, y: target.y + dy }));
  const free = spots.filter((p) => (p.x !== target.x || p.y !== target.y) && !isBlocked(b, p.x, p.y) && (!unitAt(b, p.x, p.y) || unitAt(b, p.x, p.y) === u));
  const to = free[0];
  if (!to) return false;
  u.x = to.x; u.y = to.y;
  faceTowards(u, target);
  return true;
}

/** Push a unit straight away from `from`, until something is in the way. Returns squares moved. */
export function pushBack(b: Battle, from: { x: number; y: number }, t: Unit, squares: number): number {
  const [dx, dy] = dirTo(from, t);
  let n = 0;
  while (n < squares) {
    const x = t.x + dx, y = t.y + dy;
    if (isBlocked(b, x, y) || unitAt(b, x, y) || heightAt(b, x, y) - heightAt(b, t.x, t.y) > MAX_CLIMB) break;
    t.x = x; t.y = y; n++;
  }
  return n;
}

export interface SkillResult {
  hits: HitResult[];
  /** Units that got the skill's status effect. */
  statused: Unit[];
  /** This teammate takes another turn now. */
  again?: Unit;
  pushed: Unit[];
}

/** Use a skill. A miss still works, at half strength and without the extra effects on enemies. */
export function resolveSkill(
  b: Battle, u: Unit, target: Unit, s: Skill,
  o: { right: boolean; hinted?: boolean; rng?: () => number },
): SkillResult {
  const pow = skillPower(o.right, o.hinted);
  const out: SkillResult = { hits: [], statused: [], pushed: [] };
  if (s.aim === 'fallen') {
    revive(target, o.right);
    target.hp = Math.max(1, Math.round(target.maxHp * (s.heal ?? 0.5) * pow));
    out.hits.push({ target, amount: target.hp, kind: 'heal' });
    return out;
  }
  const list = affected(b, u, target, s);
  if (s.dmg) {
    const near = s.pack ? friends(b, u).filter((f) => f !== u && dist(f, target) === 1).length * s.pack : 0;
    for (const t of list) {
      out.hits.push(landHit(b, u, t, (s.dmg + near) * pow, { pierce: o.right && s.pierce, magic: !!s.element, rng: o.rng }));
      if (!o.right || t.hp <= 0) continue;
      if (s.status) { addStatus(t, s.status, s.turns ?? 2); out.statused.push(t); }
      if (s.stun) t.stunned = true;
    }
    if (o.right && s.push) {
      // Farthest first, so units pushed the same way don't bump into each other.
      for (const t of [...list].sort((a, c) => dist(u, c) - dist(u, a))) if (t.hp > 0 && pushBack(b, u, t, s.push)) out.pushed.push(t);
    }
    return out;
  }
  for (const t of list) {
    if (s.heal) {
      const amount = Math.min(t.maxHp - t.hp, Math.ceil((t.maxHp * s.heal + (s.element ? (u.def.mag ?? 0) / 2 : 0)) * pow));
      if (amount > 0) { t.hp += amount; out.hits.push({ target: t, amount, kind: 'heal' }); }
    }
    // The turn being used right now doesn't count for the one using the skill.
    if (s.status) { addStatus(t, s.status, (o.right ? s.turns ?? 2 : 1) + (t === u ? 1 : 0)); out.statused.push(t); }
  }
  if (s.again && o.right) out.again = target;
  return out;
}

/** Start of a unit's turn: burning hurts and regrowing heals. Burn never knocks anyone out. */
export function statusStart(u: Unit): HitResult[] {
  const out: HitResult[] = [];
  if (u.hp <= 0) return out;
  if (u.status?.burn) {
    const amount = Math.min(BURN_HP, u.hp - 1);
    if (amount > 0) { u.hp -= amount; out.push({ target: u, amount, kind: 'damage' }); }
  }
  if (u.status?.regen) {
    const amount = Math.min(REGROW_HP, u.maxHp - u.hp);
    if (amount > 0) { u.hp += amount; out.push({ target: u, amount, kind: 'heal' }); }
  }
  return out;
}

/** End of a unit's turn: every effect lasts one turn less. */
export function statusEnd(u: Unit): void {
  if (!u.status) return;
  for (const k of Object.keys(u.status) as Status[]) if (--u.status[k]! <= 0) delete u.status[k];
}
