export interface Line {
  who: string;
  text: string;
  /** Things the player can say back. The pick is spoken as a "You" line. */
  replies?: string[];
}

export interface BattleDef {
  id: string;
  name: string;
  /** Rows of: . grass, T tree, R rock, ~ water, ^ hill, f cover, , shallow water. */
  map: string[];
  /** Look of the battlefield. */
  theme?: 'isles';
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
  /** What to tell the player while this is the next goal. */
  hint?: string;
  /** Dialogue for towns. */
  talk?: Line[];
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
    { id: 'village', name: 'Millbrook Village', kind: 'town', x: 36, y: 50, icon: '🏘️', hint: "Visit Millbrook Village to hear what's happening." },
    {
      id: 'thornwood', name: 'Thornwood Pass', kind: 'battle', x: 60, y: 62, icon: '🌲', requires: 'village', hint: 'Raiders hold Thornwood Pass. Go free it!',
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
        allyStarts: [[1, 5], [0, 4], [1, 6], [0, 6], [0, 2]],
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
      id: 'keep', name: 'Ironhold Keep', kind: 'battle', x: 82, y: 30, icon: '🏰', requires: 'thornwood', hint: 'Storm the gates of Ironhold Keep!',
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
        allyStarts: [[3, 5], [4, 5], [2, 5], [5, 5], [2, 6]],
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
          { who: 'Headmaster Oriel', text: 'But Vexmar still rules the Hidden Isles, far to the east. A ship waits for you at the river dock!' },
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

// ===================== The Hidden Isles =====================

export const HARBOR_TALK: Line[] = [
  { who: 'Headwoman Aiko', text: 'Welcome to Shiomi Harbor, young hero. You came a long way!' },
  { who: 'Headwoman Aiko', text: "Vexmar sent General Kurokiba here. He took our Shadow Fortress on the mountain." },
  { who: 'Headwoman Aiko', text: 'His tanuki tricksters hide in the Bamboo Grove. They even caught a little snow monkey!', replies: ['We will help!', 'A snow monkey?!'] },
  { who: 'Headwoman Aiko', text: 'Be clever. Stand in the bamboo to hide, and climb hills to strike from above.' },
];

export const ISLES_ARRIVAL: Line[] = [
  { who: 'Captain Suzu', text: 'Land ho! These are the Hidden Isles. Thousands of islands, big and small.' },
  { who: 'Captain Suzu', text: 'The people here know about ninja and samurai. Ask around, you will learn a lot!' },
  { who: 'Captain Suzu', text: 'Start at Shiomi Harbor. Headwoman Aiko will know what to do.', replies: ['Thanks, Captain!', "Let's explore!"] },
];

export const HIDDEN_ISLES: Country = {
  id: 'isles',
  name: 'The Hidden Isles',
  theme: 'Islands of ninja, samurai and cherry blossoms',
  places: [
    { id: 'shrine', name: 'Mountain Shrine', kind: 'home', x: 0, y: 0, icon: '⛩️' },
    { id: 'harbor', name: 'Shiomi Harbor', kind: 'town', x: 0, y: 0, icon: '🏘️', talk: HARBOR_TALK, hint: 'Talk to Headwoman Aiko in Shiomi Harbor.' },
    {
      id: 'bamboo', name: 'Bamboo Grove', kind: 'battle', x: 0, y: 0, icon: '🎋', requires: 'harbor',
      hint: 'Tanuki tricksters hide in the Bamboo Grove. Free the snow monkey!',
      battle: {
        id: 'bamboo', name: 'Bamboo Grove', theme: 'isles',
        map: [
          '..f..T..',
          '.ff..f..',
          '..T.^^..',
          'f...^^.f',
          '..,,...T',
          '.,,,.f..',
          '..,..ff.',
        ],
        allyStarts: [[0, 6], [1, 6], [0, 4], [1, 4], [0, 3]],
        enemies: [
          { id: 'tanuki', x: 6, y: 0 },
          { id: 'tanuki', x: 6, y: 4 },
          { id: 'seaeagle', x: 5, y: 2 },
        ],
        intro: [
          { who: 'Tanuki Trickster', text: 'Hee hee! You cannot catch us in the bamboo!' },
          { who: 'You', text: 'Give back that snow monkey!' },
          { who: 'Tanuki Trickster', text: 'Ha! Our eagle friend sits on the hill. Good luck!', replies: ['Hills work for us too!', 'Team, go!'] },
        ],
        outro: [
          { who: 'Momo', text: 'Ooh ooh! Thank you! I am Momo, a Japanese macaque.' },
          { who: 'Momo', text: 'I am quick and sneaky, like a ninja. Can I join you?', replies: ['Yes! Welcome, Momo!', 'Ninja monkey? Yes!'] },
        ],
        reward: { gold: 70 },
        recruit: 'macaque',
      },
    },
    {
      id: 'falls', name: 'Misty Falls', kind: 'battle', x: 0, y: 0, icon: '🌊', requires: 'bamboo',
      hint: "Kurokiba's scouts guard Misty Falls.",
      battle: {
        id: 'falls', name: 'Misty Falls', theme: 'isles',
        map: [
          '~~~,,~~~',
          '..,,,,..',
          '.f....f.',
          '..^..^..',
          '.f.RR.f.',
          '........',
          '..,..,..',
        ],
        allyStarts: [[3, 6], [4, 6], [2, 5], [5, 5], [1, 6]],
        enemies: [
          { id: 'tanuki', x: 1, y: 1 },
          { id: 'seaeagle', x: 2, y: 3 },
          { id: 'seaeagle', x: 5, y: 3 },
          { id: 'boar', x: 6, y: 1 },
        ],
        intro: [
          { who: 'Tanuki Trickster', text: 'Nobody gets past the falls! The general said so!' },
          { who: 'You', text: 'Then we will go through you!' },
        ],
        outro: [
          { who: 'Hana', text: '(A sika deer steps out of the mist and bows her head.)' },
          { who: 'Hana', text: 'Thank you for chasing them off. I am Hana. I can heal your team!', replies: ['Welcome, Hana!', 'A healer! Yes!'] },
        ],
        reward: { gold: 90 },
        recruit: 'deer',
      },
    },
    {
      id: 'fortress', name: 'Shadow Fortress', kind: 'battle', x: 0, y: 0, icon: '🏯', requires: 'falls',
      hint: 'Climb to the Shadow Fortress and face General Kurokiba!',
      battle: {
        id: 'fortress', name: 'Shadow Fortress', theme: 'isles',
        map: [
          'RR.^^.RR',
          'R..^^..R',
          '..f..f..',
          '.T....T.',
          '..f..f..',
          '........',
          ',,....,,',
        ],
        allyStarts: [[3, 6], [4, 6], [2, 5], [5, 5], [3, 5]],
        enemies: [
          { id: 'kurokiba', x: 3, y: 1 },
          { id: 'seaeagle', x: 4, y: 0 },
          { id: 'tanuki', x: 1, y: 2 },
          { id: 'tanuki', x: 6, y: 2 },
          { id: 'boar', x: 2, y: 3 },
        ],
        intro: [
          { who: 'General Kurokiba', text: 'So you are the little hero from Ironhold. I am General Kurokiba.' },
          { who: 'General Kurokiba', text: 'My fortress sits high on the mountain. You must climb to reach me!', replies: ['We are smart climbers!', 'Here we come!'] },
          { who: 'General Kurokiba', text: 'Tricksters! Scouts! Stop them!' },
        ],
        outro: [
          { who: 'General Kurokiba', text: 'Grr... You are smart AND brave. Vexmar was wrong about you.' },
          { who: 'Headwoman Aiko', text: 'The Hidden Isles are free! The cherry trees will bloom for you, hero!', replies: ['We did it!', 'Thank you, Aiko!'] },
          { who: 'Captain Suzu', text: 'Next stop, the sunny lands of Aurelia. That journey is coming soon!' },
        ],
        reward: { gold: 140 },
      },
    },
  ],
};
