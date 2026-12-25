/** Every 3D character by unit id. */
import { CHARS, Gear, Rig } from './chars';
import { CAST } from './cast';

export const MODELS: Record<string, (g: Gear) => Rig> = { ...CHARS, ...CAST };
export const hasModel = (id: string) => id in MODELS;
