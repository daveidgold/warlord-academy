import type { Question } from '../questions/types';
import type { Save } from '../state';
import { AiTutor } from './ai';
import { PretendTutor } from './pretend';
import { profileOf, remember, skillOf } from './profile';
import type { Recap, SessionEntry, Tutor, TutorContext } from './types';

export type { Tutor, TutorContext, Recap } from './types';

const pretend = new PretendTutor();
const ai = new AiTutor();
export const TUTORS: Tutor[] = [pretend, ai];

/** The tutor in use: the AI one only if a parent picked it and it is available. */
export function tutorFor(s: Save): Tutor {
  return s.parent?.tutor === 'ai' && ai.available ? ai : pretend;
}

/** Hooks the question screen uses to talk to the tutor. */
export interface AskTutor {
  name: string;
  before(): Promise<string | null>;
  hint(): Promise<string>;
  after(right: boolean, hinted: boolean, chosen: string): Promise<string>;
}

let session: SessionEntry[] = [];
/** Start a fresh session (one battle). */
export const startSession = () => { session = []; };
export const sessionEntries = () => session.slice();

/** If the tutor fails, the game carries on without it. */
const safe = async <T,>(f: () => Promise<T>, fallback: T): Promise<T> => { try { return await f(); } catch { return fallback; } };

export function tutorHooks(s: Save, q: Question, ctx: TutorContext): AskTutor {
  const t = tutorFor(s);
  const p = profileOf(s);
  const start = Date.now();
  return {
    name: t.name,
    before: () => safe(() => t.before(p, q, ctx), null),
    hint: () => safe(() => t.hint(p, q, ctx), q.hint ?? 'Read the question twice.'),
    after: async (right, hinted, chosen) => {
      const a = { right, hinted, chosen, seconds: (Date.now() - start) / 1000 };
      const line = await safe(() => t.after(p, q, a, ctx), '');
      remember(p, q, a);
      session.push({ skill: skillOf(q), subject: q.subject, right, hinted, seconds: a.seconds });
      return line;
    },
  };
}

export async function recapFor(s: Save, ctx: TutorContext): Promise<Recap | null> {
  const t = tutorFor(s);
  return safe(() => t.recap(profileOf(s), session, ctx), null);
}
