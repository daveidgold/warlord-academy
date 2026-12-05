import { Question, Rng, randInt, withChoices } from './types';

/** Wrong answers that look plausible: off by one, off by ten, etc. */
function numberDistractors(rng: Rng, n: number, step = 10): string[] {
  const pool = [n + 1, n - 1, n + step, n - step, n + 2, n - 2]
    .filter((x) => x >= 0 && x !== n);
  const out: number[] = [];
  while (out.length < 3 && pool.length) {
    const i = randInt(rng, 0, pool.length - 1);
    out.push(pool.splice(i, 1)[0]);
  }
  return out.map(String);
}

function add(rng: Rng, level: number, max: number): Question {
  const a = randInt(rng, 1, max - 1);
  const b = randInt(rng, 1, max - a);
  const sum = a + b;
  return withChoices(
    rng,
    {
      subject: 'math',
      level,
      prompt: `${a} + ${b} = ?`,
      explain: `${a} + ${b} = ${sum}. Adding puts groups together.`,
    },
    String(sum),
    numberDistractors(rng, sum, max >= 100 ? 10 : 2),
  );
}

function sub(rng: Rng, level: number, max: number): Question {
  const a = randInt(rng, 2, max);
  const b = randInt(rng, 1, a - 1);
  const diff = a - b;
  return withChoices(
    rng,
    {
      subject: 'math',
      level,
      prompt: `${a} − ${b} = ?`,
      explain: `${a} − ${b} = ${diff}. Check it: ${diff} + ${b} = ${a}.`,
    },
    String(diff),
    numberDistractors(rng, diff, max >= 100 ? 10 : 2),
  );
}

function mul(rng: Rng, level: number, factors: number[]): Question {
  const a = factors[randInt(rng, 0, factors.length - 1)];
  const b = randInt(rng, 1, 10);
  const product = a * b;
  return withChoices(
    rng,
    {
      subject: 'math',
      level,
      prompt: `${a} × ${b} = ?`,
      explain: `${a} × ${b} means ${b} groups of ${a}, which is ${product}.`,
    },
    String(product),
    [product + a, product - a, product + 1, product - 1, a + b].filter((x) => x > 0).map(String),
  );
}

function div(rng: Rng, level: number): Question {
  const b = randInt(rng, 2, 10);
  const q = randInt(rng, 1, 10);
  const a = b * q;
  return withChoices(
    rng,
    {
      subject: 'math',
      level,
      prompt: `${a} ÷ ${b} = ?`,
      explain: `${a} split into ${b} equal groups is ${q} each, because ${b} × ${q} = ${a}.`,
    },
    String(q),
    [q + 1, q - 1, q + 2, b].filter((x) => x > 0).map(String),
  );
}

function wordProblem(rng: Rng, level: number): Question {
  const animals = ['foxes', 'wolves', 'eagles', 'bears', 'badgers'];
  const who = animals[randInt(rng, 0, animals.length - 1)];
  const groups = randInt(rng, 2, 5);
  const each = randInt(rng, 2, 6);
  const total = groups * each;
  return withChoices(
    rng,
    {
      subject: 'math',
      level,
      prompt: `There are ${groups} camps with ${each} ${who} in each. How many ${who} in all?`,
      explain: `${groups} groups of ${each} is ${groups} × ${each} = ${total}.`,
    },
    String(total),
    [total + each, total - each, groups + each, total + 1].filter((x) => x > 0).map(String),
  );
}

/**
 * Grade 2-3 ladder:
 * 1 add within 20 · 2 add/sub within 100 · 3 add/sub within 1000
 * 4 times tables 2, 5, 10 · 5 times tables to 10, division, word problems
 */
export function mathQuestion(rng: Rng, level: number): Question {
  const pick = rng();
  switch (Math.max(1, Math.min(5, level))) {
    case 1:
      return pick < 0.7 ? add(rng, 1, 20) : sub(rng, 1, 20);
    case 2:
      return pick < 0.5 ? add(rng, 2, 100) : sub(rng, 2, 100);
    case 3:
      return pick < 0.5 ? add(rng, 3, 1000) : sub(rng, 3, 1000);
    case 4:
      return mul(rng, 4, [2, 5, 10]);
    default:
      if (pick < 0.5) return mul(rng, 5, [2, 3, 4, 5, 6, 7, 8, 9, 10]);
      if (pick < 0.75) return div(rng, 5);
      return wordProblem(rng, 5);
  }
}
