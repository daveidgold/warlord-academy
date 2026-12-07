import { nextQuestion, Progress } from './engine';
import { hasHistory, historyQuestion } from './history';
import { Question, Rng } from './types';

/** Pick a question, mixing in local history reading questions in lands that have them. */
export function pickQuestion(rng: Rng, progress: Progress, country?: string): Question {
  if (hasHistory(country) && rng() < 0.3) return historyQuestion(rng, progress.english.level, country);
  return nextQuestion(rng, progress);
}
