import { AURELIA, AURELIA_ARRIVAL, HIDDEN_ISLES, IRONHOLD, ISLES_ARRIVAL, OLYMPOS, OLYMPOS_ARRIVAL, Country, Line } from './world';
import { AURELIA_NOTES, ISLES_NOTES, OLYMPOS_NOTES } from '../questions/history';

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

/** The four lands of the world. */
export const LANDS: Land[] = [
  { id: 'ironhold', name: 'Ironhold', emoji: '🏰', blurb: 'Castles and knights', country: IRONHOLD, x: 22, y: 34 },
  {
    id: 'isles', name: 'The Hidden Isles', emoji: '⛩️', blurb: 'Ninja, samurai and cherry blossoms', requires: 'keep',
    country: HIDDEN_ISLES, arrival: ISLES_ARRIVAL, notes: { title: '🏯 Hidden Isles history', items: ISLES_NOTES }, x: 80, y: 30,
  },
  {
    id: 'aurelia', name: 'Aurelia', emoji: '🏛️', blurb: 'Roman roads and legions', requires: 'fortress',
    country: AURELIA, arrival: AURELIA_ARRIVAL, notes: { title: '🏛️ Aurelia history (ancient Rome)', items: AURELIA_NOTES }, x: 40, y: 74,
  },
  {
    id: 'olympos', name: 'Olympos', emoji: '🏺', blurb: 'Greek temples and old stories', requires: 'arena',
    country: OLYMPOS, arrival: OLYMPOS_ARRIVAL, notes: { title: '🏺 Olympos history and myths (ancient Greece)', items: OLYMPOS_NOTES }, x: 66, y: 78,
  },
];

export const landOf = (id: string | undefined): Land => LANDS.find((l) => l.id === (id ?? 'ironhold')) ?? LANDS[0];

export const landOpen = (cleared: string[], l: Land) => !!l.country && (!l.requires || cleared.includes(l.requires));

/** Every place in every land, for lookups by id. */
export const allPlaces = () => LANDS.flatMap((l) => l.country?.places ?? []);
