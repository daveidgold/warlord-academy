import { describe, expect, it } from 'vitest';
import { ANIMALS, HERO } from '../src/data/units';
import { applyGear, buy, canCraft, canEquip, craft, ensureGear, equip, maxMp, upgrade, usePotion } from '../src/gear/gear';
import { ITEMS, ITEM_LIST } from '../src/gear/items';
import { newSave } from '../src/state';

const save = () => { const s = newSave('Gio', 'fox'); ensureGear(s); return s; };

describe('catalog', () => {
  it('is consistent', () => {
    expect(ITEM_LIST.length).toBeGreaterThanOrEqual(18);
    for (const it of ITEM_LIST) {
      expect(it.fact.length).toBeGreaterThan(10);
      if (it.upgradesTo) expect(ITEMS[it.upgradesTo].slot).toBe(it.slot);
    }
  });
});

describe('applyGear', () => {
  it('adds stats and does not mutate the base', () => {
    const g = applyGear(HERO, { weapon: 'short_bow', armor: 'knights_plate' });
    expect(g.atk).toBe(HERO.atk + 1);
    expect(g.range).toBe(HERO.range + 1);
    expect(g.def).toBe(HERO.def + 4);
    expect(g.hp).toBe(HERO.hp + 8);
    expect(g.speed).toBe(HERO.speed - 1);
    expect(HERO.atk).toBe(9);
  });
  it('returns equal stats with no gear and handles charms', () => {
    expect(applyGear(ANIMALS.fox)).toEqual(ANIMALS.fox);
    expect(applyGear(ANIMALS.fox, { charm: 'feather_charm' }).move).toBe(ANIMALS.fox.move + 1);
  });
  it('maxMp', () => {
    expect(maxMp()).toBe(10);
    expect(maxMp({ charm: 'owl_charm' })).toBe(13);
  });
});

describe('equip', () => {
  it('moves items between bag and slot', () => {
    const s = save();
    expect(s.inventory!.wooden_sword).toBeUndefined();
    expect(equip(s, 'hero', 'weapon', undefined)).toBe(true);
    expect(s.inventory!.wooden_sword).toBe(1);
    expect(s.equipment!.hero.weapon).toBeUndefined();
    expect(equip(s, 'hero', 'weapon', 'wooden_sword')).toBe(true);
    expect(s.inventory!.wooden_sword).toBeUndefined();
  });
  it('swaps and rejects invalid equips', () => {
    const s = save();
    s.inventory!.iron_sword = 1;
    expect(equip(s, 'hero', 'weapon', 'iron_sword')).toBe(true);
    expect(s.inventory!.wooden_sword).toBe(1);
    expect(equip(s, 'hero', 'weapon', 'steel_sword')).toBe(false); // not owned
    s.inventory!.iron_claw_guards = 1;
    expect(equip(s, 'hero', 'weapon', 'iron_claw_guards')).toBe(false);
    expect(canEquip(ITEMS.iron_claw_guards, 'fox')).toBe(true);
    expect(equip(s, 'fox', 'weapon', 'iron_claw_guards')).toBe(true);
    expect(equip(s, 'fox', 'armor', 'herb_potion')).toBe(false);
    for (const n of Object.values(s.inventory!)) expect(n).toBeGreaterThanOrEqual(0);
  });
});

describe('craft, upgrade, buy', () => {
  it('craft spends exactly the recipe', () => {
    const s = save();
    s.supplies = { wood: 5, herbs: 5, iron: 5 }; s.gold = 100;
    expect(craft(s, 'iron_sword')).toBe(true);
    expect(s.supplies).toEqual({ wood: 4, herbs: 5, iron: 3 });
    expect(s.gold).toBe(80);
    expect(s.inventory!.iron_sword).toBe(1);
  });
  it('craft fails when short and changes nothing', () => {
    const s = save();
    s.supplies = { wood: 0, herbs: 0, iron: 1 }; s.gold = 100;
    expect(canCraft(s, 'iron_sword')).toBe(false);
    expect(craft(s, 'iron_sword')).toBe(false);
    expect(s.supplies.iron).toBe(1);
    expect(s.gold).toBe(100);
  });
  it('upgrade replaces the equipped item', () => {
    const s = save();
    s.supplies = { wood: 1, herbs: 0, iron: 2 }; s.gold = 20;
    expect(upgrade(s, 'hero', 'weapon')).toBe(true);
    expect(s.equipment!.hero.weapon).toBe('iron_sword');
    expect(s.gold).toBe(0);
    expect(upgrade(s, 'hero', 'weapon')).toBe(false);
    expect(upgrade(s, 'fox', 'weapon')).toBe(false);
  });
  it('buy fails without gold', () => {
    const s = save();
    expect(buy(s, 'herb_potion')).toBe(false);
    s.gold = 15;
    expect(buy(s, 'herb_potion')).toBe(true);
    expect(s.gold).toBe(0);
    expect(s.inventory!.herb_potion).toBe(3);
  });
  it('usePotion decrements', () => {
    const s = save();
    expect(usePotion(s, 'mp_tonic')?.stats.mp).toBe(5);
    expect(usePotion(s, 'mp_tonic')).toBeNull();
    expect(usePotion(s, 'iron_sword')).toBeNull();
  });
});

describe('ensureGear', () => {
  it('is idempotent', () => {
    const s = newSave('Gio', 'fox');
    ensureGear(s);
    const snap = JSON.stringify(s);
    expect(s.inventory).toEqual({ herb_potion: 2, mp_tonic: 1 });
    expect(s.equipment!.hero).toEqual({ weapon: 'wooden_sword', armor: 'padded_vest' });
    equip(s, 'hero', 'weapon', undefined);
    ensureGear(s);
    expect(s.equipment!.hero.weapon).toBeUndefined();
    ensureGear(newSave('x', 'fox'));
    expect(JSON.stringify(newSave('Gio', 'fox'))).not.toBe(snap);
  });
});
