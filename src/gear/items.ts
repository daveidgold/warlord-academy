export type Slot = 'weapon' | 'armor' | 'charm' | 'potion';
export type StatKey = 'atk' | 'def' | 'hp' | 'speed' | 'move' | 'range' | 'mp';

export interface Item {
  id: string;
  name: string;
  emoji: string;
  slot: Slot;
  for: 'hero' | 'animal' | 'any';
  tier: 1 | 2 | 3;
  stats: Partial<Record<StatKey, number>>;
  price: number;
  recipe?: { wood?: number; herbs?: number; iron?: number; gold?: number };
  upgradesTo?: string;
  fact: string;
}

const list: Item[] = [
  // Hero weapons
  { id: 'wooden_sword', name: 'Wooden Sword', emoji: '🗡️', slot: 'weapon', for: 'hero', tier: 1,
    stats: { atk: 2 }, price: 20, recipe: { wood: 2 }, upgradesTo: 'iron_sword',
    fact: 'Young squires practised with wooden swords long before they were allowed to hold a real one.' },
  { id: 'iron_sword', name: 'Iron Sword', emoji: '⚔️', slot: 'weapon', for: 'hero', tier: 2,
    stats: { atk: 4 }, price: 60, recipe: { wood: 1, iron: 2, gold: 20 }, upgradesTo: 'steel_sword',
    fact: 'A blacksmith heated iron in a fire until it glowed, then hammered it into shape.' },
  { id: 'steel_sword', name: 'Steel Sword', emoji: '🔪', slot: 'weapon', for: 'hero', tier: 3,
    stats: { atk: 6 }, price: 120, recipe: { iron: 4, gold: 40 },
    fact: 'Steel is iron mixed with a little carbon, which makes it harder and stronger.' },
  { id: 'short_bow', name: 'Short Bow', emoji: '🏹', slot: 'weapon', for: 'hero', tier: 1,
    stats: { atk: 1, range: 1 }, price: 55, recipe: { wood: 3, gold: 15 }, upgradesTo: 'long_bow',
    fact: 'Bows were usually made of springy wood like yew, and could shoot arrows far across a field.' },
  { id: 'long_bow', name: 'Long Bow', emoji: '🏹', slot: 'weapon', for: 'hero', tier: 2,
    stats: { atk: 3, range: 1 }, price: 90, recipe: { wood: 3, iron: 1, gold: 25 }, upgradesTo: 'eagle_bow',
    fact: 'A longbow could be as tall as the archer, and it took years of practice to pull one.' },
  { id: 'eagle_bow', name: 'Eagle Bow', emoji: '🎯', slot: 'weapon', for: 'hero', tier: 3,
    stats: { atk: 5, range: 2 }, price: 150, recipe: { wood: 2, iron: 3, gold: 45 },
    fact: 'Archers put feathers on the back of arrows so they fly straight, just like a bird steering with its tail.' },
  // Hero armor
  { id: 'padded_vest', name: 'Padded Vest', emoji: '🦺', slot: 'armor', for: 'hero', tier: 1,
    stats: { def: 1, hp: 3 }, price: 20, recipe: { herbs: 1, wood: 1 }, upgradesTo: 'chainmail',
    fact: 'Soldiers wore thick padded coats under metal armor so it did not rub or bruise them.' },
  { id: 'chainmail', name: 'Chainmail', emoji: '⛓️', slot: 'armor', for: 'hero', tier: 2,
    stats: { def: 2, hp: 5 }, price: 70, recipe: { iron: 3, gold: 25 }, upgradesTo: 'knights_plate',
    fact: 'Chainmail was made of thousands of tiny linked iron rings.' },
  { id: 'knights_plate', name: "Knight's Plate", emoji: '🛡️', slot: 'armor', for: 'hero', tier: 3,
    stats: { def: 4, hp: 8, speed: -1 }, price: 140, recipe: { iron: 5, gold: 50 },
    fact: 'A full suit of plate armor could weigh about 20 to 25 kilograms, but the weight was spread over the whole body.' },
  // Animal gear
  { id: 'iron_claw_guards', name: 'Iron Claw Guards', emoji: '🐾', slot: 'weapon', for: 'animal', tier: 1,
    stats: { atk: 2 }, price: 35, recipe: { iron: 2 }, upgradesTo: 'steel_claw_guards',
    fact: 'Real badgers have claws so strong that they can dig through hard soil.' },
  { id: 'steel_claw_guards', name: 'Steel Claw Guards', emoji: '🦴', slot: 'weapon', for: 'animal', tier: 3,
    stats: { atk: 4 }, price: 100, recipe: { iron: 4, gold: 30 },
    fact: 'Steel is stronger than plain iron because it has a little carbon mixed in.' },
  { id: 'leather_collar', name: 'Leather Collar', emoji: '📿', slot: 'armor', for: 'animal', tier: 1,
    stats: { def: 1 }, price: 20, recipe: { herbs: 1, wood: 1 }, upgradesTo: 'light_barding',
    fact: 'Leather is made from animal hides that are cleaned and treated so they stay tough and bendy.' },
  { id: 'light_barding', name: 'Light Barding', emoji: '🦺', slot: 'armor', for: 'animal', tier: 2,
    stats: { def: 2, hp: 4 }, price: 65, recipe: { iron: 2, wood: 1, gold: 20 }, upgradesTo: 'iron_barding',
    fact: 'Barding is armor for an animal. Knights sometimes armored their horses to keep them safe.' },
  { id: 'iron_barding', name: 'Iron Barding', emoji: '🛡️', slot: 'armor', for: 'animal', tier: 3,
    stats: { def: 4, hp: 7 }, price: 130, recipe: { iron: 4, gold: 40 },
    fact: 'War horses wore a metal face plate called a chanfron to protect their heads.' },
  // Charms
  { id: 'feather_charm', name: 'Feather Charm', emoji: '🪶', slot: 'charm', for: 'any', tier: 1,
    stats: { move: 1 }, price: 45, recipe: { herbs: 2, wood: 1 }, upgradesTo: 'swift_wing_charm',
    fact: 'Feathers are very light but strong. Birds can have thousands of them.' },
  { id: 'owl_charm', name: 'Owl Charm', emoji: '🦉', slot: 'charm', for: 'any', tier: 2,
    stats: { mp: 3 }, price: 60, recipe: { herbs: 3, iron: 1 }, upgradesTo: 'great_owl_charm',
    fact: 'Owls can turn their heads about three quarters of the way around, because they cannot move their eyes.' },
  { id: 'acorn_charm', name: 'Acorn Charm', emoji: '🌰', slot: 'charm', for: 'any', tier: 1,
    stats: { speed: 1 }, price: 40, recipe: { herbs: 1, wood: 2 }, upgradesTo: 'oak_charm',
    fact: 'An acorn is the seed of an oak tree, and a tiny acorn can grow into a huge tree.' },
  { id: 'clover_charm', name: 'Clover Charm', emoji: '🍀', slot: 'charm', for: 'any', tier: 2,
    stats: { hp: 4 }, price: 55, recipe: { herbs: 4 }, upgradesTo: 'golden_clover_charm',
    fact: 'Most clovers have three leaves. Four-leaf clovers are rare, which is why people call them lucky.' },
  { id: 'eagle_eye_charm', name: 'Eagle Eye Charm', emoji: '👁️', slot: 'charm', for: 'any', tier: 3,
    stats: { range: 1 }, price: 100, recipe: { herbs: 3, iron: 2, gold: 20 },
    fact: 'Eagles have excellent eyesight and can spot small animals from very high up.' },
  { id: 'swift_wing_charm', name: 'Swift Wing Charm', emoji: '🕊️', slot: 'charm', for: 'any', tier: 3,
    stats: { move: 1, speed: 1 }, price: 90, recipe: { herbs: 3, wood: 1, gold: 25 },
    fact: 'Swifts are birds that can stay up in the air for months without landing.' },
  { id: 'great_owl_charm', name: 'Great Owl Charm', emoji: '🌙', slot: 'charm', for: 'any', tier: 3,
    stats: { mp: 6 }, price: 110, recipe: { herbs: 4, iron: 2, gold: 30 },
    fact: 'Great horned owls hunt at night and can hear a mouse moving under the snow.' },
  { id: 'oak_charm', name: 'Oak Charm', emoji: '🌳', slot: 'charm', for: 'any', tier: 3,
    stats: { speed: 2 }, price: 85, recipe: { herbs: 2, wood: 3, gold: 20 },
    fact: 'Some oak trees live for more than 500 years.' },
  { id: 'golden_clover_charm', name: 'Golden Clover Charm', emoji: '☘️', slot: 'charm', for: 'any', tier: 3,
    stats: { hp: 8, def: 1 }, price: 105, recipe: { herbs: 5, iron: 1, gold: 30 },
    fact: 'Clover plants put nitrogen back into the soil, which helps other plants grow.' },
  // Potions
  { id: 'herb_potion', name: 'Herb Potion', emoji: '🧪', slot: 'potion', for: 'any', tier: 1,
    stats: { hp: 15 }, price: 15, recipe: { herbs: 2 },
    fact: 'People have used plants like mint and chamomile as simple medicine for thousands of years.' },
  { id: 'mp_tonic', name: 'MP Tonic', emoji: '🫗', slot: 'potion', for: 'any', tier: 1,
    stats: { mp: 5 }, price: 25, recipe: { herbs: 3 },
    fact: 'Honey was used long ago as a sweet, energy-rich food, and it keeps for a very long time.' },
];

export const ITEMS: Record<string, Item> = Object.fromEntries(list.map((i) => [i.id, i]));
export const ITEM_LIST: Item[] = list;
export const BASE_MP = 10;
export const HERB_POTION = 'herb_potion';
export const MP_TONIC = 'mp_tonic';
