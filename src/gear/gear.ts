import type { Save } from '../state';
import type { UnitDef } from '../data/units';
import { BASE_MP, HERB_POTION, ITEMS, Item, MP_TONIC } from './items';

export interface Equipped { weapon?: string; armor?: string; charm?: string }
export type EquipSlot = 'weapon' | 'armor' | 'charm';
export const EQUIP_SLOTS: EquipSlot[] = ['weapon', 'armor', 'charm'];

const equippedItems = (eq?: Equipped): Item[] =>
  EQUIP_SLOTS.map((s) => (eq?.[s] ? ITEMS[eq[s]!] : undefined)).filter((i): i is Item => !!i);

/** Copy of def with the equipped items' stat bonuses added. */
export function applyGear(def: UnitDef, eq?: Equipped): UnitDef {
  const out: UnitDef = { ...def };
  for (const it of equippedItems(eq)) {
    const st = it.stats;
    out.hp += st.hp ?? 0;
    out.atk += st.atk ?? 0;
    out.def += st.def ?? 0;
    out.speed += st.speed ?? 0;
    out.move += st.move ?? 0;
    out.range += st.range ?? 0;
    if (st.mag) out.mag = (out.mag ?? 0) + st.mag;
  }
  out.move = Math.max(1, out.move);
  out.speed = Math.max(1, out.speed);
  out.range = Math.max(1, out.range);
  return out;
}

export const maxMp = (eq?: Equipped): number =>
  BASE_MP + equippedItems(eq).reduce((n, it) => n + (it.stats.mp ?? 0), 0);

export function canEquip(item: Item, unitId: string): boolean {
  if (item.slot === 'potion') return false;
  if (item.for === 'any') return true;
  return item.for === 'hero' ? unitId === 'hero' : unitId !== 'hero';
}

const inv = (s: Save) => (s.inventory ??= {});
const eqOf = (s: Save, unitId: string) => ((s.equipment ??= {})[unitId] ??= {});
export const count = (s: Save, id: string): number => s.inventory?.[id] ?? 0;

function add(s: Save, id: string, n: number): void {
  const i = inv(s);
  i[id] = Math.max(0, (i[id] ?? 0) + n);
  if (i[id] === 0) delete i[id];
}

/** Equip itemId in a slot (or unequip with undefined). Items move between bag and equipment. */
export function equip(s: Save, unitId: string, slot: EquipSlot, itemId: string | undefined): boolean {
  const e = eqOf(s, unitId);
  if (itemId === undefined) {
    if (!e[slot]) return false;
    add(s, e[slot]!, 1);
    delete e[slot];
    return true;
  }
  const it = ITEMS[itemId];
  if (!it || it.slot !== slot || !canEquip(it, unitId)) return false;
  if (e[slot] === itemId) return true;
  if (count(s, itemId) < 1) return false;
  add(s, itemId, -1);
  if (e[slot]) add(s, e[slot]!, 1);
  e[slot] = itemId;
  return true;
}

type Cost = NonNullable<Item['recipe']>;
const afford = (s: Save, c: Cost): boolean =>
  s.supplies.wood >= (c.wood ?? 0) && s.supplies.herbs >= (c.herbs ?? 0) &&
  s.supplies.iron >= (c.iron ?? 0) && s.gold >= (c.gold ?? 0);
function spend(s: Save, c: Cost): void {
  s.supplies.wood -= c.wood ?? 0;
  s.supplies.herbs -= c.herbs ?? 0;
  s.supplies.iron -= c.iron ?? 0;
  s.gold -= c.gold ?? 0;
}

export const canCraft = (s: Save, itemId: string): boolean => {
  const it = ITEMS[itemId];
  return !!it?.recipe && afford(s, it.recipe);
};

export function craft(s: Save, itemId: string): boolean {
  if (!canCraft(s, itemId)) return false;
  spend(s, ITEMS[itemId].recipe!);
  add(s, itemId, 1);
  return true;
}

export const canUpgrade = (s: Save, unitId: string, slot: EquipSlot): boolean => {
  const cur = s.equipment?.[unitId]?.[slot];
  const next = cur ? ITEMS[cur]?.upgradesTo : undefined;
  return !!next && canCraft(s, next);
};

/** Craft the upgradesTo item and replace the equipped one (the old item is used up). */
export function upgrade(s: Save, unitId: string, slot: EquipSlot): boolean {
  if (!canUpgrade(s, unitId, slot)) return false;
  const e = eqOf(s, unitId);
  const next = ITEMS[e[slot]!].upgradesTo!;
  spend(s, ITEMS[next].recipe!);
  e[slot] = next;
  return true;
}

export const canUpgradeItem = (s: Save, itemId: string): boolean => {
  const next = ITEMS[itemId]?.upgradesTo;
  return count(s, itemId) > 0 && !!next && canCraft(s, next);
};

/** Upgrade one copy of an item that is sitting in the bag. */
export function upgradeItem(s: Save, itemId: string): boolean {
  if (!canUpgradeItem(s, itemId)) return false;
  const next = ITEMS[itemId].upgradesTo!;
  spend(s, ITEMS[next].recipe!);
  add(s, itemId, -1);
  add(s, next, 1);
  return true;
}

/** Gold and supplies after paying a cost (for the checkout screen). */
export function afterPaying(s: Save, c: Cost): { key: 'gold' | 'wood' | 'herbs' | 'iron'; have: number; pay: number }[] {
  const have = { gold: s.gold, wood: s.supplies.wood, herbs: s.supplies.herbs, iron: s.supplies.iron };
  return (['gold', 'wood', 'herbs', 'iron'] as const).filter((k) => c[k]).map((k) => ({ key: k, have: have[k], pay: c[k]! }));
}

export const canBuy = (s: Save, itemId: string): boolean => !!ITEMS[itemId] && s.gold >= ITEMS[itemId].price;

export function buy(s: Save, itemId: string): boolean {
  if (!canBuy(s, itemId)) return false;
  s.gold -= ITEMS[itemId].price;
  add(s, itemId, 1);
  return true;
}

/** Uses one potion from the bag. Returns the item (caller applies its effect) or null. */
export function usePotion(s: Save, itemId: string): Item | null {
  const it = ITEMS[itemId];
  if (!it || it.slot !== 'potion' || count(s, itemId) < 1) return null;
  add(s, itemId, -1);
  return it;
}

/** First-time setup: hero gets starter gear and potions. Safe to call repeatedly. */
export function ensureGear(s: Save): void {
  if (s.inventory === undefined) {
    s.inventory = { [HERB_POTION]: 2, [MP_TONIC]: 1 };
    const wizard = s.jobs?.hero === 'mage';
    s.equipment = { ...(s.equipment ?? {}), hero: wizard
      ? { weapon: 'apprentice_staff', armor: 'apprentice_robe' } : { weapon: 'wooden_sword', armor: 'padded_vest' } };
  }
  // Games started before magic gear get a first staff and robe, so the Wizard job can be tried right away.
  // New games always have a chosen hero job and set the flag before this point.
  if (!s.flags?.magicGift) {
    add(s, 'apprentice_staff', 1);
    add(s, 'apprentice_robe', 1);
    s.flags = { ...s.flags, magicGift: true };
  }
  s.equipment ??= {};
}

