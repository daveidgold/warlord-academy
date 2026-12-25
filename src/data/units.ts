export type Effect = 'none' | 'area' | 'heal' | 'stun' | 'pierce';

/** How a power looks when used. */
export type Element = 'fire' | 'frost' | 'thunder' | 'nature' | 'spirit' | 'light' | 'shadow' | 'star';

export interface PowerMove {
  name: string;
  desc: string;
  effect: Effect;
  element?: Element;
  /** Emoji of a spirit animal that appears when it is used. */
  spirit?: string;
}

export interface UnitDef {
  id: string;
  name: string;
  emoji: string;
  role: string;
  hp: number;
  atk: number;
  def: number;
  move: number;
  range: number;
  speed: number;
  flying?: boolean;
  /** Magic power: added to spells instead of plain attacks. */
  mag?: number;
  /** Moves over water, rocks and cliffs like a flyer (a talent). */
  floats?: boolean;
  /** Chance in % to block a hit from the front. Defaults to 3 × defense. */
  block?: number;
  power: PowerMove;
  /** Real-world animal facts, shown in Field Notes. */
  facts?: string[];
  species?: string;
}

export const HERO: UnitDef = {
  id: 'hero',
  name: 'You',
  emoji: '🧒',
  role: 'Squire',
  hp: 30, atk: 9, def: 4, block: 15, move: 3, range: 1, speed: 5,
  power: { name: 'Shield Bash', desc: 'Strong hit that stuns the enemy for a turn.', effect: 'stun' },
};

export const ANIMALS: Record<string, UnitDef> = {
  fox: {
    id: 'fox', name: 'Ember', species: 'Red Fox', emoji: '🦊', role: 'Scout',
    hp: 22, atk: 8, def: 2, block: 10, move: 5, range: 1, speed: 8,
    power: { name: 'Pounce', desc: 'Leaps in for a big hit.', effect: 'none' },
    facts: [
      'Red foxes live in more places around the world than any other wild member of the dog family.',
      'A red fox wraps its bushy tail, called a "brush", around itself like a blanket to stay warm.',
      'Foxes can hear mice squeaking under the snow and pounce on them from above.',
    ],
  },
  eagle: {
    id: 'eagle', name: 'Talon', species: 'Golden Eagle', emoji: '🦅', role: 'Ranger',
    hp: 18, atk: 7, def: 2, block: 5, move: 4, range: 3, speed: 7, flying: true,
    power: { name: 'Sky Dive', desc: 'Dives from the sky for a mighty strike.', effect: 'none' },
    facts: [
      'Golden eagles can dive at more than 150 miles per hour.',
      'A golden eagle can spot a rabbit from more than a mile away.',
      'Golden eagles build huge nests and often reuse them for many years.',
    ],
  },
  badger: {
    id: 'badger', name: 'Digger', species: 'Badger', emoji: '🦡', role: 'Brawler',
    hp: 28, atk: 8, def: 5, block: 20, move: 3, range: 1, speed: 4,
    power: { name: 'Burrow Rally', desc: 'Digs in and heals the whole team.', effect: 'heal' },
    facts: [
      'Badgers are amazing diggers. Their long claws can dig faster than a person with a shovel.',
      'European badgers live together in underground tunnel homes called "setts".',
      'Some badger setts have been used by badger families for over 100 years.',
    ],
  },
  bear: {
    id: 'bear', name: 'Bramble', species: 'Brown Bear', emoji: '🐻', role: 'Guardian',
    hp: 40, atk: 11, def: 6, block: 25, move: 3, range: 1, speed: 3,
    power: { name: 'Mighty Swipe', desc: 'Hits the target and every enemy next to it.', effect: 'area' },
    facts: [
      'Brown bears can run faster than the fastest human sprinter, around 30 miles per hour.',
      'A brown bear\'s sense of smell is many times better than a bloodhound\'s.',
      'Brown bears eat lots in autumn and then sleep through most of the winter in a den.',
    ],
  },
};

export const STARTERS = ['fox', 'eagle', 'badger'] as const;

export const ENEMIES: Record<string, UnitDef> = {
  wolf: {
    id: 'wolf', name: 'Raider Wolf', species: 'Grey Wolf', emoji: '🐺', role: 'Raider',
    hp: 16, atk: 7, def: 2, move: 4, range: 1, speed: 6,
    power: { name: 'Bite', desc: '', effect: 'none' },
    facts: [
      'Grey wolves live and hunt in family groups called packs.',
      'A wolf\'s howl can be heard up to 6 miles (10 km) away in open land.',
      'Wolves are the wild ancestors of pet dogs.',
    ],
  },
  boar: {
    id: 'boar', name: 'Iron Boar', species: 'Wild Boar', emoji: '🐗', role: 'Charger',
    hp: 22, atk: 8, def: 4, move: 3, range: 1, speed: 3,
    power: { name: 'Charge', desc: '', effect: 'none' },
    facts: [
      'Wild boars dig in the ground with their snouts to find roots and bugs. This is called "rooting".',
      'Baby wild boars are called piglets and have stripes to help them hide.',
    ],
  },
  raven: {
    id: 'raven', name: 'Spy Raven', species: 'Common Raven', emoji: '🐦‍⬛', role: 'Archer',
    hp: 12, atk: 6, def: 1, move: 4, range: 3, speed: 7, flying: true,
    power: { name: 'Peck', desc: '', effect: 'none' },
    facts: [
      'Ravens are some of the smartest birds. They can solve puzzles to get food.',
      'Ravens can copy sounds, including human words.',
    ],
  },
  fang: {
    id: 'fang', name: 'Captain Iron Fang', species: 'Grey Wolf', emoji: '🐺', role: 'Captain',
    hp: 34, atk: 9, def: 4, move: 4, range: 1, speed: 6,
    power: { name: 'Howl', desc: '', effect: 'none' },
  },
};

// ----- Hidden Isles -----
ANIMALS.macaque = {
  id: 'macaque', name: 'Momo', species: 'Japanese Macaque', emoji: '🐒', role: 'Ninja',
  hp: 20, atk: 8, def: 2, block: 10, move: 5, range: 1, speed: 9,
  power: { name: 'Shadow Strike', desc: 'A sneaky hit that goes right past armor.', effect: 'pierce' },
  facts: [
    'Japanese macaques live farther north than any other monkey in the world.',
    'They are also called snow monkeys. Some bathe in warm hot springs in winter!',
    'Japanese macaques have red faces and thick fur coats to stay warm.',
  ],
};
ANIMALS.deer = {
  id: 'deer', name: 'Hana', species: 'Sika Deer', emoji: '🦌', role: 'Healer',
  hp: 24, atk: 6, def: 3, block: 10, move: 4, range: 1, speed: 6,
  power: { name: 'Forest Blessing', desc: 'Kicks, then heals the whole team.', effect: 'heal' },
  facts: [
    'In Nara, Japan, hundreds of sika deer walk freely around the park.',
    'Some Nara deer bow their heads to people, hoping for a deer cracker!',
    'Sika deer can make a loud, high whistle to warn each other of danger.',
  ],
};

ENEMIES.tanuki = {
  id: 'tanuki', name: 'Tanuki Trickster', species: 'Japanese Raccoon Dog', emoji: '🦝', role: 'Trickster',
  hp: 18, atk: 7, def: 3, move: 4, range: 1, speed: 6,
  power: { name: 'Trick', desc: '', effect: 'none' },
  facts: [
    'Tanuki look like raccoons, but they are really part of the dog family.',
    'Raccoon dogs are the only members of the dog family that sleep through much of the winter.',
  ],
};
ENEMIES.seaeagle = {
  id: 'seaeagle', name: 'Sea Eagle Scout', species: "Steller's Sea Eagle", emoji: '🦅', role: 'Archer',
  hp: 14, atk: 7, def: 1, move: 4, range: 3, speed: 7, flying: true,
  power: { name: 'Talon Shot', desc: '', effect: 'none' },
  facts: [
    "Steller's sea eagles are among the heaviest eagles in the world.",
    'They fly to northern Japan in winter to catch fish.',
  ],
};
ENEMIES.kurokiba = {
  id: 'kurokiba', name: 'General Kurokiba', species: 'Asian Black Bear', emoji: '🐻', role: 'General',
  hp: 46, atk: 11, def: 5, move: 3, range: 1, speed: 4,
  power: { name: 'Moon Smash', desc: '', effect: 'none' },
  facts: [
    'Asian black bears have a cream-colored crescent on their chest, so they are called moon bears.',
  ],
};

// ----- Aurelia (Roman) -----
ANIMALS.porcupine = {
  id: 'porcupine', name: 'Pepper', species: 'Crested Porcupine', emoji: '🦔', role: 'Guardian',
  hp: 28, atk: 7, def: 5, block: 20, move: 3, range: 1, speed: 4,
  power: { name: 'Quill Burst', desc: 'Rattles its quills and hits every enemy next to the target.', effect: 'area' },
  facts: [
    'Crested porcupines live in Italy and Africa. They are some of the biggest rodents in the world.',
    'Porcupines cannot shoot their quills. The quills come loose when something bumps into them.',
    'Some scientists think the Romans brought crested porcupines to Italy long ago.',
  ],
};
ANIMALS.ibex = {
  id: 'ibex', name: 'Rocco', species: 'Alpine Ibex', emoji: '🐐', role: 'Charger',
  hp: 26, atk: 9, def: 3, block: 20, move: 4, range: 1, speed: 6,
  power: { name: 'Horn Charge', desc: 'A mighty head-butt that stuns the enemy.', effect: 'stun' },
  facts: [
    'Alpine ibex can climb almost straight up steep cliffs and even dam walls to lick salt.',
    'A male ibex can have curved horns up to 1 meter long. That is as long as a baseball bat!',
    'Ibex almost disappeared long ago. A park in Italy called Gran Paradiso helped save them.',
  ],
};

ENEMIES.legionrat = {
  id: 'legionrat', name: 'Legion Rat', species: 'Brown Rat', emoji: '🐀', role: 'Soldier',
  hp: 20, atk: 8, def: 3, move: 4, range: 1, speed: 6,
  power: { name: 'Nibble', desc: '', effect: 'none' },
  facts: ['Rats are very smart. They can learn their names and find their way through mazes.'],
};
ENEMIES.scorpion = {
  id: 'scorpion', name: 'Scorpion Archer', species: 'Yellow-tailed Scorpion', emoji: '🦂', role: 'Archer',
  hp: 16, atk: 8, def: 2, move: 3, range: 3, speed: 5,
  power: { name: 'Sting Bolt', desc: '', effect: 'none' },
  facts: ['Scorpions glow blue-green under ultraviolet light. Scientists are still not sure why!'],
};
ENEMIES.taurox = {
  id: 'taurox', name: 'Legate Taurox', species: 'Aurochs', emoji: '🐂', role: 'General',
  hp: 54, atk: 12, def: 6, move: 3, range: 1, speed: 4,
  power: { name: 'Stampede', desc: '', effect: 'none' },
  facts: ['The aurochs was a giant wild cow that lived in Europe. The last one died in 1627.'],
};

// ----- Olympos (Greek) -----
ANIMALS.owl = {
  id: 'owl', name: 'Glaux', species: 'Little Owl', emoji: '🦉', role: 'Archer',
  hp: 16, atk: 7, def: 1, block: 5, move: 4, range: 3, speed: 8, flying: true,
  power: { name: 'Night Dive', desc: 'A silent dive that goes right past armor.', effect: 'pierce' },
  facts: [
    "The little owl's science name is Athene noctua. It is named after the Greek goddess Athena.",
    'Long ago, coins in Athens had a little owl on them.',
    'Little owls bob their heads up and down when they are curious.',
  ],
};
ANIMALS.tortoise = {
  id: 'tortoise', name: 'Pebble', species: "Hermann's Tortoise", emoji: '🐢', role: 'Healer',
  hp: 30, atk: 5, def: 7, block: 35, move: 2, range: 1, speed: 2,
  power: { name: 'Shell Shelter', desc: 'Bonks the enemy, then heals the whole team.', effect: 'heal' },
  facts: [
    "Hermann's tortoises live in Greece and other warm places around the Mediterranean Sea.",
    'These tortoises can live for more than 50 years!',
    'In winter, they dig into the ground and sleep until spring.',
  ],
};

ENEMIES.viper = {
  id: 'viper', name: 'Viper Hoplite', species: 'Nose-horned Viper', emoji: '🐍', role: 'Soldier',
  hp: 20, atk: 9, def: 3, move: 3, range: 1, speed: 6,
  power: { name: 'Fang Jab', desc: '', effect: 'none' },
  facts: ['The nose-horned viper lives in Greece. It has a little soft horn on its nose.'],
};
ENEMIES.jackal = {
  id: 'jackal', name: 'Jackal Runner', species: 'Golden Jackal', emoji: '🐕', role: 'Scout',
  hp: 22, atk: 9, def: 3, move: 5, range: 1, speed: 8,
  power: { name: 'Snap', desc: '', effect: 'none' },
  facts: ['Golden jackals live in Greece. They call to each other with howls at night.'],
};
ENEMIES.leonix = {
  id: 'leonix', name: 'General Leonix', species: 'Lion', emoji: '🦁', role: 'General',
  hp: 60, atk: 13, def: 6, move: 3, range: 1, speed: 5,
  power: { name: 'Mighty Roar', desc: '', effect: 'none' },
  facts: ['Long ago, wild lions lived in parts of Greece. Old Greek writers wrote about them.'],
};
ENEMIES.vexmar = {
  id: 'vexmar', name: 'Warlord Vexmar', species: 'Komodo Dragon', emoji: '🐲', role: 'Warlord',
  hp: 64, atk: 13, def: 7, move: 3, range: 1, speed: 5,
  power: { name: 'Iron Tail', desc: '', effect: 'none' },
  facts: ['Komodo dragons are the biggest lizards in the world. They can be 3 meters long!'],
};
ENEMIES.vexmar2 = {
  id: 'vexmar2', name: 'Vexmar Unleashed', species: 'Komodo Dragon', emoji: '🐉', role: 'Warlord',
  hp: 56, atk: 15, def: 5, move: 4, range: 1, speed: 7,
  power: { name: 'Storm Bite', desc: '', effect: 'none' },
  facts: ['Komodo dragons smell with their forked tongues, just like snakes.'],
};
