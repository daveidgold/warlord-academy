import { describe, expect, it } from 'vitest';
import { newSave } from '../src/state';
import { baseDefFor, grantJp, jobLevelFor, jobOf, jobUnlocked, masteredJobs, roleOf, setJob } from '../src/growth';
import { JP_TO_REACH, jobById } from '../src/data/jobs';

const job = (id: string) => jobById(id)!;

describe('jobs', () => {
  it('starts in the first job, and old hero roles still work', () => {
    const s = newSave('Gio', 'fox');
    expect(jobOf(s, 'hero').id).toBe('squire');
    expect(jobOf(s, 'fox').id).toBe('native');
    s.heroRole = 'archer';
    expect(roleOf(s).id).toBe('archer');
  });

  it('earns job levels and unlocks magic jobs from other job levels', () => {
    const s = newSave('Gio', 'fox');
    expect(jobUnlocked(s, 'fox', job('druid'))).toBe(false);
    const ups = grantJp(s, { fox: JP_TO_REACH[2] });
    expect(ups[0]).toMatchObject({ id: 'fox', from: 1, to: 2 });
    expect(ups[0].newJobs.map((j) => j.id)).toContain('druid');
    expect(setJob(s, 'fox', 'druid')).toBe(true);
    expect(baseDefFor(s, 'fox').power.name).toBe("Nature's Gift");
    expect(setJob(s, 'fox', 'mystic')).toBe(false); // needs Druid job level 2
    expect(setJob(s, 'fox', 'mage')).toBe(false); // hero only
  });

  it('keeps mastery bonuses in every job', () => {
    const s = newSave('Gio', 'fox');
    const before = baseDefFor(s, 'hero').hp;
    grantJp(s, { hero: JP_TO_REACH[5] });
    expect(jobLevelFor(s, 'hero', 'squire')).toBe(5);
    expect(masteredJobs(s, 'hero').map((j) => j.id)).toEqual(['squire']);
    expect(baseDefFor(s, 'hero').hp).toBe(before + 4 + 4); // 4 job levels + mastery
    s.xp = { hero: 1000 };
    setJob(s, 'hero', 'archer');
    expect(baseDefFor(s, 'hero').range).toBe(3);
  });
});
