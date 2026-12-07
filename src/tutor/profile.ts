import type { Question } from '../questions/types';
import type { Save } from '../state';
import type { LearnerProfile, SkillMemory, TutorAnswer } from './types';

const RECENT = 8;
const DAYS = 30;

export const skillOf = (q: Question) => q.skill ?? q.subject;

/** The active player's learner profile, created on first use. */
export function profileOf(s: Save): LearnerProfile {
  s.profiles ??= {};
  const id = s.activeProfile ?? 'p1';
  s.activeProfile = id;
  const p = (s.profiles[id] ??= { id, name: s.name || 'Player', grade: s.parent?.grade ?? 2, interests: [], skills: {}, days: [], answered: 0 });
  p.name = s.name || p.name;
  if (s.parent?.grade) p.grade = s.parent.grade;
  if (s.country && !p.interests.includes(s.country)) p.interests.push(s.country);
  return p;
}

export const memoryOf = (p: LearnerProfile, skill: string): SkillMemory =>
  p.skills[skill] ?? { seen: 0, right: 0, recent: [], hints: 0 };

/** How sure the child is with a skill, from recent answers: 0 to 1, or null if new. */
export function confidence(m: SkillMemory): number | null {
  if (!m.recent.length) return null;
  return m.recent.reduce<number>((t, r) => t + r, 0) / m.recent.length;
}

/** Remember an answer in the profile. */
export function remember(p: LearnerProfile, q: Question, a: TutorAnswer, today = new Date().toISOString().slice(0, 10)): void {
  const skill = skillOf(q);
  const m = { ...memoryOf(p, skill) };
  m.seen++;
  if (a.right) m.right++;
  if (a.hinted) m.hints++;
  m.recent = [...m.recent, a.right ? 1 : 0].slice(-RECENT) as (0 | 1)[];
  if (!a.right) m.lastMiss = q.prompt;
  p.skills = { ...p.skills, [skill]: m };
  p.answered++;
  if (p.days[p.days.length - 1] !== today) p.days = [...p.days, today].slice(-DAYS);
}

/** Days in a row the child has played, ending today or yesterday. */
export function dayStreak(p: LearnerProfile, today = new Date()): number {
  const set = new Set(p.days);
  const d = new Date(today);
  if (!set.has(d.toISOString().slice(0, 10))) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  while (set.has(d.toISOString().slice(0, 10))) { n++; d.setUTCDate(d.getUTCDate() - 1); }
  return n;
}
