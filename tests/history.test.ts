import { describe, expect, it } from 'vitest';
import {
  AURELIA_NOTES,
  hasHistory,
  HISTORY_BANKS,
  historyQuestion,
  ISLES_HISTORY,
  ISLES_NOTES,
  OLYMPOS_NOTES,
} from '../src/questions/history';
import { seeded } from '../src/questions/types';

const NOTES: Record<string, string[]> = { isles: ISLES_NOTES, aurelia: AURELIA_NOTES, olympos: OLYMPOS_NOTES };

describe('history banks', () => {
  it('has the expected banks', () => {
    expect(Object.keys(HISTORY_BANKS).sort()).toEqual(['aurelia', 'isles', 'olympos']);
    expect(hasHistory('isles')).toBe(true);
    expect(hasHistory('aurelia')).toBe(true);
    expect(hasHistory('olympos')).toBe(true);
    expect(hasHistory('ironhold')).toBe(false);
    expect(hasHistory()).toBe(false);
    expect(hasHistory('toString')).toBe(false);
  });

  for (const [country, bank] of Object.entries(HISTORY_BANKS)) {
    describe(country, () => {
      it('has at least 10 notes', () => {
        expect(NOTES[country].length).toBeGreaterThanOrEqual(10);
      });
      it('has items at every level, each valid', () => {
        for (let lv = 1; lv <= 5; lv++) expect(bank.some((i) => i[0] === lv)).toBe(true);
        for (const [level, , right, wrong] of bank) {
          expect(level).toBeGreaterThanOrEqual(1);
          expect(level).toBeLessThanOrEqual(5);
          expect(wrong).toHaveLength(3);
          expect(wrong).not.toContain(right);
          expect(new Set([right, ...wrong]).size).toBe(4);
        }
      });
      it('keeps prompts short', () => {
        for (const [, prompt] of bank) expect(prompt.length).toBeLessThanOrEqual(220);
      });
      it('builds questions with 4 unique choices including the right answer', () => {
        const rng = seeded(5);
        for (let i = 0; i < 100; i++) {
          const q = historyQuestion(rng, 1 + (i % 5), country);
          expect(q.subject).toBe('english');
          expect(q.choices).toHaveLength(4);
          expect(new Set(q.choices).size).toBe(4);
          const item = bank.find((it) => it[1] === q.prompt && it[2] === q.choices[q.answer]);
          expect(item).toBeDefined();
        }
      });
    });
  }

  it('defaults to the isles bank', () => {
    const q = historyQuestion(seeded(1), 3);
    expect(ISLES_HISTORY.some((it) => it[1] === q.prompt)).toBe(true);
  });
});
