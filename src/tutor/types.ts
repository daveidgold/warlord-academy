import type { Question } from '../questions/types';

/**
 * The tutor contract. The game only talks to a Tutor through this interface,
 * so the rule-based PretendTutor can later be swapped for a real AI tutor
 * without touching game code. Every method is async because a real tutor
 * would call a model over the network.
 */
export interface Tutor {
  readonly id: 'pretend' | 'ai';
  readonly name: string;
  /** False when the tutor cannot run (for example, the AI tutor before it is set up). */
  readonly available: boolean;
  /** A short line before the child answers, or null to stay quiet. */
  before(p: LearnerProfile, q: Question, ctx: TutorContext): Promise<string | null>;
  /** A hint that helps without giving the answer away. */
  hint(p: LearnerProfile, q: Question, ctx: TutorContext): Promise<string>;
  /** Feedback after an answer. Should be specific and honest, never empty praise. */
  after(p: LearnerProfile, q: Question, a: TutorAnswer, ctx: TutorContext): Promise<string>;
  /** End-of-battle recap from this session's answers. */
  recap(p: LearnerProfile, session: SessionEntry[], ctx: TutorContext): Promise<Recap | null>;
}

export interface TutorContext {
  /** Where the question came from. */
  place: 'battle' | 'stone' | 'revive' | 'focus';
  /** Land the child is in, for themed lines. */
  land?: string;
  /** Power move or action name. */
  move?: string;
}

export interface TutorAnswer {
  right: boolean;
  hinted: boolean;
  /** What the child picked or typed. */
  chosen: string;
  /** Seconds taken to answer. */
  seconds: number;
}

/** What the tutor remembers about one skill. */
export interface SkillMemory {
  seen: number;
  right: number;
  /** Last answers, newest last: 1 right, 0 wrong. */
  recent: (0 | 1)[];
  hints: number;
  /** The last question this child missed for this skill, for "like last time" lines. */
  lastMiss?: string;
}

/**
 * One child's learner profile. Kept per player from day one so family play
 * can add more players later without changing the tutor.
 */
export interface LearnerProfile {
  id: string;
  name: string;
  grade: 2 | 3;
  /** Topics the child seems to enjoy (lands visited, animals befriended). */
  interests: string[];
  skills: Record<string, SkillMemory>;
  /** Days the child has played, as YYYY-MM-DD, newest last (kept short). */
  days: string[];
  answered: number;
}

export interface SessionEntry {
  skill: string;
  subject: string;
  right: boolean;
  hinted: boolean;
  seconds: number;
}

export interface Recap {
  /** One or two sentences, in the tutor's voice. */
  headline: string;
  /** Skill that went well this battle, if any. */
  strong?: string;
  /** Skill to practice next, if any. */
  practice?: string;
  /** A tip for the practice skill. */
  tip?: string;
  /** A short fun fact tied to an interest. */
  curiosity?: string;
}
