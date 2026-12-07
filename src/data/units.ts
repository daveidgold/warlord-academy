export type Effect = 'none' | 'area' | 'heal' | 'stun' | 'pierce';

export interface PowerMove {
  name: string;
  desc: string;
  effect: Effect;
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
  hp: 30, atk: 9, def: 4, move: 3, range: 1, speed: 5,
  power: { name: 'Shield Bash', desc: 'Strong hit that stuns the enemy for a turn.', effect: 'stun' },
};

export const ANIMALS: Record<string, UnitDef> = {
  fox: {
    id: 'fox', name: 'Ember', species: 'Red Fox', emoji: '🦊', role: 'Scout',
    hp: 22, atk: 8, def: 2, move: 5, range: 1, speed: 8,
    power: { name: 'Pounce', desc: 'Leaps in for a big hit.', effect: 'none' },
    facts: [
      'Red foxes live in more places around the world than any other wild member of the dog family.',
      'A red fox wraps its bushy tail, called a "brush", around itself like a blanket to stay warm.',
      'Foxes can hear mice squeaking under the snow and pounce on them from above.',
    ],
  },
  eagle: {
    id: 'eagle', name: 'Talon', species: 'Golden Eagle', emoji: '🦅', role: 'Ranger',
    hp: 18, atk: 7, def: 2, move: 4, range: 3, speed: 7, flying: true,
    power: { name: 'Sky Dive', desc: 'Dives from the sky for a mighty strike.', effect: 'none' },
    facts: [
      'Golden eagles can dive at more than 150 miles per hour.',
      'A golden eagle can spot a rabbit from more than a mile away.',
      'Golden eagles build huge nests and often reuse them for many years.',
    ],
  },
  badger: {
    id: 'badger', name: 'Digger', species: 'Badger', emoji: '🦡', role: 'Brawler',
    hp: 28, atk: 8, def: 5, move: 3, range: 1, speed: 4,
    power: { name: 'Burrow Rally', desc: 'Digs in and heals the whole team.', effect: 'heal' },
    facts: [
      'Badgers are amazing diggers. Their long claws can dig faster than a person with a shovel.',
      'European badgers live together in underground tunnel homes called "setts".',
      'Some badger setts have been used by badger families for over 100 years.',
    ],
  },
  bear: {
    id: 'bear', name: 'Bramble', species: 'Brown Bear', emoji: '🐻', role: 'Guardian',
    hp: 40, atk: 11, def: 6, move: 3, range: 1, speed: 3,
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
  hp: 20, atk: 8, def: 2, move: 5, range: 1, speed: 9,
  power: { name: 'Shadow Strike', desc: 'A sneaky hit that goes right past armor.', effect: 'pierce' },
  facts: [
    'Japanese macaques live farther north than any other monkey in the world.',
    'They are also called snow monkeys. Some bathe in warm hot springs in winter!',
    'Japanese macaques have red faces and thick fur coats to stay warm.',
  ],
};
ANIMALS.deer = {
  id: 'deer', name: 'Hana', species: 'Sika Deer', emoji: '🦌', role: 'Healer',
  hp: 24, atk: 6, def: 3, move: 4, range: 1, speed: 6,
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
