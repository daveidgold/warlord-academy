import { describe, expect, it } from 'vitest';
import { OVERWORLDS, IRONHOLD_OW, findPath, walkable } from '../src/data/overworld';
import { newSave } from '../src/state';
import { POWER_COST, addTeamMp, getMp, mpMax, setMp, teamFull } from '../src/mp';
describe('overworlds', () => {
  for (const def of Object.values(OVERWORLDS)) {
    it(`${def.country}: rectangular map and every place reachable from the start`, () => {
      for (const row of def.map) expect(row.length).toBe(def.map[0].length);
      expect(walkable(def, def.start.x, def.start.y)).toBe(true);
      for (const p of def.pois) expect(findPath(def, def.start, p), p.id).not.toBeNull();
    });
  }
  it('paths only step to neighbouring tiles', () => {
    const def = IRONHOLD_OW;
    const path = findPath(def, def.start, { x: 18, y: 11 })!;
    let prev = def.start;
    for (const c of path) {
      expect(Math.abs(c.x - prev.x) + Math.abs(c.y - prev.y)).toBe(1);
      prev = c;
    }
  });
  it('cannot walk into water or trees', () => {
    expect(findPath(IRONHOLD_OW, IRONHOLD_OW.start, { x: 0, y: 0 })).toBeNull();
    expect(findPath(IRONHOLD_OW, IRONHOLD_OW.start, { x: 13, y: 7 })).toBeNull();
  });
});


describe('MP', () => {
  it('new teammates start full and gains are capped', () => {
    const s = newSave('Gio', 'fox');
    expect(getMp(s, 'hero')).toBe(mpMax(s, 'hero'));
    setMp(s, 'hero', 2);
    setMp(s, 'fox', 9);
    const gained = addTeamMp(s, 2);
    expect(gained).toEqual({ hero: 2, fox: 1 });
    expect(getMp(s, 'hero')).toBe(4);
    expect(teamFull(s)).toBe(false);
  });
  it('a full bar affords several power moves', () => {
    const s = newSave('Gio', 'fox');
    expect(Math.floor(getMp(s, 'hero') / POWER_COST)).toBeGreaterThanOrEqual(3);
  });
});
