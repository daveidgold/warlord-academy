import { describe, expect, it } from 'vitest';
import { historyQuestion, ISLES_HISTORY, ISLES_NOTES } from '../src/questions/history';
import { seeded } from '../src/questions/types';

describe('hidden isles history', () => {
  it('has 10 to 12 notes', () => {
    expect(ISLES_NOTES.length).toBeGreaterThanOrEqual(10);
    expect(ISLES_NOTES.length).toBeLessThanOrEqual(12);
  });
  it('bank has items at every level with 3 distinct wrong answers', () => {
    for (let lv = 1; lv <= 5; lv++) expect(ISLES_HISTORY.some((i) => i[0] === lv)).toBe(true);
    for (const [, , right, wrong] of ISLES_HISTORY) {
      expect(wrong).toHaveLength(3);
      expect(new Set([right, ...wrong]).size).toBe(4);
    }
  });
  it('keeps prompts short', () => {
    for (const [, prompt] of ISLES_HISTORY) expect(prompt.length).toBeLessThanOrEqual(220);
  });
  it('marks the right choice', () => {
    const rng = seeded(5);
    for (let i = 0; i < 100; i++) {
      const q = historyQuestion(rng, 1 + (i % 5));
      expect(q.subject).toBe('english');
      expect(q.choices).toHaveLength(4);
      const item = ISLES_HISTORY.find((it) => it[1] === q.prompt && it[2] === q.choices[q.answer]);
      expect(item).toBeDefined();
    }
  });
});
