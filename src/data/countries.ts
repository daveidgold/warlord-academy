import { HIDDEN_ISLES, IRONHOLD, ISLES_ARRIVAL, Country, Line } from './world';
import { ISLES_NOTES } from '../questions/history';

export interface Land {
  id: string;
  name: string;
  emoji: string;
  blurb: string;
  /** Place id (in any country) that must be cleared to travel here. */
  requires?: string;
  country?: Country;
  arrival?: Line[];
  notes?: { title: string; items: string[] };
  /** Map position on the travel screen, percent. */
  x: number;
  y: number;
}

/** The four lands of the world. Aurelia and Olympos come in v0.6. */
export const LANDS: Land[] = [
  { id: 'ironhold', name: 'Ironhold', emoji: '🏰', blurb: 'Castles and knights', country: IRONHOLD, x: 22, y: 34 },
  {
    id: 'isles', name: 'The Hidden Isles', emoji: '⛩️', blurb: 'Ninja, samurai and cherry blossoms', requires: 'keep',
    country: HIDDEN_ISLES, arrival: ISLES_ARRIVAL, notes: { title: '🏯 Hidden Isles history', items: ISLES_NOTES }, x: 80, y: 30,
  },
  { id: 'aurelia', name: 'Aurelia', emoji: '🏛️', blurb: 'Roman roads and legions (coming soon)', x: 40, y: 74 },
  { id: 'olympos', name: 'Olympos', emoji: '🏺', blurb: 'Greek myths and heroes (coming soon)', x: 66, y: 78 },
];

export const landOf = (id: string | undefined): Land => LANDS.find((l) => l.id === (id ?? 'ironhold')) ?? LANDS[0];

export const landOpen = (cleared: string[], l: Land) => !!l.country && (!l.requires || cleared.includes(l.requires));

/** Every place in every land, for lookups by id. */
export const allPlaces = () => LANDS.flatMap((l) => l.country?.places ?? []);
