import { describe, expect, it } from 'vitest';
import { mathQuestion, addHint } from '../src/questions/math';
import { seeded } from '../src/questions/types';
import { speakable } from '../src/speech';
import { Battle, Unit, resolveAttack, threatTiles } from '../src/battle/logic';
import { ENEMIES, HERO } from '../src/data/units';
import { usesNumberPad } from '../src/scenes/question';

const unit = (uid: number, def = HERO, team: 'ally' | 'enemy' = 'ally', x = 0, y = 0): Unit =>
  ({ uid, def, team, x, y, hp: def.hp, maxHp: def.hp, stunned: false });

describe('hints', () => {
  it('every math question has a hint that does not state the answer as a final result', () => {
    const rng = seeded(11);
    for (let lv = 1; lv <= 5; lv++) {
      for (let i = 0; i < 200; i++) {
        const q = mathQuestion(rng, lv);
        expect(q.hint).toBeTruthy();
        const ans = q.choices[q.answer];
        expect(q.hint!).not.toMatch(new RegExp(`= ${ans}\\b`));
      }
    }
  });
  it('breaks bigger additions into place values', () => {
    expect(addHint(47, 25)).toContain('tens: 40 + 20');
    expect(addHint(47, 25)).toContain('ones: 7 + 5');
  });
  it('hinted power-ups are 1.5x', () => {
    const a = unit(0), t = unit(1, ENEMIES.boar, 'enemy', 1, 0);
    const b: Battle = { map: ['..'], units: [a, t], w: 2, h: 1 };
    t.fx = -1; t.fy = 0;
    const normal = a.def.atk - Math.floor(t.def.def / 2);
    expect(resolveAttack(b, a, t, { power: true, correct: true, hinted: true, rng: () => 0.99 })[0].amount).toBe(Math.round(normal * 1.5));
  });
});

describe('read aloud', () => {
  it('says math symbols as words', () => {
    expect(speakable('12 − 5 = ?')).toBe('12 minus 5 equals what?');
    expect(speakable('3 × 4 = ?')).toBe('3 times 4 equals what?');
    expect(speakable('Fill in: "put on ___ helmets."')).toBe('Fill in: "put on blank helmets."');
  });
});

describe('number pad', () => {
  it('is used for math level 3+ only', () => {
    const rng = seeded(5);
    expect(usesNumberPad(mathQuestion(rng, 1))).toBe(false);
    expect(usesNumberPad(mathQuestion(rng, 3))).toBe(true);
  });
});

describe('enemy reach', () => {
  it('covers move range plus attack range', () => {
    const wolf = unit(0, { ...ENEMIES.wolf, move: 1, range: 1 }, 'enemy', 2, 2);
    const b: Battle = { map: ['.....', '.....', '.....', '.....', '.....'], units: [wolf], w: 5, h: 5 };
    const tiles = threatTiles(b, wolf);
    expect(tiles.some((t) => t.x === 4 && t.y === 2)).toBe(true); // move 1 + hit 1
    expect(tiles.some((t) => t.x === 0 && t.y === 0)).toBe(false);
  });
});
