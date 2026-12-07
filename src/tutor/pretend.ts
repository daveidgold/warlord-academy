import type { Question } from '../questions/types';
import { confidence, dayStreak, memoryOf, skillOf } from './profile';
import type { LearnerProfile, Recap, SessionEntry, Tutor, TutorAnswer, TutorContext } from './types';

/**
 * A pretend tutor made of rules and short templates. It never calls an AI
 * model, so testing costs nothing. It follows the same rules a real tutor
 * should: be specific, be honest, keep it short, and point to the next step.
 */

/** Strategy tips per skill: they help without giving the answer away. */
export const TIPS: Record<string, string> = {
  addition: 'Start with the bigger number and count up the smaller one.',
  subtraction: 'Count up from the smaller number to the bigger one. How many steps?',
  multiplication: 'Times means groups. 3 × 4 is 3 groups of 4: add 4 + 4 + 4.',
  division: 'Share the total into equal groups. How many go in each group?',
  'word problems': 'Find the numbers first. Then ask: are we putting together or taking away?',
  spelling: 'Say the word slowly and listen for every sound.',
  'spelling list': 'Picture the word written down, then check each letter.',
  plurals: 'Most words add -s. Words that end in s, x, ch or sh add -es.',
  punctuation: 'Asking ends with ?, telling ends with ., and big feelings end with !',
  synonyms: 'A synonym means the same. Try swapping it into the sentence.',
  opposites: 'An opposite means the reverse, like hot and cold.',
  homophones: 'They sound the same but mean different things. Which meaning fits?',
  contractions: 'The apostrophe takes the place of the missing letters.',
  nouns: 'A noun is a person, place or thing.',
  verbs: 'A verb is an action, something you can do.',
  adjectives: 'An adjective describes a noun: what kind, how many, which one.',
  adverbs: 'An adverb tells how, when or where. Many end in -ly.',
  vocabulary: 'Use the other words around it as clues.',
  'word parts': 'Break the word into pieces: un- means not, re- means again.',
  rhymes: 'Rhyming words end with the same sound. Say them out loud.',
  grammar: 'Read each choice out loud. Which one sounds right?',
  history: 'Think about the stories the people in this land told you.',
  animals: 'Think about where the animal lives and what it eats.',
  body: 'Think about what that part of your body does all day.',
  matter: 'Solids keep their shape, liquids flow, and gases spread out.',
  forces: 'A push or a pull is what makes things start, stop or turn.',
  plants: 'Plants need sun, water, air and soil to grow.',
  space: 'Picture the Sun in the middle, with Earth going around it.',
  weather: 'Think about what the sky looks like on that kind of day.',
  'food groups': 'Picture your plate: fruits, vegetables, grains, protein and dairy.',
  drinks: 'Water is what your body needs most.',
  snacks: 'Pick snacks that give you energy for longer, like fruit or nuts.',
  habits: 'Think about what keeps your body strong and rested.',
  breakfast: 'A good breakfast mixes grains, fruit and protein.',
  protein: 'Protein builds muscles. It is in eggs, beans, fish, meat and nuts.',
  homework: 'Read the question twice before you pick.',
};

const FACTS: Record<string, string[]> = {
  ironhold: ['Castles had very thick walls, sometimes as thick as a car is long.', 'Squires were helpers who trained for years to become knights.'],
  isles: ['Japanese castles had curved roofs to help rain slide off.', 'Bamboo can grow almost a meter in a single day.'],
  aurelia: ['Roman aqueducts carried water for miles using only a gentle downhill slope.', 'Roman roads were so well built that some are still used today.'],
  olympos: ['The first Olympic Games were held in ancient Greece almost 3,000 years ago.', 'Greek theatres were shaped so people in the back row could still hear.'],
};

const pickOne = <T,>(a: T[], seed: number) => a[Math.abs(seed) % a.length];
const tipFor = (q: Question) => TIPS[skillOf(q)] ?? 'Read the question twice, then check every choice.';

export class PretendTutor implements Tutor {
  readonly id = 'pretend' as const;
  readonly name = 'Wren';
  readonly available = true;

  async before(p: LearnerProfile, q: Question, _ctx?: TutorContext): Promise<string | null> {
    const skill = skillOf(q);
    const m = memoryOf(p, skill);
    const c = confidence(m);
    if (m.seen === 0) return `A ${skill} question, your first one. Take your time.`;
    if (m.lastMiss && c !== null && c < 0.5) return `${cap(skill)} tricked you before. Read carefully, and the hint is there if you need it.`;
    return null; // stay quiet most of the time
  }

  async hint(_p: LearnerProfile, q: Question, _ctx?: TutorContext): Promise<string> {
    return q.hint ?? tipFor(q);
  }

  async after(p: LearnerProfile, q: Question, a: TutorAnswer, _ctx?: TutorContext): Promise<string> {
    const skill = skillOf(q);
    const m = memoryOf(p, skill); // memory before this answer
    const c = confidence(m);
    const run = trailingRight(m.recent);
    const seed = p.answered + q.prompt.length;
    if (a.right && a.hinted) return 'Right, with the hint. Next time, try the trick on your own first.';
    if (a.right) {
      if (c !== null && c < 0.5 && m.seen >= 2) return `Yes! ${cap(skill)} gave you trouble before, and you got it this time.`;
      if (run + 1 >= 3) return `That is ${run + 1} ${skill} answers right in a row.${q.level < 5 ? ' Harder ones are coming.' : ''}`;
      if (a.seconds < 4) return 'Quick and correct.';
      return pickOne(['Right. You worked that out.', 'Correct. Nice careful thinking.', `Good. That is how ${skill} works.`], seed);
    }
    const right = q.choices[q.answer];
    const close = /^\d+$/.test(right) && /^\d+$/.test(a.chosen) ? Math.abs(Number(right) - Number(a.chosen)) : null;
    let line = close !== null && close > 0 && close <= 2 ? `So close: you were off by ${close}. ` : a.seconds < 3 ? 'That was very fast. Slow down and read every choice. ' : 'Not this time. ';
    const missesRecent = [...m.recent.slice(-2), 0].filter((r) => r === 0).length;
    line += missesRecent >= 2 ? `Let's keep practicing ${skill}. Tip: ${tipFor(q)}` : 'Read the explanation, then try the next one.';
    return line;
  }

  async recap(p: LearnerProfile, session: SessionEntry[], ctx: TutorContext): Promise<Recap | null> {
    if (!session.length) return null;
    const total = session.length, right = session.filter((e) => e.right).length;
    const by = new Map<string, { n: number; r: number }>();
    for (const e of session) { const x = by.get(e.skill) ?? { n: 0, r: 0 }; x.n++; if (e.right) x.r++; by.set(e.skill, x); }
    const list = [...by.entries()].map(([skill, x]) => ({ skill, ...x, miss: x.n - x.r }));
    const strong = list.filter((x) => x.miss === 0).sort((a, b) => b.n - a.n)[0]?.skill;
    const practice = list.filter((x) => x.miss > 0).sort((a, b) => b.miss - a.miss)[0]?.skill;
    const pct = right / total;
    let headline = pct >= 0.8 ? `Strong battle, ${p.name}: ${right} of ${total} right.`
      : pct >= 0.5 ? `Good work: ${right} of ${total} right.`
        : `Tough one: ${right} of ${total} right. Every miss shows us what to practice next.`;
    const streak = dayStreak(p);
    if (streak >= 2) headline += ` That is ${streak} days in a row of learning!`;
    const facts = FACTS[ctx.land ?? p.interests[p.interests.length - 1] ?? ''] ?? [];
    return {
      headline,
      strong,
      practice,
      tip: practice ? TIPS[practice] : undefined,
      curiosity: facts.length ? pickOne(facts, p.answered) : undefined,
    };
  }
}

function trailingRight(recent: (0 | 1)[]): number {
  let n = 0;
  for (let i = recent.length - 1; i >= 0 && recent[i] === 1; i--) n++;
  return n;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
