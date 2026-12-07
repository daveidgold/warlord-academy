import { nextQuestion, recordAnswer } from './questions/engine';
import { hasHistory, historyQuestion } from './questions/history';
import { Question, Rng, SUBJECTS, Subject, randInt, shuffle, withChoices } from './questions/types';
import type { Save } from './state';

/** A parent's own homework question. */
export interface CustomItem {
  q: string;
  a: string;
  wrong: string[];
}

export interface ParentSettings {
  pin?: string;
  grade: 2 | 3;
  /** 0 off, 1 a little, 2 normal, 3 lots. */
  weights: Record<Subject, number>;
  spelling: string[];
  items: CustomItem[];
  /** Hard mode: a teammate who is not revived in time leaves the team for good. */
  hardMode?: boolean;
  /** Which tutor helps: the free pretend tutor, or the AI tutor once it exists. */
  tutor?: 'pretend' | 'ai';
}

export const WEIGHT_LABELS = ['Off', 'A little', 'Normal', 'Lots'];

export const defaultParent = (): ParentSettings => ({
  grade: 2,
  weights: { math: 2, english: 2, science: 1, nutrition: 1, custom: 2 },
  spelling: [],
  items: [],
});

export function parentOf(s: Save): ParentSettings {
  const d = defaultParent();
  s.parent = { ...d, ...s.parent, weights: { ...d.weights, ...s.parent?.weights } };
  return s.parent;
}

export const hasCustom = (p: ParentSettings) => p.spelling.length > 0 || p.items.length > 0;

/** Subjects that can be asked right now, with their weights. */
export function activeSubjects(p: ParentSettings): { id: Subject; w: number }[] {
  const list = SUBJECTS.map((x) => ({ id: x.id, w: p.weights[x.id] ?? 0 }))
    .filter((x) => x.w > 0 && (x.id !== 'custom' || hasCustom(p)));
  return list.length ? list : [{ id: 'math', w: 1 }, { id: 'english', w: 1 }];
}

export function chooseSubject(rng: Rng, p: ParentSettings): Subject {
  const list = activeSubjects(p);
  let r = rng() * list.reduce((t, x) => t + x.w, 0);
  for (const x of list) if ((r -= x.w) < 0) return x.id;
  return list[list.length - 1].id;
}

/** Grade sets where the adaptive levels start. */
export function setGrade(s: Save, grade: 2 | 3): void {
  parentOf(s).grade = grade;
  for (const t of Object.values(s.progress)) { t.level = grade; t.streak = 0; t.misses = 0; }
}

// ---------- custom lists ----------

export const parseSpelling = (text: string): string[] =>
  [...new Set(text.split(/[\n,;]+/).map((w) => w.trim().toLowerCase()).filter((w) => /^[a-z][a-z'-]{1,19}$/.test(w)))];

/** One question per line: question | answer | wrong | wrong | wrong (wrong answers optional). */
export function parseHomework(text: string): CustomItem[] {
  return text.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p.length >= 2 && p[0] && p[1])
    .map(([q, a, ...wrong]) => ({ q, a, wrong: wrong.filter(Boolean).slice(0, 3) }));
}

const VOWELS = 'aeiou';

/** Plausible misspellings: swapped letters, doubled or dropped letters, vowel mix-ups. */
export function misspell(rng: Rng, word: string): string[] {
  const out = new Set<string>();
  const tries: (() => string)[] = [
    () => { const i = randInt(rng, 0, word.length - 2); return word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2); },
    () => { const i = randInt(rng, 0, word.length - 1); return word.slice(0, i) + word[i] + word.slice(i); },
    () => { const i = randInt(rng, 1, word.length - 1); return word.slice(0, i) + word.slice(i + 1); },
    () => {
      const idx = [...word].map((c, i) => (VOWELS.includes(c) ? i : -1)).filter((i) => i >= 0);
      if (!idx.length) return word;
      const i = idx[randInt(rng, 0, idx.length - 1)];
      const others = VOWELS.replace(word[i], '');
      return word.slice(0, i) + others[randInt(rng, 0, others.length - 1)] + word.slice(i + 1);
    },
  ];
  for (let k = 0; k < 60 && out.size < 3; k++) {
    const w = tries[randInt(rng, 0, tries.length - 1)]();
    if (w !== word && w.length > 1) out.add(w);
  }
  return [...out];
}

export function customQuestion(rng: Rng, p: ParentSettings): Question {
  const pickSpelling = p.spelling.length && (!p.items.length || rng() < 0.5);
  if (pickSpelling) {
    const word = p.spelling[randInt(rng, 0, p.spelling.length - 1)];
    return withChoices(rng, {
      subject: 'custom', level: 2, skill: 'spelling list', prompt: 'Which word is spelled correctly?',
      explain: `"${word}" is spelled ${[...word].join('-')}.`,
    }, word, misspell(rng, word));
  }
  const it = p.items[randInt(rng, 0, p.items.length - 1)];
  let wrong = it.wrong;
  if (wrong.length < 3) {
    const n = Number(it.a);
    const extra = Number.isFinite(n) && it.a !== ''
      ? shuffle(rng, [n + 1, n - 1, n + 2, n + 10, n - 10].filter((x) => x >= 0).map(String))
      : shuffle(rng, p.items.map((x) => x.a).filter((a) => a !== it.a));
    wrong = [...wrong, ...extra];
  }
  return withChoices(rng, { subject: 'custom', level: 2, skill: 'homework', prompt: it.q, explain: `The answer is ${it.a}.` }, it.a, wrong);
}

/** The question to ask next, following the parent's settings and the land you are in. */
export function pickFor(rng: Rng, s: Save, opts: { history?: boolean } = {}): Question {
  const p = parentOf(s);
  if (opts.history !== false && hasHistory(s.country) && (p.weights.english ?? 0) > 0 && rng() < 0.3) {
    return historyQuestion(rng, s.progress.english.level, s.country);
  }
  const subject = chooseSubject(rng, p);
  if (subject === 'custom') return customQuestion(rng, p);
  return nextQuestion(rng, s.progress, subject);
}

// ---------- answer log and report ----------

export interface LogEntry { d: string; s: Subject; k: string; r: 0 | 1 }
const LOG_MAX = 3000;
export const today = (now = new Date()) => now.toISOString().slice(0, 10);

/** Record an answer: adapt the level and remember it for the parent report. */
export function recordFor(s: Save, q: Question, right: boolean, now = new Date()): void {
  s.progress[q.subject] = recordAnswer(s.progress[q.subject], right);
  const log = (s.log ??= []);
  log.push({ d: today(now), s: q.subject, k: q.skill ?? q.subject, r: right ? 1 : 0 });
  if (log.length > LOG_MAX) log.splice(0, log.length - LOG_MAX);
}

export interface SkillStat { subject: Subject; skill: string; answered: number; correct: number; pct: number }
export interface Report {
  subjects: { id: Subject; answered: number; pct: number; recentPct: number | null; level: number; weeks: (number | null)[] }[];
  skills: SkillStat[];
  needsPractice: SkillStat[];
  strong: SkillStat[];
  total: number;
  days: number;
}

const pct = (c: number, n: number) => (n ? Math.round((100 * c) / n) : 0);

/** Accuracy by subject and skill. weeks[0] is the oldest of the last 6 weeks. */
export function buildReport(s: Save, now = new Date()): Report {
  const log = s.log ?? [];
  const dayMs = 86400000;
  const ageDays = (d: string) => Math.floor((now.getTime() - new Date(d + 'T12:00:00Z').getTime()) / dayMs);
  const subjects = SUBJECTS.map(({ id }) => {
    const mine = log.filter((e) => e.s === id);
    const recent = mine.filter((e) => ageDays(e.d) < 7);
    const weeks = [5, 4, 3, 2, 1, 0].map((w) => {
      const wk = mine.filter((e) => Math.floor(ageDays(e.d) / 7) === w);
      return wk.length ? pct(wk.reduce((t, e) => t + e.r, 0), wk.length) : null;
    });
    return {
      id, answered: mine.length, pct: pct(mine.reduce((t, e) => t + e.r, 0), mine.length),
      recentPct: recent.length ? pct(recent.reduce((t, e) => t + e.r, 0), recent.length) : null,
      level: s.progress[id]?.level ?? 2, weeks,
    };
  }).filter((x) => x.answered > 0);
  const map = new Map<string, SkillStat>();
  for (const e of log) {
    const key = `${e.s}|${e.k}`;
    const st = map.get(key) ?? { subject: e.s, skill: e.k, answered: 0, correct: 0, pct: 0 };
    st.answered++;
    st.correct += e.r;
    map.set(key, st);
  }
  const skills = [...map.values()].map((x) => ({ ...x, pct: pct(x.correct, x.answered) })).sort((a, b) => a.pct - b.pct);
  return {
    subjects,
    skills,
    needsPractice: skills.filter((x) => x.answered >= 4 && x.pct < 60),
    strong: skills.filter((x) => x.answered >= 5 && x.pct >= 85).reverse(),
    total: log.length,
    days: new Set(log.map((e) => e.d)).size,
  };
}

// ---------- import / export ----------

export function exportLists(p: ParentSettings): string {
  return JSON.stringify({ app: 'warlord-academy', kind: 'lists', version: 1, spelling: p.spelling, items: p.items }, null, 2);
}

export function importLists(p: ParentSettings, text: string): { spelling: number; items: number } {
  const data = JSON.parse(text);
  if (data?.kind !== 'lists') throw new Error('This file is not a Warlord Academy list.');
  const spelling = parseSpelling((data.spelling ?? []).join('\n'));
  const items: CustomItem[] = (data.items ?? []).filter((x: CustomItem) => x && typeof x.q === 'string' && typeof x.a === 'string')
    .map((x: CustomItem) => ({ q: x.q, a: x.a, wrong: (x.wrong ?? []).filter((w) => typeof w === 'string').slice(0, 3) }));
  p.spelling = [...new Set([...p.spelling, ...spelling])];
  p.items = [...p.items, ...items];
  return { spelling: spelling.length, items: items.length };
}
