import { describe, expect, it } from 'vitest';
import { mathQuestion } from '../src/questions/math';
import { englishQuestion, ENGLISH_BANK } from '../src/questions/english';
import { newProgress, nextQuestion, recordAnswer } from '../src/questions/engine';
import { seeded } from '../src/questions/types';

const evalMath = (p: string) => {
  const m = p.match(/^(\d+) ([+−×÷]) (\d+) = \?$/);
  if (!m) return null;
  const [a, op, b] = [Number(m[1]), m[2], Number(m[3])];
  return op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
};

describe('math questions', () => {
  it('always have a correct, unique answer among 4 choices', () => {
    const rng = seeded(1);
    for (let level = 1; level <= 5; level++) {
      for (let i = 0; i < 300; i++) {
        const q = mathQuestion(rng, level);
        expect(q.choices.length).toBeGreaterThanOrEqual(3);
        expect(new Set(q.choices).size).toBe(q.choices.length);
        const expected = evalMath(q.prompt);
        if (expected !== null) expect(q.choices[q.answer]).toBe(String(expected));
        q.choices.forEach((c) => expect(Number(c)).toBeGreaterThanOrEqual(0));
      }
    }
  });

  it('keeps level 1 within 20', () => {
    const rng = seeded(7);
    for (let i = 0; i < 200; i++) {
      const q = mathQuestion(rng, 1);
      expect(Number(q.choices[q.answer])).toBeLessThanOrEqual(20);
    }
  });
});

describe('english questions', () => {
  it('bank has items at every level with 3 distinct wrong answers', () => {
    for (let lv = 1; lv <= 5; lv++) expect(ENGLISH_BANK.some((i) => i[0] === lv)).toBe(true);
    for (const [, , right, wrong] of ENGLISH_BANK) {
      expect(wrong).toHaveLength(3);
      expect(new Set([right, ...wrong]).size).toBe(4);
    }
  });
  it('marks the right choice', () => {
    const rng = seeded(3);
    for (let i = 0; i < 100; i++) {
      const q = englishQuestion(rng, 1 + (i % 5));
      const item = ENGLISH_BANK.find((it) => it[1] === q.prompt && it[2] === q.choices[q.answer]);
      expect(item).toBeDefined();
    }
  });
});

describe('adaptive engine', () => {
  it('levels up after 3 right and down after 2 misses', () => {
    let t = newProgress(2).math;
    t = recordAnswer(recordAnswer(recordAnswer(t, true), true), true);
    expect(t.level).toBe(3);
    t = recordAnswer(recordAnswer(t, false), false);
    expect(t.level).toBe(2);
    expect(t.answered).toBe(5);
    expect(t.correct).toBe(3);
  });
  it('stays within 1..5', () => {
    let t = { ...newProgress(5).math };
    for (let i = 0; i < 10; i++) t = recordAnswer(t, true);
    expect(t.level).toBe(5);
    for (let i = 0; i < 20; i++) t = recordAnswer(t, false);
    expect(t.level).toBe(1);
  });
  it('picks both subjects', () => {
    const rng = seeded(9), p = newProgress();
    const subjects = new Set(Array.from({ length: 30 }, () => nextQuestion(rng, p).subject));
    expect(subjects).toEqual(new Set(['math', 'english']));
  });
});
