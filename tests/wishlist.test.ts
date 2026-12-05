import { describe, expect, it } from 'vitest';
import { OVERWORLD, POIS, START, findPath, walkable } from '../src/data/overworld';
import { newSave } from '../src/state';
import { POWER_COST, addTeamMp, getMp, mpMax, setMp, teamFull } from '../src/mp';

describe('overworld', () => {
  it('has a rectangular map', () => {
    for (const row of OVERWORLD) expect(row.length).toBe(OVERWORLD[0].length);
  });
  it('can walk from the start to every place', () => {
    expect(walkable(START.x, START.y)).toBe(true);
    for (const p of POIS) expect(findPath(START, p), p.id).not.toBeNull();
  });
  it('paths only step to neighbouring tiles', () => {
    const path = findPath(START, { x: 18, y: 11 })!;
    let prev = START;
    for (const c of path) {
      expect(Math.abs(c.x - prev.x) + Math.abs(c.y - prev.y)).toBe(1);
      prev = c;
    }
  });
  it('cannot walk into water or trees', () => {
    expect(findPath(START, { x: 0, y: 0 })).toBeNull();
    expect(findPath(START, { x: 13, y: 7 })).toBeNull();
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
