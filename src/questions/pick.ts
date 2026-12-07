import { nextQuestion, Progress } from './engine';
import { historyQuestion } from './history';
import { Question, Rng } from './types';

/** Pick a question, mixing in local history reading questions in lands that have them. */
export function pickQuestion(rng: Rng, progress: Progress, country?: string): Question {
  if (country === 'isles' && rng() < 0.3) return historyQuestion(rng, progress.english.level);
  return nextQuestion(rng, progress);
}
