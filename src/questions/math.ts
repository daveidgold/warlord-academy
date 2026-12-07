import { Question, Rng, randInt, withChoices } from './types';

/** Wrong answers that look plausible: off by one, off by ten, etc. */
function numberDistractors(rng: Rng, n: number, step = 10): string[] {
  const pool = [...new Set([n + 1, n - 1, n + step, n - step, n + 2, n - 2, n + 3])]
    .filter((x) => x >= 0 && x !== n);
  const out: number[] = [];
  while (out.length < 3 && pool.length) {
    const i = randInt(rng, 0, pool.length - 1);
    out.push(pool.splice(i, 1)[0]);
  }
  return out.map(String);
}

/** Break numbers into place-value parts without giving the final answer. */
export function addHint(a: number, b: number): string {
  if (a + b <= 20) return `Start at ${Math.max(a, b)} and count up ${Math.min(a, b)} more on your fingers.`;
  const parts = (n: number) => {
    const h = Math.floor(n / 100) * 100, t = Math.floor((n % 100) / 10) * 10, o = n % 10;
    return [h, t, o];
  };
  const [ah, at, ao] = parts(a), [bh, bt, bo] = parts(b);
  const steps = [];
  if (ah || bh) steps.push(`hundreds: ${ah} + ${bh}`);
  steps.push(`tens: ${at} + ${bt}`, `ones: ${ao} + ${bo}`);
  return `Break it apart and add each part: ${steps.join(', ')}. Then put the parts together.`;
}

export function subHint(a: number, b: number): string {
  if (a <= 20) return `Start at ${b} and count up to ${a}. How many steps did you take?`;
  const tens = Math.floor(b / 10) * 10, ones = b % 10;
  return ones && tens
    ? `Take away in two jumps: first ${a} − ${tens}, then take away ${ones} more.`
    : `Count back from ${a} by tens and ones, or count up from ${b} to ${a}.`;
}

export function skipCountHint(a: number, b: number): string {
  if (b === 1) return `Any number times 1 is just that number. One group of ${a} is...`;
  const counts = Array.from({ length: Math.min(b - 1, 3) }, (_, i) => a * (i + 1));
  return `${a} × ${b} means ${b} groups of ${a}. Skip count by ${a}s, ${b} times: ${counts.join(', ')}${b > 1 ? ', ...' : ''}`;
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
      skill: 'addition',
      prompt: `${a} + ${b} = ?`,
      explain: `${a} + ${b} = ${sum}. Adding puts groups together.`,
      hint: addHint(a, b),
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
      skill: 'subtraction',
      prompt: `${a} − ${b} = ?`,
      explain: `${a} − ${b} = ${diff}. Check it: ${diff} + ${b} = ${a}.`,
      hint: subHint(a, b),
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
      skill: 'multiplication',
      prompt: `${a} × ${b} = ?`,
      explain: `${a} × ${b} means ${b} groups of ${a}, which is ${product}.`,
      hint: skipCountHint(a, b),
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
      skill: 'division',
      prompt: `${a} ÷ ${b} = ?`,
      explain: `${a} split into ${b} equal groups is ${q} each, because ${b} × ${q} = ${a}.`,
      hint: `Count by ${b}s until you reach ${a}. How many jumps did it take? (${b}, ${b * 2}, ${b * 3}, ...)`,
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
      skill: 'word problems',
      prompt: `There are ${groups} camps with ${each} ${who} in each. How many ${who} in all?`,
      explain: `${groups} groups of ${each} is ${groups} × ${each} = ${total}.`,
      hint: `Draw ${groups} circles and put ${each} dots in each one. Then count all the dots.`,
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
