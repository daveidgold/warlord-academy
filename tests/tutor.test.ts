import { describe, expect, it } from 'vitest';
import { newSave } from '../src/state';
import { parentOf } from '../src/parent';
import { PretendTutor, TIPS } from '../src/tutor/pretend';
import { confidence, dayStreak, memoryOf, profileOf, remember } from '../src/tutor/profile';
import { recapFor, startSession, tutorFor, tutorHooks } from '../src/tutor';
import type { Question } from '../src/questions/types';

const q = (skill = 'subtraction', answer = '7'): Question => ({ subject: 'math', level: 2, prompt: `What is 10 - 3? (${skill})`, choices: [answer, '6', '8', '9'], answer: 0, explain: '10 - 3 = 7', skill });
const ans = (right: boolean, chosen = right ? '7' : '6', hinted = false, seconds = 6) => ({ right, hinted, chosen, seconds });

describe('pretend tutor', () => {
  const t = new PretendTutor();
  it('uses the pretend tutor, never the AI one, by default', () => {
    const s = newSave('Gio', 'fox');
    expect(tutorFor(s).id).toBe('pretend');
    s.parent = { ...parentOf(s), tutor: 'ai' };
    expect(tutorFor(s).id).toBe('pretend'); // AI tutor is not available yet
  });
  it('keeps one profile per player and remembers skills', () => {
    const s = newSave('Gio', 'fox');
    const p = profileOf(s);
    expect(p.name).toBe('Gio');
    remember(p, q(), ans(false));
    remember(p, q(), ans(true));
    const m = memoryOf(p, 'subtraction');
    expect(m).toMatchObject({ seen: 2, right: 1, recent: [0, 1] });
    expect(confidence(m)).toBe(0.5);
    expect(s.profiles?.p1).toBe(p);
  });
  it('gives honest, specific feedback', async () => {
    const s = newSave('Gio', 'fox');
    const p = profileOf(s);
    expect(await t.before(p, q(), { place: 'battle' })).toContain('first');
    expect(await t.after(p, q(), ans(false, '8'), { place: 'battle' })).toContain('off by 1');
    remember(p, q(), ans(false));
    remember(p, q(), ans(false));
    expect(await t.before(p, q(), { place: 'battle' })).toContain('tricked you');
    expect(await t.after(p, q(), ans(false, '2'), { place: 'battle' })).toContain(TIPS.subtraction);
    expect(await t.after(p, q(), ans(true), { place: 'battle' })).toContain('trouble before');
    expect(await t.after(p, q(), ans(true, '7', true), { place: 'battle' })).toContain('hint');
  });
  it('recaps a battle and counts day streaks', async () => {
    const s = newSave('Gio', 'fox');
    startSession();
    for (const [skill, right] of [['addition', true], ['addition', true], ['plurals', false]] as const) {
      await tutorHooks(s, q(skill), { place: 'battle' }).after(right, false, right ? '7' : '6');
    }
    const r = await recapFor(s, { place: 'battle', land: 'aurelia' });
    expect(r?.headline).toContain('2 of 3');
    expect(r?.strong).toBe('addition');
    expect(r?.practice).toBe('plurals');
    expect(r?.curiosity).toBeTruthy();
    const p = profileOf(s);
    p.days = ['2026-12-05', '2026-12-06', '2026-12-07'];
    expect(dayStreak(p, new Date('2026-12-07T12:00:00Z'))).toBe(3);
  });
});
