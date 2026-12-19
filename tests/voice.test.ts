import { describe, expect, it } from 'vitest';
import { characterFor } from '../src/data/characters';
import * as world from '../src/data/world';
import { pickQuestion } from '../src/questions/pick';
import { newProgress } from '../src/questions/engine';
import { seeded } from '../src/questions/types';
import { speakable } from '../src/speech';
import { chunks, hash, planSentence, sentences } from '../src/voice/clips';
import { VOICES } from '../src/voice/voices';
import voiceLines from '../voice/lines.json';
import recordedManifest from '../public/voice/manifest.json';

const lines: { key: string }[] = voiceLines.lines;
const recorded = new Set(lines.map((l) => l.key));
const have = (k: string) => recorded.has(k);

describe('recorded voices', () => {
  it('hash is stable (recordings depend on it)', () => {
    expect(hash('narrator|Hello.')).toBe(hash('narrator|Hello.'));
    expect(hash('a')).not.toBe(hash('b'));
  });

  it('splits number lines into numbers and the words between', () => {
    expect(chunks('7 plus 5 equals what?')).toEqual([{ num: '7' }, { frag: 'plus' }, { num: '5' }, { frag: 'equals what?' }]);
    expect(chunks('Check it: 12 plus 5 = 17.').map((c) => ('num' in c ? c.num : c.frag))).toEqual(['Check it', '12', 'plus', '5', 'equals', '17']);
    expect(chunks('Skip count by 3s, 4 times').map((c) => ('num' in c ? c.num : c.frag))).toEqual(['Skip count by', '3s', '4', 'times']);
  });

  it('every line has a recorded clip (re-run scripts/record-voices.py after text changes)', () => {
    const done = new Set<string>(recordedManifest);
    expect(lines.filter((l) => !done.has(l.key)).map((l) => l.key)).toEqual([]);
  });

  it('every character has a recorded voice', () => {
    for (const name of ['Headmaster Oriel', 'Warlord Vexmar', 'Pip the Red Squirrel', 'Someone New'])
      expect(VOICES[characterFor(name).voice.clip ?? 'narrator']).toBeTruthy();
  });

  it('plays every story line from clips', () => {
    const missing: string[] = [];
    const walk = (v: unknown, seen = new Set<unknown>()) => {
      if (!v || typeof v !== 'object' || seen.has(v)) return;
      seen.add(v);
      const o = v as Record<string, unknown>;
      if (typeof o.who === 'string' && typeof o.text === 'string')
        for (const s of sentences(speakable(o.text))) if (!planSentence(characterFor(o.who).voice.clip ?? 'narrator', s, have)) missing.push(s);
      for (const x of Object.values(o)) walk(x, seen);
    };
    walk(world);
    expect(missing).toEqual([]);
  });

  it('plays almost every question sentence from clips', () => {
    let total = 0, ok = 0;
    const miss: string[] = [];
    for (let lv = 1; lv <= 5; lv++) {
      const p = newProgress(lv);
      for (let seed = 50000; seed < 50300; seed++) {
        const q = pickQuestion(seeded(seed), p, ['isles', 'aurelia', 'olympos', undefined][seed % 4]);
        const parts = [q.prompt, ...q.choices.map((c, i) => `${'ABCD'[i]}: ${c}`), q.explain, q.hint ?? ''];
        for (const s of parts.flatMap((x) => sentences(speakable(x)))) {
          total++;
          if (planSentence('narrator', s, have)) ok++; else miss.push(s);
        }
      }
    }
    expect(ok / total, miss.slice(0, 10).join(' | ')).toBeGreaterThan(0.99);
  });
});
