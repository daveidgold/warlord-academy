import { describe, expect, it } from 'vitest';
import { Battle, genHeights, hashId, heightAt, moveCost } from '../src/battle/logic';

const field = (map: string[], hts?: number[][]): Battle => ({ map, units: [], w: map[0].length, h: map.length, hts });

describe('raised ground', () => {
  it('climbing one level costs an extra move, two is too steep', () => {
    const b = field(['...'], [[0, 1, 2]]);
    expect(moveCost(b, 1, 0, false, { x: 0, y: 0 })).toBe(2);
    expect(moveCost(b, 2, 0, false, { x: 0, y: 0 })).toBe(Infinity);
    expect(moveCost(b, 0, 0, false, { x: 1, y: 0 })).toBe(1);
    expect(moveCost(b, 2, 0, true, { x: 0, y: 0 })).toBe(1);
  });
  it('hills are high with slopes around them, and maps are stable', () => {
    const map = ['.....', '..^..', '.....', '.....', '.....'];
    const h = genHeights(map, hashId('thornwood'));
    expect(h[1][2]).toBe(2);
    expect(h[1][1]).toBeGreaterThanOrEqual(1);
    expect(genHeights(map, hashId('thornwood'))).toEqual(h);
    expect(heightAt(field(map, h), 2, 1)).toBe(2);
  });
});
