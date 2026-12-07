export type Subject = 'math' | 'english' | 'science' | 'nutrition' | 'custom';

export const SUBJECTS: { id: Subject; name: string; emoji: string }[] = [
  { id: 'math', name: 'Math', emoji: '🔢' },
  { id: 'english', name: 'English', emoji: '📖' },
  { id: 'science', name: 'Science', emoji: '🔬' },
  { id: 'nutrition', name: 'Healthy eating', emoji: '🥕' },
  { id: 'custom', name: 'My lists', emoji: '📝' },
];

export interface Question {
  subject: Subject;
  /** Difficulty level 1 (easiest) to 5. */
  level: number;
  prompt: string;
  choices: string[];
  /** Index into choices of the right answer. */
  answer: number;
  /** Short, kid-friendly explanation shown after answering. */
  explain: string;
  /** Strategy tip that helps without giving the answer away. */
  hint?: string;
  /** Skill name for the parent progress report, like "addition" or "nouns". */
  skill?: string;
}

/** Random source so tests can be deterministic. Returns [0, 1). */
export type Rng = () => number;

export const randInt = (rng: Rng, min: number, max: number): number =>
  Math.floor(rng() * (max - min + 1)) + min;

export function shuffle<T>(rng: Rng, items: T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Seeded PRNG (mulberry32). */
export function seeded(seed: number): Rng {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build a question from a right answer and candidate wrong answers. */
export function withChoices(
  rng: Rng,
  base: Omit<Question, 'choices' | 'answer'>,
  right: string,
  wrong: string[],
): Question {
  const unique = [...new Set(wrong.filter((w) => w !== right))].slice(0, 3);
  // Numbers: top up with nearby values so there are always 4 choices.
  if (/^\d+$/.test(right)) {
    for (let k = 1; unique.length < 3; k++) {
      const c = String(Number(right) + k);
      if (!unique.includes(c)) unique.push(c);
    }
  }
  const choices = shuffle(rng, [right, ...unique]);
  return { ...base, choices, answer: choices.indexOf(right) };
}
