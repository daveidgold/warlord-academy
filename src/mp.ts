import { maxMp } from './gear/gear';
import type { Save } from './state';

/** MP: Power Moves cost MP. Kids earn it by answering questions, in or out of battle. */
export const POWER_COST = 3;
export const FOCUS_GAIN = { right: 3, wrong: 1 };
export const STUDY_GAIN = 2; // per right answer at a Study Stone, for every teammate

export const TEAM_MAX = 4;

/** Animals that go into battle: the chosen team, or the first four friends. */
export const activeTeam = (s: Save): string[] =>
  (s.team ?? s.party).filter((id) => s.party.includes(id)).slice(0, TEAM_MAX);

export const teamIds = (s: Save): string[] => ['hero', ...activeTeam(s)];

/** Put an animal in or out of the battle team. Returns false if the team is full. */
export function toggleTeam(s: Save, id: string): boolean {
  const cur = activeTeam(s);
  if (cur.includes(id)) s.team = cur.filter((x) => x !== id);
  else if (cur.length >= TEAM_MAX) return false;
  else s.team = [...cur, id];
  return true;
}

/** A new friend joins the battle team if there is room. */
export function joinTeam(s: Save, id: string): boolean {
  if (!s.party.includes(id)) s.party.push(id);
  const cur = activeTeam(s);
  if (cur.includes(id)) return true;
  if (cur.length >= TEAM_MAX) { s.team = cur; return false; }
  s.team = [...cur, id];
  return true;
}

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

/** Hard mode: friends who fell in battle leave for good. Their gear goes back to the bag. */
export function loseFriends(s: Save, ids: string[]): string[] {
  const lost = ids.filter((id) => id !== 'hero' && s.party.includes(id));
  for (const id of lost) {
    s.party = s.party.filter((x) => x !== id);
    if (s.team) s.team = s.team.filter((x) => x !== id);
    const eq = s.equipment?.[id];
    if (eq) {
      s.inventory ??= {};
      for (const item of Object.values(eq)) if (item) s.inventory[item] = (s.inventory[item] ?? 0) + 1;
      delete s.equipment![id];
    }
    if (s.mp) delete s.mp[id];
  }
  return lost;
}
