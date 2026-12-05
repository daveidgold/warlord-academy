import { maxMp } from './gear/gear';
import type { Save } from './state';

/** MP: Power Moves cost MP. Kids earn it by answering questions, in or out of battle. */
export const POWER_COST = 3;
export const FOCUS_GAIN = { right: 3, wrong: 1 };
export const STUDY_GAIN = 2; // per right answer at a Study Stone, for every teammate

export const teamIds = (s: Save): string[] => ['hero', ...s.party];

export const mpMax = (s: Save, id: string): number => maxMp(s.equipment?.[id]);

/** Current MP. New teammates start full. */
export function getMp(s: Save, id: string): number {
  const max = mpMax(s, id);
  return Math.max(0, Math.min(max, s.mp?.[id] ?? max));
}

export function setMp(s: Save, id: string, value: number): void {
  s.mp = { ...s.mp, [id]: Math.max(0, Math.min(mpMax(s, id), Math.round(value))) };
}

/** Add MP to the whole team; returns how much each actually gained. */
export function addTeamMp(s: Save, amount: number): Record<string, number> {
  const gained: Record<string, number> = {};
  for (const id of teamIds(s)) {
    const before = getMp(s, id);
    setMp(s, id, before + amount);
    gained[id] = getMp(s, id) - before;
  }
  return gained;
}

export const teamFull = (s: Save): boolean => teamIds(s).every((id) => getMp(s, id) >= mpMax(s, id));
