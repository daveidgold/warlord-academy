export interface Line {
  who: string;
  text: string;
}

export interface BattleDef {
  id: string;
  name: string;
  /** Rows of: . grass, T tree, R rock, ~ water. */
  map: string[];
  allyStarts: [number, number][];
  enemies: { id: string; x: number; y: number }[];
  intro: Line[];
  outro: Line[];
  reward: { gold: number };
  /** Animal joining the party after victory. */
  recruit?: string;
}

export interface Place {
  id: string;
  name: string;
  kind: 'home' | 'town' | 'battle';
  x: number; // percent across map
  y: number; // percent down map
  battle?: BattleDef;
  requires?: string; // place id that must be cleared first
  icon: string;
}

export interface Country {
  id: string;
  name: string;
  theme: string;
  places: Place[];
}

export const IRONHOLD: Country = {
  id: 'ironhold',
  name: 'Ironhold',
  theme: 'Medieval kingdom of castles and knights',
  places: [
    { id: 'academy', name: 'Free Peoples Academy', kind: 'home', x: 14, y: 72, icon: '🏫' },
    { id: 'village', name: 'Millbrook Village', kind: 'town', x: 36, y: 50, icon: '🏘️', requires: undefined },
    {
      id: 'thornwood', name: 'Thornwood Pass', kind: 'battle', x: 60, y: 62, icon: '🌲', requires: 'village',
      battle: {
        id: 'thornwood',
        name: 'Thornwood Pass',
        map: [
          '..T.....',
          '..T..R..',
          '........',
          '.R...T..',
          '.....T..',
          '..~~....',
          '..~~..R.',
        ],
        allyStarts: [[1, 5], [1, 3], [0, 4]],
        enemies: [
          { id: 'wolf', x: 6, y: 1 },
          { id: 'wolf', x: 7, y: 3 },
          { id: 'boar', x: 6, y: 5 },
        ],
        intro: [
          { who: 'Raider Wolf', text: 'Grrr! This pass belongs to Warlord Vexmar now!' },
          { who: 'You', text: 'Not for long. Let\'s go, team!' },
        ],
        outro: [
          { who: 'Brown Bear', text: '*ROAR!* (The bear you freed from the raiders\' cage wants to join you!)' },
          { who: 'You', text: 'Welcome to the team, Bramble!' },
        ],
        reward: { gold: 40 },
        recruit: 'bear',
      },
    },
    {
      id: 'keep', name: 'Ironhold Keep', kind: 'battle', x: 82, y: 30, icon: '🏰', requires: 'thornwood',
      battle: {
        id: 'keep',
        name: 'Gates of Ironhold Keep',
        map: [
          'RR....RR',
          '........',
          '..T..T..',
          '........',
          '.R....R.',
          '........',
          '...~~...',
        ],
        allyStarts: [[3, 5], [4, 5], [2, 5], [5, 5]],
        enemies: [
          { id: 'fang', x: 4, y: 0 },
          { id: 'raven', x: 1, y: 1 },
          { id: 'boar', x: 3, y: 2 },
          { id: 'wolf', x: 6, y: 1 },
        ],
        intro: [
          { who: 'Captain Iron Fang', text: 'So, the Academy sends children now? Vexmar will laugh!' },
          { who: 'You', text: 'Smart warriors beat strong ones. Answer well, strike hard!' },
        ],
        outro: [
          { who: 'Captain Iron Fang', text: 'Impossible... The Warlord will hear of this!' },
          { who: 'Headmaster Oriel', text: 'Ironhold is free! But Vexmar still holds the Hidden Isles to the east...' },
        ],
        reward: { gold: 80 },
      },
    },
  ],
};

export const VILLAGE_TALK: Line[] = [
  { who: 'Elder Maren', text: 'You must be from the Academy! Warlord Vexmar\'s raiders have taken Thornwood Pass.' },
  { who: 'Elder Maren', text: 'They locked a brown bear in a cage there. Please, free it and drive them out!' },
  { who: 'Elder Maren', text: 'Remember your training: answer your lessons well and your Power Moves grow stronger.' },
];

export const ACADEMY_INTRO: Line[] = [
  { who: 'Headmaster Oriel', text: 'Welcome, young warrior, to the Free Peoples Academy.' },
  { who: 'Headmaster Oriel', text: 'The evil Warlord Vexmar has conquered the lands. Only the smartest and bravest can stop him.' },
  { who: 'Headmaster Oriel', text: 'Here, knowledge is power. Every question you answer makes your moves stronger.' },
  { who: 'Headmaster Oriel', text: 'First, choose an animal partner. Every one of them is a real animal from our world.' },
];
