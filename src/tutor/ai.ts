import type { Question } from '../questions/types';
import type { LearnerProfile, Recap, SessionEntry, Tutor, TutorAnswer, TutorContext } from './types';

/**
 * Placeholder for the real AI tutor. It is switched off on purpose: no
 * network calls and no tokens until it is built (see docs/tutor.md).
 * To build it, implement each method by calling a model with the profile,
 * question and context, and keep the same rules as the PretendTutor.
 */
export class AiTutor implements Tutor {
  readonly id = 'ai' as const;
  readonly name = 'Wren';
  readonly available = false;
  private off(): never { throw new Error('The AI tutor is not set up yet.'); }
  async before(_p: LearnerProfile, _q: Question, _c: TutorContext): Promise<string | null> { return this.off(); }
  async hint(_p: LearnerProfile, _q: Question, _c: TutorContext): Promise<string> { return this.off(); }
  async after(_p: LearnerProfile, _q: Question, _a: TutorAnswer, _c: TutorContext): Promise<string> { return this.off(); }
  async recap(_p: LearnerProfile, _s: SessionEntry[], _c: TutorContext): Promise<Recap | null> { return this.off(); }
}
