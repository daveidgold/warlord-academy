import { englishQuestion } from './english';
import { mathQuestion } from './math';
import { nutritionQuestion, scienceQuestion } from './science';
import { Question, Rng, Subject } from './types';

export interface SkillTrack {
  level: number;
  streak: number;
  misses: number;
  correct: number;
  answered: number;
}

export type Progress = Record<Subject, SkillTrack>;

const track = (level: number): SkillTrack => ({ level, streak: 0, misses: 0, correct: 0, answered: 0 });

export const newProgress = (startLevel = 2): Progress => ({
  math: track(startLevel),
  english: track(startLevel),
  science: track(startLevel),
  nutrition: track(startLevel),
  custom: track(startLevel),
});

/** Older saves only track math and English: fill in the rest. */
export function ensureProgress(p: Partial<Progress>): Progress {
  const start = p.math?.level ?? 2;
  const out = { ...newProgress(start), ...p } as Progress;
  return out;
}

export function nextQuestion(rng: Rng, progress: Progress, subject?: Subject): Question {
  const s: Subject = subject ?? (rng() < 0.5 ? 'math' : 'english');
  const lv = progress[s].level;
  if (s === 'science') return scienceQuestion(rng, lv);
  if (s === 'nutrition') return nutritionQuestion(rng, lv);
  return s === 'math' ? mathQuestion(rng, lv) : englishQuestion(rng, lv);
}

/**
 * Adaptive difficulty: 3 right in a row moves up a level,
 * 2 misses in a row moves down. Returns the updated track.
 */
export function recordAnswer(track: SkillTrack, right: boolean): SkillTrack {
  const t = { ...track, answered: track.answered + 1 };
  if (right) {
    t.correct++;
    t.streak++;
    t.misses = 0;
    if (t.streak >= 3 && t.level < 5) {
      t.level++;
      t.streak = 0;
    }
  } else {
    t.streak = 0;
    t.misses++;
    if (t.misses >= 2 && t.level > 1) {
      t.level--;
      t.misses = 0;
    }
  }
  return t;
}
