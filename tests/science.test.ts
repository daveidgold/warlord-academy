import { describe, expect, it } from 'vitest';
import { englishQuestion } from '../src/questions/english';
import { mathQuestion } from '../src/questions/math';
import { newProgress, nextQuestion } from '../src/questions/engine';
import { NUTRITION, nutritionQuestion, SCIENCE, scienceQuestion } from '../src/questions/science';
import { seeded } from '../src/questions/types';

const banks = { science: SCIENCE, nutrition: NUTRITION };
const makers = { science: scienceQuestion, nutrition: nutritionQuestion };

describe('science and nutrition banks', () => {
  for (const [name, bank] of Object.entries(banks)) {
    describe(name, () => {
      it('has every level present', () => {
        for (let lv = 1; lv <= 5; lv++) expect(bank.some((i) => i[0] === lv)).toBe(true);
      });
      it('has valid items', () => {
        for (const [level, skill, prompt, right, wrong, explain] of bank) {
          expect(level).toBeGreaterThanOrEqual(1);
          expect(level).toBeLessThanOrEqual(5);
          expect(skill.length).toBeGreaterThan(0);
          expect(prompt.length).toBeLessThanOrEqual(160);
          expect(explain.length).toBeGreaterThan(0);
          expect(wrong).toHaveLength(3);
          expect(wrong).not.toContain(right);
          expect(new Set([right, ...wrong]).size).toBe(4);
        }
      });
      it('generates good questions', () => {
        const make = makers[name as 'science' | 'nutrition'];
        for (let seed = 1; seed <= 300; seed++) {
          const q = make(seeded(seed), 1 + (seed % 5));
          expect(q.subject).toBe(name);
          expect(q.skill).toBeTruthy();
          expect(q.choices).toHaveLength(4);
          expect(new Set(q.choices).size).toBe(4);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThan(4);
        }
      });
    });
  }

  it('routes subjects through nextQuestion', () => {
    const p = newProgress(3);
    expect(nextQuestion(seeded(1), p, 'science').subject).toBe('science');
    expect(nextQuestion(seeded(1), p, 'nutrition').subject).toBe('nutrition');
  });
});

describe('skill tags', () => {
  it('every math and English question has a skill', () => {
    for (let seed = 1; seed <= 500; seed++) {
      for (let lv = 1; lv <= 5; lv++) {
        expect(mathQuestion(seeded(seed), lv).skill).toBeTruthy();
        expect(englishQuestion(seeded(seed * 7), lv).skill).toBeTruthy();
      }
    }
  });
});
