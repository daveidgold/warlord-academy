/**
 * The world's clock and weather. Pure numbers, no drawing: the 3D map reads them every frame.
 * The clock keeps running between screens, so coming back from a battle can mean coming back at dusk.
 */
export type WeatherKind = 'clear' | 'cloudy' | 'windy' | 'mist' | 'rain' | 'storm' | 'snow';

/** Everything the map needs to draw a kind of weather, each from 0 to 1 (wind can go higher). */
export interface Sky { cloud: number; rain: number; snow: number; wind: number; mist: number }

export const WEATHER: Record<WeatherKind, Sky & { name: string; emoji: string }> = {
  clear: { name: 'Sunny', emoji: '☀️', cloud: 0.25, rain: 0, snow: 0, wind: 0.5, mist: 0 },
  cloudy: { name: 'Cloudy', emoji: '⛅', cloud: 0.75, rain: 0, snow: 0, wind: 0.8, mist: 0.1 },
  windy: { name: 'Windy', emoji: '🍃', cloud: 0.5, rain: 0, snow: 0, wind: 1.7, mist: 0 },
  mist: { name: 'Misty', emoji: '🌫️', cloud: 0.6, rain: 0, snow: 0, wind: 0.3, mist: 1 },
  rain: { name: 'Rain', emoji: '🌧️', cloud: 0.95, rain: 0.6, snow: 0, wind: 1, mist: 0.3 },
  storm: { name: 'Storm', emoji: '⛈️', cloud: 1, rain: 1, snow: 0, wind: 2, mist: 0.35 },
  snow: { name: 'Snow', emoji: '❄️', cloud: 0.85, rain: 0, snow: 1, wind: 0.6, mist: 0.35 },
};

/** Each land has its own climate: how often each kind of weather comes along. */
export const CLIMATE: Record<string, Partial<Record<WeatherKind, number>>> = {
  ironhold: { clear: 4, cloudy: 2, rain: 2, snow: 2, storm: 1 },
  isles: { clear: 4, mist: 2, rain: 3, storm: 1 },
  aurelia: { clear: 6, windy: 2, cloudy: 1, rain: 1 },
  olympos: { clear: 4, windy: 2, storm: 2, snow: 1 },
};
const climate = (land: string) => CLIMATE[land] ?? CLIMATE.ironhold;

/** The next weather for a land, never the same twice in a row. */
export function nextWeather(land: string, now: WeatherKind | null, random: () => number = Math.random): WeatherKind {
  const options = (Object.entries(climate(land)) as [WeatherKind, number][]).filter(([k]) => k !== now);
  let roll = random() * options.reduce((n, [, w]) => n + w, 0);
  for (const [k, w] of options) { roll -= w; if (roll < 0) return k; }
  return options[options.length - 1][0];
}

/** Real seconds for one whole day. Daytime gets the bigger share, because nights are harder to see in. */
export const DAY_SECONDS = 300, NIGHT_SECONDS = 120;
const CYCLE = DAY_SECONDS + NIGHT_SECONDS, DAWN = 6, DUSK = 20;

/** Clock seconds to an hour from 0 to 24. */
export function hourAt(seconds: number): number {
  const s = ((seconds % CYCLE) + CYCLE) % CYCLE;
  return s < DAY_SECONDS ? DAWN + (s / DAY_SECONDS) * (DUSK - DAWN) : (DUSK + ((s - DAY_SECONDS) / NIGHT_SECONDS) * (24 - DUSK + DAWN)) % 24;
}
/** The other way round: the clock seconds (in the first day) at an hour. */
export function secondsAt(hour: number): number {
  return hour >= DAWN && hour < DUSK
    ? ((hour - DAWN) / (DUSK - DAWN)) * DAY_SECONDS
    : DAY_SECONDS + (((hour - DUSK + 24) % 24) / (24 - DUSK + DAWN)) * NIGHT_SECONDS;
}

const ramp = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0 in full day, 1 in full night. */
export const nightAt = (hour: number) => (hour < 12 ? 1 - ramp(5, 7, hour) : ramp(18.6, 20.6, hour));
/** How much of the golden light of sunrise or sunset there is. */
export const goldenAt = (hour: number) => Math.max(ramp(5, 6.4, hour) * (1 - ramp(6.6, 8.4, hour)), ramp(16.8, 18.6, hour) * (1 - ramp(19.2, 20.6, hour)));

export const TIMES = [
  { name: 'Morning', emoji: '🌅', from: 5, jump: 6.6 },
  { name: 'Day', emoji: '🌞', from: 8.5, jump: 11 },
  { name: 'Sunset', emoji: '🌇', from: 17, jump: 18.5 },
  { name: 'Night', emoji: '🌙', from: 20, jump: 21.5 },
];
export const timeIndex = (hour: number) => { let i = TIMES.length - 1; TIMES.forEach((t, k) => { if (hour >= t.from) i = k; }); return i; };

/** The living world: one clock for every land, and the weather of the land you are in. */
export class WorldSky {
  seconds = secondsAt(9);
  land = '';
  kind: WeatherKind = 'clear';
  /** The weather as it looks right now; it eases towards `kind`. */
  now: Sky = { ...WEATHER.clear };
  /** Snow lying on the ground and how wet it is. They follow the weather slowly, and stay when the map is redrawn. */
  settled = 0;
  wet = 0;
  private left = 60;

  constructor(private random: () => number = Math.random) {}
  get hour() { return hourAt(this.seconds); }

  /** Arrive in a land. A new land starts with its own fresh weather. */
  enter(land: string) {
    if (land === this.land) return;
    const first = !this.land;
    this.land = land;
    this.set(first ? 'clear' : nextWeather(land, null, this.random), true);
    this.settled = this.now.snow; this.wet = this.now.rain;
  }
  set(kind: WeatherKind, instant = false) {
    this.kind = kind;
    this.left = 70 + this.random() * 60;
    if (instant) this.now = { ...WEATHER[kind] };
  }
  tick(dt: number) {
    this.seconds += dt;
    this.left -= dt;
    if (this.left <= 0) this.set(nextWeather(this.land, this.kind, this.random));
    const to = WEATHER[this.kind], k = 1 - Math.exp(-dt / 2.5);
    for (const f of ['cloud', 'rain', 'snow', 'wind', 'mist'] as const) this.now[f] += (to[f] - this.now[f]) * k;
    this.settled += (this.now.snow - this.settled) * Math.min(1, dt / 9);
    this.wet += (this.now.rain - this.wet) * Math.min(1, dt / (this.now.rain > this.wet ? 5 : 14));
  }
  /** Skip ahead to the next part of the day. */
  nextTime() { this.seconds = secondsAt(TIMES[(timeIndex(this.hour) + 1) % TIMES.length].jump); }
  /** Step through the kinds of weather this land has. */
  nextKind() {
    const kinds = Object.keys(climate(this.land)) as WeatherKind[];
    this.set(kinds[(kinds.indexOf(this.kind) + 1) % kinds.length]);
  }
}
export const worldSky = new WorldSky();
