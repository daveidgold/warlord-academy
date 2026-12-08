import { describe, expect, it } from 'vitest';
import { HIDDEN_ISLES, IRONHOLD } from '../src/data/world';
import { ANIMALS, ENEMIES, HERO } from '../src/data/units';
import { LANDS, landOpen } from '../src/data/countries';
import { OVERWORLDS } from '../src/data/overworld';
import { Battle, Unit, damage, effRange, reachable, resolveAttack, isBlocked } from '../src/battle/logic';
import { CHARACTERS } from '../src/data/characters';

const unit = (uid: number, def = HERO, team: 'ally' | 'enemy' = 'ally', x = 0, y = 0): Unit =>
  ({ uid, def, team, x, y, hp: def.hp, maxHp: def.hp, stunned: false });
const field = (map: string[], units: Unit[]): Battle => ({ map, units, w: map[0].length, h: map.length });

describe('terrain', () => {
  it('shallow water costs 2 moves', () => {
    const hero = unit(0, { ...HERO, move: 2 });
    const b = field([',..', '...'], [hero]);
    hero.x = 1; hero.y = 0;
    const tiles = reachable(b, hero);
    expect(tiles.some((t) => t.x === 0 && t.y === 0)).toBe(true); // cost 2, ok
    const b2 = field(['.,,.'], [unit(0, { ...HERO, move: 3 })]);
    expect(reachable(b2, b2.units[0]).some((t) => t.x === 3)).toBe(false); // 2+2 > 3
  });
  it('cover adds defense and hills add attack', () => {
    const a = unit(0), t = unit(1, ENEMIES.boar, 'enemy', 1, 0);
    const flat = damage(a, t, 1, field(['..'], [a, t]));
    expect(damage(a, t, 1, field(['.f'], [a, t]))).toBeLessThan(flat);
    expect(damage(a, t, 1, field(['^.'], [a, t]))).toBeGreaterThan(flat);
  });
  it('archers on hills reach further', () => {
    const eagle = unit(0, ANIMALS.eagle);
    const b = field(['^...'], [eagle]);
    expect(effRange(b, eagle, { x: 0, y: 0 })).toBe(ANIMALS.eagle.range + 1);
    expect(effRange(b, eagle, { x: 1, y: 0 })).toBe(ANIMALS.eagle.range);
  });
  it('Shadow Strike ignores armor', () => {
    const momo = unit(0, ANIMALS.macaque), boar = unit(1, ENEMIES.boar, 'enemy', 1, 0);
    const b = field(['..'], [momo, boar]);
    boar.fx = -1; boar.fy = 0; // facing the attacker
    const hit = resolveAttack(b, momo, boar, { power: true, correct: true })[0].amount;
    expect(hit).toBe(ANIMALS.macaque.atk * 2);
  });
});

describe('Hidden Isles content', () => {
  const battles = [...IRONHOLD.places, ...HIDDEN_ISLES.places].filter((p) => p.battle).map((p) => p.battle!);
  for (const bd of battles) {
    it(`${bd.id}: units start on open tiles and enough ally spots`, () => {
      const b = field(bd.map, []);
      for (const row of bd.map) expect(row.length).toBe(bd.map[0].length);
      for (const [x, y] of bd.allyStarts) expect(isBlocked(b, x, y), `${x},${y}`).toBe(false);
      for (const e of bd.enemies) {
        expect(ENEMIES[e.id], e.id).toBeDefined();
        expect(isBlocked(b, e.x, e.y), `${e.id} ${e.x},${e.y}`).toBe(false);
      }
      const spots = new Set([...bd.allyStarts.map(([x, y]) => `${x},${y}`), ...bd.enemies.map((e) => `${e.x},${e.y}`)]);
      expect(spots.size).toBe(bd.allyStarts.length + bd.enemies.length);
    });
  }
  it("every battle has room for a 5-member team", () => {
    for (const bd of battles) expect(bd.allyStarts.length).toBeGreaterThanOrEqual(5);
  });
  it('everyone who speaks has a portrait', () => {
    const lines = HIDDEN_ISLES.places.flatMap((p) => [...(p.talk ?? []), ...(p.battle?.intro ?? []), ...(p.battle?.outro ?? [])]);
    for (const l of lines) expect(CHARACTERS[l.who], l.who).toBeDefined();
  });
  it('every overworld place links to a real place', () => {
    const ids = new Set(LANDS.flatMap((l) => l.country?.places.map((p) => p.id) ?? []));
    for (const def of Object.values(OVERWORLDS)) for (const p of def.pois) if (p.place) expect(ids.has(p.place), p.place).toBe(true);
  });
  it('the Isles open after Ironhold Keep falls', () => {
    const isles = LANDS.find((l) => l.id === 'isles')!;
    expect(landOpen([], isles)).toBe(false);
    expect(landOpen(['keep'], isles)).toBe(true);
    expect(landOpen(['keep'], LANDS.find((l) => l.id === 'aurelia')!)).toBe(false);
  });
});
