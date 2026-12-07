import { describe, expect, it } from 'vitest';
import {
  activeSubjects, buildReport, chooseSubject, customQuestion, exportLists, importLists, misspell, parentOf, parseHomework,
  parseSpelling, pickFor, recordFor, setGrade,
} from '../src/parent';
import { seeded } from '../src/questions/types';
import { newSave } from '../src/state';

const save = () => newSave('Gio', 'fox');

describe('parent settings', () => {
  it('defaults keep math and English normal', () => {
    const p = parentOf(save());
    expect(p.weights.math).toBe(2);
    expect(p.weights.english).toBe(2);
    expect(activeSubjects(p).map((x) => x.id)).not.toContain('custom');
  });
  it('weights steer subjects, and turning everything off falls back to math and English', () => {
    const s = save();
    const p = parentOf(s);
    p.weights = { math: 0, english: 0, science: 3, nutrition: 0, custom: 0 };
    const rng = seeded(1);
    for (let i = 0; i < 50; i++) expect(chooseSubject(rng, p)).toBe('science');
    p.weights.science = 0;
    expect(activeSubjects(p).map((x) => x.id)).toEqual(['math', 'english']);
  });
  it('grade sets the starting level', () => {
    const s = save();
    setGrade(s, 3);
    expect(s.progress.math.level).toBe(3);
    expect(s.progress.science.level).toBe(3);
  });
  it('pickFor asks science when only science is on', () => {
    const s = save();
    parentOf(s).weights = { math: 0, english: 0, science: 2, nutrition: 0, custom: 0 };
    const q = pickFor(seeded(3), s);
    expect(q.subject).toBe('science');
    expect(new Set(q.choices).size).toBe(4);
  });
});

describe('custom lists', () => {
  it('parses spelling words and homework lines', () => {
    expect(parseSpelling('Because, friend\n  said ;said\n123')).toEqual(['because', 'friend', 'said']);
    expect(parseHomework('2+2 | 4 | 5\nbad line\nCapital of Italy? | Rome | Paris | Oslo | Lima')).toEqual([
      { q: '2+2', a: '4', wrong: ['5'] },
      { q: 'Capital of Italy?', a: 'Rome', wrong: ['Paris', 'Oslo', 'Lima'] },
    ]);
  });
  it('makes 3 different misspellings', () => {
    const rng = seeded(7);
    for (const w of ['because', 'friend', 'cat', 'school']) {
      const m = misspell(rng, w);
      expect(m.length).toBe(3);
      expect(m).not.toContain(w);
    }
  });
  it('builds 4-choice custom questions', () => {
    const s = save();
    const p = parentOf(s);
    p.spelling = ['because'];
    p.items = [{ q: '7 + 8', a: '15', wrong: [] }];
    const rng = seeded(11);
    for (let i = 0; i < 30; i++) {
      const q = customQuestion(rng, p);
      expect(q.subject).toBe('custom');
      expect(new Set(q.choices).size).toBe(4);
      expect(['because', '15']).toContain(q.choices[q.answer]);
    }
  });
  it('exports and imports lists', () => {
    const a = parentOf(save());
    a.spelling = ['friend'];
    a.items = [{ q: 'Q', a: 'A', wrong: ['B'] }];
    const b = parentOf(save());
    expect(importLists(b, exportLists(a))).toEqual({ spelling: 1, items: 1 });
    expect(b.spelling).toEqual(['friend']);
    expect(() => importLists(b, '{"kind":"other"}')).toThrow();
  });
});

describe('progress report', () => {
  it('finds skills that need practice and strong skills', () => {
    const s = save();
    const now = new Date('2026-12-07T12:00:00Z');
    const q = (subject: 'math' | 'english', skill: string) => ({ subject, skill, level: 2, prompt: '', choices: [], answer: 0, explain: '' });
    for (let i = 0; i < 5; i++) recordFor(s, q('math', 'subtraction'), i === 0, now);
    for (let i = 0; i < 6; i++) recordFor(s, q('english', 'nouns'), true, now);
    const r = buildReport(s, now);
    expect(r.total).toBe(11);
    expect(r.needsPractice.map((x) => x.skill)).toEqual(['subtraction']);
    expect(r.strong.map((x) => x.skill)).toEqual(['nouns']);
    const math = r.subjects.find((x) => x.id === 'math')!;
    expect(math.weeks[5]).toBe(20);
    expect(math.recentPct).toBe(20);
  });
});
