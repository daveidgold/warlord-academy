import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../src/data/characters';
import { LANDS, landOpen } from '../src/data/countries';
import { ANIMALS, ENEMIES } from '../src/data/units';
import { AURELIA, OLYMPOS, PHASES, FINAL_BATTLE } from '../src/data/world';
import { VARIANTS } from '../src/growth';
import { activeTeam, joinTeam, teamIds, toggleTeam } from '../src/mp';
import { newSave } from '../src/state';

describe('Aurelia and Olympos', () => {
  for (const c of [AURELIA, OLYMPOS]) {
    it(`${c.name} has a home, a town and at least 3 battles`, () => {
      expect(c.places.filter((p) => p.kind === 'home')).toHaveLength(1);
      expect(c.places.filter((p) => p.kind === 'town')).toHaveLength(1);
      expect(c.places.filter((p) => p.battle).length).toBeGreaterThanOrEqual(3);
    });
    it(`${c.name} battles use real units and everyone who speaks has a portrait`, () => {
      for (const p of c.places) {
        for (const e of p.battle?.enemies ?? []) expect(ENEMIES[e.id], e.id).toBeDefined();
        if (p.battle?.recruit) expect(ANIMALS[p.battle.recruit]).toBeDefined();
        for (const l of [...(p.talk ?? []), ...(p.battle?.intro ?? []), ...(p.battle?.outro ?? [])]) {
          if (l.who !== 'You') expect(CHARACTERS[l.who], l.who).toBeDefined();
        }
      }
    });
  }
  it('new animals have facts and colour forms', () => {
    for (const id of ['porcupine', 'ibex', 'owl', 'tortoise']) {
      expect(ANIMALS[id].facts!.length).toBeGreaterThanOrEqual(3);
      expect(VARIANTS[id][0].tier).toBe('common');
    }
  });
  it('lands open in order', () => {
    const land = (id: string) => LANDS.find((l) => l.id === id)!;
    expect(landOpen(['keep'], land('aurelia'))).toBe(false);
    expect(landOpen(['keep', 'fortress'], land('aurelia'))).toBe(true);
    expect(landOpen(['fortress'], land('olympos'))).toBe(false);
    expect(landOpen(['arena'], land('olympos'))).toBe(true);
  });
  it('Vexmar has a second form and is the final battle', () => {
    expect(ENEMIES[PHASES.vexmar.next]).toBeDefined();
    const fin = OLYMPOS.places.find((p) => p.id === FINAL_BATTLE)!;
    expect(fin.battle!.enemies.some((e) => e.id === 'vexmar')).toBe(true);
  });
});

describe('battle team', () => {
  it('takes the first 4 animals by default and benches the rest', () => {
    const s = newSave('Gio', 'fox');
    s.party = ['fox', 'bear', 'macaque', 'deer'];
    expect(joinTeam(s, 'owl')).toBe(false);
    expect(s.party).toContain('owl');
    expect(activeTeam(s)).toEqual(['fox', 'bear', 'macaque', 'deer']);
    expect(teamIds(s)).toHaveLength(5);
  });
  it('lets kids swap teammates', () => {
    const s = newSave('Gio', 'fox');
    s.party = ['fox', 'bear', 'macaque', 'deer', 'owl'];
    expect(toggleTeam(s, 'owl')).toBe(false);
    expect(toggleTeam(s, 'bear')).toBe(true);
    expect(toggleTeam(s, 'owl')).toBe(true);
    expect(activeTeam(s)).toEqual(['fox', 'macaque', 'deer', 'owl']);
  });
  it('new friends join when there is room', () => {
    const s = newSave('Gio', 'fox');
    expect(joinTeam(s, 'bear')).toBe(true);
    expect(activeTeam(s)).toEqual(['fox', 'bear']);
  });
});
