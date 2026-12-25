import type { WeaponKind } from '../data/jobs';

export type Slot = 'weapon' | 'armor' | 'charm' | 'potion';
export type StatKey = 'atk' | 'def' | 'hp' | 'speed' | 'move' | 'range' | 'mp' | 'mag';

export interface Item {
  id: string;
  name: string;
  emoji: string;
  slot: Slot;
  /** Weapons only: which jobs like it best. */
  kind?: WeaponKind;
  for: 'hero' | 'animal' | 'any';
  tier: 1 | 2 | 3;
  stats: Partial<Record<StatKey, number>>;
  price: number;
  recipe?: { wood?: number; herbs?: number; iron?: number; gold?: number };
  upgradesTo?: string;
  /** Potions only: also puts a ward on the drinker. */
  ward?: boolean;
  fact: string;
}

const list: Item[] = [
  // Hero weapons
  { id: 'wooden_sword', name: 'Wooden Sword', emoji: '🗡️', slot: 'weapon', kind: 'sword', for: 'hero', tier: 1,
    stats: { atk: 2 }, price: 20, recipe: { wood: 2 }, upgradesTo: 'iron_sword',
    fact: 'Young squires practised with wooden swords long before they were allowed to hold a real one.' },
  { id: 'iron_sword', name: 'Iron Sword', emoji: '⚔️', slot: 'weapon', kind: 'sword', for: 'hero', tier: 2,
    stats: { atk: 4 }, price: 60, recipe: { wood: 1, iron: 2, gold: 20 }, upgradesTo: 'steel_sword',
    fact: 'A blacksmith heated iron in a fire until it glowed, then hammered it into shape.' },
  { id: 'steel_sword', name: 'Steel Sword', emoji: '🔪', slot: 'weapon', kind: 'sword', for: 'hero', tier: 3,
    stats: { atk: 6 }, price: 120, recipe: { iron: 4, gold: 40 },
    fact: 'Steel is iron mixed with a little carbon, which makes it harder and stronger.' },
  { id: 'short_bow', name: 'Short Bow', emoji: '🏹', slot: 'weapon', kind: 'bow', for: 'hero', tier: 1,
    stats: { atk: 1, range: 1 }, price: 55, recipe: { wood: 3, gold: 15 }, upgradesTo: 'long_bow',
    fact: 'Bows were usually made of springy wood like yew, and could shoot arrows far across a field.' },
  { id: 'long_bow', name: 'Long Bow', emoji: '🏹', slot: 'weapon', kind: 'bow', for: 'hero', tier: 2,
    stats: { atk: 3, range: 1 }, price: 90, recipe: { wood: 3, iron: 1, gold: 25 }, upgradesTo: 'eagle_bow',
    fact: 'A longbow could be as tall as the archer, and it took years of practice to pull one.' },
  { id: 'eagle_bow', name: 'Eagle Bow', emoji: '🎯', slot: 'weapon', kind: 'bow', for: 'hero', tier: 3,
    stats: { atk: 5, range: 2 }, price: 150, recipe: { wood: 2, iron: 3, gold: 45 },
    fact: 'Archers put feathers on the back of arrows so they fly straight, just like a bird steering with its tail.' },
  { id: 'twin_daggers', name: 'Twin Daggers', emoji: '🗡️', slot: 'weapon', kind: 'dagger', for: 'hero', tier: 1,
    stats: { atk: 1, speed: 1 }, price: 45, recipe: { iron: 2 }, upgradesTo: 'moon_daggers',
    fact: 'Real ninja were mostly spies. Being quiet and quick mattered more to them than fighting.' },
  { id: 'moon_daggers', name: 'Moon Daggers', emoji: '🌙', slot: 'weapon', kind: 'dagger', for: 'hero', tier: 3,
    stats: { atk: 4, speed: 2 }, price: 125, recipe: { iron: 4, gold: 40 },
    fact: 'The moon makes no light of its own. It shines because sunlight bounces off it.' },
  // Hero staffs: a small swing, but strong spells
  { id: 'apprentice_staff', name: 'Apprentice Staff', emoji: '🪄', slot: 'weapon', kind: 'staff', for: 'hero', tier: 1,
    stats: { mag: 2, mp: 2 }, price: 25, recipe: { wood: 2, herbs: 1 }, upgradesTo: 'moonwood_staff',
    fact: 'The word "wizard" comes from an old word that means "wise".' },
  { id: 'moonwood_staff', name: 'Moonwood Staff', emoji: '🌛', slot: 'weapon', kind: 'staff', for: 'hero', tier: 2,
    stats: { mag: 4, mp: 4 }, price: 70, recipe: { wood: 3, herbs: 2, gold: 20 }, upgradesTo: 'starfall_staff',
    fact: 'You can tell the age of many trees by counting the rings inside the trunk, one for each year.' },
  { id: 'starfall_staff', name: 'Starfall Staff', emoji: '🌠', slot: 'weapon', kind: 'staff', for: 'hero', tier: 3,
    stats: { mag: 6, mp: 6 }, price: 140, recipe: { wood: 3, iron: 2, herbs: 2, gold: 40 },
    fact: 'A shooting star is not a star. It is a bit of space rock burning up high in the sky.' },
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
  { id: 'apprentice_robe', name: 'Apprentice Robe', emoji: '👘', slot: 'armor', for: 'hero', tier: 1,
    stats: { hp: 2, mp: 3 }, price: 25, recipe: { herbs: 2, wood: 1 }, upgradesTo: 'moon_robe',
    fact: 'Long ago, cloth was coloured with plants. A plant called woad made a deep blue.' },
  { id: 'moon_robe', name: 'Moon Robe', emoji: '🧥', slot: 'armor', for: 'hero', tier: 2,
    stats: { def: 1, hp: 4, mp: 5 }, price: 70, recipe: { herbs: 4, gold: 25 }, upgradesTo: 'cloak_of_stars',
    fact: 'It takes the moon about one month to go all the way around the Earth.' },
  { id: 'cloak_of_stars', name: 'Cloak of Stars', emoji: '🌌', slot: 'armor', for: 'hero', tier: 3,
    stats: { def: 2, hp: 6, mp: 8, mag: 1 }, price: 140, recipe: { herbs: 5, iron: 1, gold: 50 },
    fact: 'Sailors long ago used the stars to find their way across the sea at night.' },
  // Animal gear
  { id: 'iron_claw_guards', name: 'Iron Claw Guards', emoji: '🐾', slot: 'weapon', kind: 'claw', for: 'animal', tier: 1,
    stats: { atk: 2 }, price: 35, recipe: { iron: 2 }, upgradesTo: 'steel_claw_guards',
    fact: 'Real badgers have claws so strong that they can dig through hard soil.' },
  { id: 'steel_claw_guards', name: 'Steel Claw Guards', emoji: '🦴', slot: 'weapon', kind: 'claw', for: 'animal', tier: 3,
    stats: { atk: 4 }, price: 100, recipe: { iron: 4, gold: 30 },
    fact: 'Steel is stronger than plain iron because it has a little carbon mixed in.' },
  { id: 'spirit_bell', name: 'Spirit Bell', emoji: '🔔', slot: 'weapon', kind: 'bell', for: 'animal', tier: 1,
    stats: { mag: 2, mp: 2 }, price: 35, recipe: { iron: 1, herbs: 2 }, upgradesTo: 'moonstone_bell',
    fact: 'Some big temple bells in Japan are rung with a hanging wooden log instead of a clapper.' },
  { id: 'moonstone_bell', name: 'Moonstone Bell', emoji: '🎐', slot: 'weapon', kind: 'bell', for: 'animal', tier: 3,
    stats: { mag: 5, mp: 4 }, price: 110, recipe: { iron: 3, herbs: 3, gold: 30 },
    fact: 'Moonstone is a real gem. It seems to glow because light bounces between thin layers inside it.' },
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
  { id: 'moonstone_charm', name: 'Moonstone Charm', emoji: '🔮', slot: 'charm', for: 'any', tier: 1,
    stats: { mag: 1, mp: 1 }, price: 50, recipe: { herbs: 2, iron: 1 }, upgradesTo: 'comet_charm',
    fact: 'Long ago, some Romans thought moonstone was made from drops of moonlight.' },
  { id: 'comet_charm', name: 'Comet Charm', emoji: '☄️', slot: 'charm', for: 'any', tier: 3,
    stats: { mag: 3, mp: 2 }, price: 115, recipe: { herbs: 3, iron: 3, gold: 30 },
    fact: "Halley's Comet can be seen from Earth about every 76 years. It comes back next in 2061." },
  // Potions
  { id: 'herb_potion', name: 'Herb Potion', emoji: '🧪', slot: 'potion', for: 'any', tier: 1,
    stats: { hp: 15 }, price: 15, recipe: { herbs: 2 },
    fact: 'People have used plants like mint and chamomile as simple medicine for thousands of years.' },
  { id: 'mp_tonic', name: 'MP Tonic', emoji: '🫗', slot: 'potion', for: 'any', tier: 1,
    stats: { mp: 5 }, price: 25, recipe: { herbs: 3 },
    fact: 'Honey was used long ago as a sweet, energy-rich food, and it keeps for a very long time.' },
  { id: 'star_water', name: 'Star Water', emoji: '🌟', slot: 'potion', for: 'any', tier: 2,
    stats: { mp: 10 }, price: 45, recipe: { herbs: 4, gold: 10 },
    fact: 'Some of the water on Earth is older than the sun. It began as tiny bits of ice in space.' },
  { id: 'spirit_tea', name: 'Spirit Tea', emoji: '🍵', slot: 'potion', for: 'any', tier: 2,
    stats: { hp: 20 }, ward: true, price: 40, recipe: { herbs: 3, gold: 10 },
    fact: 'In Japan, making tea can be a quiet and careful ceremony that takes hours.' },
];

export const ITEMS: Record<string, Item> = Object.fromEntries(list.map((i) => [i.id, i]));
export const ITEM_LIST: Item[] = list;
export const BASE_MP = 10;
export const HERB_POTION = 'herb_potion';
export const MP_TONIC = 'mp_tonic';
