/**
 * Collects every line the game can speak and writes voice/lines.json for the recorder.
 * Run: npx vite-node scripts/voice-lines.ts   (then: python scripts/record-voices.py)
 *
 * Questions come from running the real generators with many seeds, so any new bank item
 * is picked up automatically. Story dialogue comes from every {who, text} line in the world data.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { characterFor } from '../src/data/characters';
import * as overworld from '../src/data/overworld';
import * as world from '../src/data/world';
import { STUDY_GAIN } from '../src/mp';
import { englishQuestion } from '../src/questions/english';
import { HISTORY_BANKS, historyQuestion } from '../src/questions/history';
import { mathQuestion } from '../src/questions/math';
import { nutritionQuestion, scienceQuestion } from '../src/questions/science';
import { Question, seeded } from '../src/questions/types';
import { speakable } from '../src/speech';
import { TIPS } from '../src/tutor/pretend';
import { chunks, fragmentKey, hasNumber, numberKey, sentenceKey, sentences } from '../src/voice/clips';
import { VOICES, VoiceName } from '../src/voice/voices';

interface Out { key: string; voice: VoiceName; kind: 'sentence' | 'number' | 'fragment'; text: string; say: string }
const out = new Map<string, Out>();

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function words(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ' ' + words(n % 100) : ''}`;
  return `${words(Math.floor(n / 1000))} thousand${n % 1000 ? ' ' + words(n % 1000) : ''}`;
}
const plural = (w: string) => (w.endsWith('x') ? w + 'es' : w.endsWith('y') ? w.slice(0, -1) + 'ies' : w + 's');
const numberWords = (tok: string) => (tok.endsWith('s') ? plural(words(Number(tok.slice(0, -1)))) : words(Number(tok)));

/** Text handed to the neural voice: numbers and symbols as words, choice letters said clearly. */
function sayable(t: string): string {
  return t
    .replace(/(\d+)s\b/g, (_, n: string) => plural(words(Number(n))))
    .replace(/\d+/g, (n) => words(Number(n)))
    .replace(/=/g, ' equals ')
    .replace(/\.\.\./g, '.')
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function addSentence(voice: VoiceName, s: string) {
  const key = sentenceKey(voice, s);
  if (!out.has(key) && /[A-Za-z0-9]/.test(s)) out.set(key, { key, voice, kind: 'sentence', text: s, say: sayable(s) });
}
function addChunks(voice: VoiceName, s: string) {
  for (const c of chunks(s)) {
    if ('num' in c) {
      const key = numberKey(voice, c.num);
      if (!out.has(key)) out.set(key, { key, voice, kind: 'number', text: c.num, say: numberWords(c.num) });
    } else {
      const key = fragmentKey(voice, c.frag);
      if (!out.has(key)) out.set(key, { key, voice, kind: 'fragment', text: c.frag, say: sayable(c.frag) });
    }
  }
}
/** Whole sentences, or for open-ended number lines, numbers plus the words between them. */
function add(voice: VoiceName, text: string, stitchNumbers = false) {
  for (const s of sentences(speakable(text))) {
    if (stitchNumbers && hasNumber(s)) addChunks(voice, s);
    else addSentence(voice, s);
  }
}

// ---- questions ----
const skills = new Set<string>();
/** Prompts are recorded whole where the numbers allow it; explanations, hints and choices with numbers are stitched. */
function addQuestion(q: Question, stitch: boolean) {
  if (q.skill) skills.add(q.skill);
  add('narrator', q.prompt, stitch);
  q.choices.forEach((c) => add('narrator', c, true));
  add('narrator', q.explain, true);
  if (q.hint) add('narrator', q.hint, true);
}
const SEEDS = 4000;
for (let lv = 1; lv <= 5; lv++) {
  for (let seed = 0; seed < SEEDS; seed++) {
    // Add/subtract within 100 and 1000 has too many combinations to record whole: stitch those.
    const mq = mathQuestion(seeded(seed * 7 + lv), lv);
    addQuestion(mq, lv === 2 || lv === 3);
    if (seed < 1500) {
      addQuestion(englishQuestion(seeded(seed * 11 + lv), lv), false);
      addQuestion(scienceQuestion(seeded(seed * 13 + lv), lv), false);
      addQuestion(nutritionQuestion(seeded(seed * 17 + lv), lv), false);
      for (const land of Object.keys(HISTORY_BANKS)) addQuestion(historyQuestion(seeded(seed * 19 + lv), lv, land), false);
    }
  }
}
// Choice letters, played before each choice.
for (const l of 'ABCD') { const key = fragmentKey('narrator', l); out.set(key, { key, voice: 'narrator', kind: 'fragment', text: l, say: `${{ A: 'Ay', B: 'Bee', C: 'See', D: 'Dee' }[l]}.` }); }
// Every number a stitched line might need.
for (let n = 0; n <= 1020; n++) addChunks('narrator', String(n));
for (let n = 1; n <= 10; n++) addChunks('narrator', `${n}s`);

// ---- tutor (Wren) and fixed UI lines ----
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
add('narrator', 'Hi there. This is how I will read your questions.');
for (const tip of Object.values(TIPS)) { add('narrator', tip); add('narrator', `Tip: ${tip}`); }
const tutorSrc = readFileSync(new URL('../src/tutor/pretend.ts', import.meta.url), 'utf8');
for (const m of tutorSrc.matchAll(/'((?:[^'\\]|\\.){12,})'/g)) if (/[a-z] [a-z]/.test(m[1])) add('narrator', m[1].replace(/\\'/g, "'"));
for (const skill of skills) {
  add('narrator', `A ${skill} question, your first one. Take your time.`);
  add('narrator', `${cap(skill)} tricked you before. Read carefully, and the hint is there if you need it.`);
  add('narrator', `Yes! ${cap(skill)} gave you trouble before, and you got it this time.`);
  add('narrator', `Good. That is how ${skill} works.`);
  add('narrator', `Let's keep practicing ${skill}.`);
  for (let n = 3; n <= 30; n++) add('narrator', `That is ${n} ${skill} answers right in a row.`, true);
}
for (let n = 1; n <= 2; n++) add('narrator', `So close: you were off by ${n}.`);

// ---- story dialogue ----
const seen = new Set<unknown>();
function walk(v: unknown) {
  if (!v || typeof v !== 'object' || seen.has(v)) return;
  seen.add(v);
  const o = v as Record<string, unknown>;
  if (typeof o.who === 'string' && typeof o.text === 'string') {
    add(characterFor(o.who).voice.clip ?? 'narrator', o.text);
    if (Array.isArray(o.replies)) for (const r of o.replies) if (typeof r === 'string') add(characterFor('You').voice.clip ?? 'narrator', r);
  }
  for (const x of Object.values(o)) walk(x);
}
walk(world);
walk(overworld);
add('stone', 'Your team is full of MP. Come back after a battle!');
add('stone', `Answer my questions. Each right answer gives your whole team ${STUDY_GAIN} MP.`);
add('stone', 'Keep practicing. You can try again any time!');
// Signposts at locked places: "<place> is locked." plus the next-goal hint.
for (const ow of Object.values(overworld.OVERWORLDS)) for (const poi of ow.pois) if (poi.name) add('narrator', `${poi.name} is locked.`);
for (const c of [world.IRONHOLD, world.HIDDEN_ISLES, world.AURELIA, world.OLYMPOS]) for (const p of c.places) if (p.hint) add('narrator', p.hint);
for (const t of ['Ironhold is free! Sail east from the river dock ⛵ to the Hidden Isles.', 'The Hidden Isles are free! Take the ship ⛵ to Aurelia.',
  'Aurelia is free! Take the ship ⛵ to Olympos.', 'Every land is free! Level up your animals and find their rare colour forms.']) add('narrator', t);
for (let n = 1; n <= 10; n++) add('stone', `Well done! ${n} right. Your team feels stronger.`);

// ---- write ----
const rows = [...out.values()].sort((a, b) => a.key.localeCompare(b.key));
mkdirSync(new URL('../voice/', import.meta.url), { recursive: true });
writeFileSync(new URL('../voice/lines.json', import.meta.url), JSON.stringify({ voices: VOICES, lines: rows }, null, 0));
const by = (k: Out['kind']) => rows.filter((r) => r.kind === k).length;
const chars = rows.reduce((n, r) => n + r.say.length, 0);
console.log(`voice/lines.json: ${rows.length} clips (${by('sentence')} sentences, ${by('number')} numbers, ${by('fragment')} fragments), ${chars} characters`);
