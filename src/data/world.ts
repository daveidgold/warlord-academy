export interface Line {
  who: string;
  text: string;
  /** Things the player can say back. The pick is spoken as a "You" line. */
  replies?: string[];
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
          { who: 'Raider Wolf', text: 'Grrr! Stop right there! This pass belongs to Vexmar now.' },
          { who: 'You', text: 'No way! Let that bear go!' },
          { who: 'Raider Wolf', text: 'Ha! Make us, little one. Get them, pack!', replies: ['Bring it on!', "Team, let's go!"] },
        ],
        outro: [
          { who: 'Brown Bear', text: 'ROAR! (The cage is open. The bear is free!)' },
          { who: 'You', text: "It's okay. You are safe now." },
          { who: 'Brown Bear', text: '(The bear gives you a big, fuzzy hug. It wants to join your team!)', replies: ['Welcome to the team, Bramble!', 'Best. Day. Ever!'] },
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
          { who: 'Captain Iron Fang', text: 'So the Academy sent a kid? Ha! Vexmar will laugh at you.' },
          { who: 'Captain Iron Fang', text: 'I am big. I am strong. What can you do?', replies: ['Smart beats strong!', 'Watch and learn!'] },
          { who: 'Captain Iron Fang', text: 'Ravens! Boars! Wolves! Stop them!' },
        ],
        outro: [
          { who: 'Captain Iron Fang', text: 'No... How did a kid beat me? I must tell the Warlord!' },
          { who: 'Headmaster Oriel', text: 'You did it! Ironhold is free!', replies: ['We did it together!', 'That was awesome!'] },
          { who: 'Headmaster Oriel', text: 'But Vexmar still rules the Hidden Isles, far to the east. Rest up, hero. Your next trip is coming.' },
        ],
        reward: { gold: 80 },
      },
    },
  ],
};

export const VILLAGE_TALK: Line[] = [
  { who: 'Elder Maren', text: 'Oh good, you came! I am Elder Maren.' },
  { who: 'Elder Maren', text: "Vexmar's wolves took over Thornwood Pass. Now no one can get through." },
  { who: 'Elder Maren', text: 'And that is not all. They locked a big brown bear in a cage!', replies: ['We will save it!', 'A real bear?!'] },
  { who: 'Elder Maren', text: 'Yes! Brown bears are very strong. But even strong animals need help sometimes.' },
  { who: 'Elder Maren', text: 'Remember: answer your questions well, and your Power Moves get stronger. Good luck!' },
];

export const ACADEMY_INTRO: Line[] = [
  { who: 'Headmaster Oriel', text: 'Welcome to the Free Peoples Academy! I am Headmaster Oriel.' },
  { who: 'Headmaster Oriel', text: 'A mean warlord named Vexmar has taken over our lands.' },
  { who: 'Headmaster Oriel', text: 'But here is a secret. Brains beat muscles!' },
  { who: 'Headmaster Oriel', text: 'When you answer a question right, your moves get super strong.', replies: ['Cool!', "I'm ready!"] },
  { who: 'Headmaster Oriel', text: 'First, pick an animal partner. They are all real animals from our world!' },
];

export const LOSE_LINES: Line[] = [
  { who: 'Headmaster Oriel', text: 'Everyone loses sometimes. Even great heroes! Rest, then try again.' },
];
