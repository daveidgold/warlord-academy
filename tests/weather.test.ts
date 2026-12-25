import { describe, expect, it } from 'vitest';
import { CLIMATE, DAY_SECONDS, goldenAt, hourAt, nextWeather, nightAt, NIGHT_SECONDS, secondsAt, TIMES, timeIndex, WEATHER, WeatherKind, WorldSky } from '../src/data/weather';
import { OVERWORLDS } from '../src/data/overworld';

describe('the world clock', () => {
  it('runs through a whole day and starts again', () => {
    expect(hourAt(0)).toBe(6);
    expect(hourAt(DAY_SECONDS)).toBeCloseTo(20);
    expect(hourAt(DAY_SECONDS + NIGHT_SECONDS)).toBe(6);
    for (const h of [0, 3, 6, 9, 12, 19, 20, 23]) expect(hourAt(secondsAt(h))).toBeCloseTo(h);
  });
  it('is bright at noon, dark at midnight and golden at sunset', () => {
    expect(nightAt(12)).toBe(0);
    expect(nightAt(0)).toBe(1);
    expect(goldenAt(12)).toBe(0);
    expect(goldenAt(18.6)).toBeGreaterThan(0.9);
  });
  it('skips to the next part of the day, all the way round', () => {
    const w = new WorldSky(() => 0.5);
    const seen = [0, 1, 2, 3].map(() => { w.nextTime(); return TIMES[timeIndex(w.hour)].name; });
    expect(seen).toEqual(['Sunset', 'Night', 'Morning', 'Day']);
    expect(timeIndex(3)).toBe(3); // the small hours are still night
  });
});

describe('weather', () => {
  it('every land has a climate', () => {
    for (const land of Object.keys(OVERWORLDS)) expect(CLIMATE[land], land).toBeTruthy();
  });
  it('only picks weather the land has, and never the same twice in a row', () => {
    for (const land of Object.keys(CLIMATE)) for (let now: WeatherKind | null = null, i = 0; i < 200; i++) {
      const k: WeatherKind = nextWeather(land, now);
      expect(CLIMATE[land][k]).toBeGreaterThan(0);
      expect(k).not.toBe(now);
      now = k;
    }
  });
  it('starts sunny, eases into new weather, and changes by itself after a while', () => {
    const w = new WorldSky(() => 0);
    w.enter('isles');
    expect(w.kind).toBe('clear');
    w.set('storm'); w.tick(0.1);
    expect(w.now.rain).toBeGreaterThan(0); expect(w.now.rain).toBeLessThan(0.2);
    for (let i = 0; i < 300; i++) w.tick(0.1);
    expect(w.now.rain).toBeCloseTo(WEATHER.storm.rain, 2);
    for (let i = 0; i < 500; i++) w.tick(0.1);
    expect(w.kind).not.toBe('storm');
  });
  it('keeps its weather when you come back from a battle', () => {
    const w = new WorldSky(() => 0.5);
    w.enter('olympos');
    w.set('rain'); for (let i = 0; i < 300; i++) w.tick(0.1);
    w.set('snow'); for (let i = 0; i < 300; i++) w.tick(0.1);
    const lying = w.settled, wet = w.wet;
    expect(lying).toBeGreaterThan(0.8); expect(wet).toBeGreaterThan(0); expect(wet).not.toBeCloseTo(w.now.rain, 3);
    w.enter('olympos');
    expect(w.kind).toBe('snow'); expect(w.settled).toBe(lying); expect(w.wet).toBe(wet);
  });
});
