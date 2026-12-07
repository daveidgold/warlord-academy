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
  theme?: 'isles' | 'aurelia' | 'olympos';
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
          { who: 'Captain Suzu', text: 'Next stop, the sunny land of Aurelia! Come to my ship when you are ready.' },
        ],
        reward: { gold: 140 },
      },
    },
  ],
};

/** Beating this battle for the first time plays the ending. */
export const FINAL_BATTLE = 'citadel';

/** Bosses that come back stronger. When the first form is knocked out it becomes the next one. */
export const PHASES: Record<string, { next: string; lines: Line[]; summon: { id: string; x: number; y: number }[] }> = {
  vexmar: {
    next: 'vexmar2',
    lines: [
      { who: 'Warlord Vexmar', text: 'Enough! You think you have won? Now you will see my true strength!' },
      { who: 'Vexmar Unleashed', text: 'RAAAWR! Jackals, to me!' },
      { who: 'Headmaster Oriel', text: 'Stay calm and keep thinking! Every right answer makes you stronger.', replies: ['We can do this!', 'Team, together!'] },
    ],
    summon: [{ id: 'jackal', x: 2, y: 1 }, { id: 'jackal', x: 5, y: 1 }],
  },
};

// ===================== Aurelia (Roman) =====================

export const FORUM_TALK: Line[] = [
  { who: 'Senator Livia', text: 'Salve! That means hello in Latin. Welcome to the Aurelia Forum, young hero.' },
  { who: 'Senator Livia', text: "Vexmar sent Legate Taurox here. His soldiers took our aqueduct, so the city has no fresh water!" },
  { who: 'Senator Livia', text: 'Scorpion archers shoot from far away. Hide behind the stone columns!', replies: ['We will fix it!', 'Columns, got it!'] },
];

export const AURELIA_ARRIVAL: Line[] = [
  { who: 'Captain Suzu', text: 'Welcome to Aurelia! Look at those long, straight stone roads.' },
  { who: 'Captain Suzu', text: 'The people here built roads, bridges and huge buildings, like the Romans long ago.' },
  { who: 'Captain Suzu', text: 'Go see Senator Livia at the Forum. She will know what to do.', replies: ['Thanks, Captain!', "Let's go!"] },
];

export const AURELIA: Country = {
  id: 'aurelia',
  name: 'Aurelia',
  theme: 'Roman roads, legions and great stone buildings',
  places: [
    { id: 'villa', name: 'Hilltop Villa', kind: 'home', x: 0, y: 0, icon: '🏛️' },
    { id: 'forum', name: 'Aurelia Forum', kind: 'town', x: 0, y: 0, icon: '🏘️', talk: FORUM_TALK, hint: 'Talk to Senator Livia at the Forum.' },
    {
      id: 'aqueduct', name: 'Great Aqueduct', kind: 'battle', x: 0, y: 0, icon: '🌉', requires: 'forum',
      hint: 'Legion Rats took the Great Aqueduct. Win it back!',
      battle: {
        id: 'aqueduct', name: 'Great Aqueduct', theme: 'aurelia',
        map: [
          '..RR..RR',
          '........',
          '.f..^^.f',
          '..,,,,..',
          '.f....f.',
          '..T..T..',
          '........',
        ],
        allyStarts: [[2, 6], [3, 6], [4, 6], [5, 6], [1, 6]],
        enemies: [
          { id: 'legionrat', x: 2, y: 1 },
          { id: 'legionrat', x: 5, y: 1 },
          { id: 'scorpion', x: 4, y: 2 },
        ],
        intro: [
          { who: 'Legion Rat', text: 'Squeak! This aqueduct belongs to Legate Taurox now!' },
          { who: 'You', text: 'The city needs that water. Step aside!' },
          { who: 'Legion Rat', text: 'Our scorpion is up on the hill. Try and catch us!', replies: ['Hide behind columns!', 'Team, go!'] },
        ],
        outro: [
          { who: 'Pepper', text: '(A porcupine pokes out from behind a column.) Phew! Those rats were so rude.' },
          { who: 'Pepper', text: 'I am Pepper, a crested porcupine. My quills are great for guarding. Can I join?', replies: ['Welcome, Pepper!', 'Spiky friend, yes!'] },
        ],
        reward: { gold: 110 },
        recruit: 'porcupine',
      },
    },
    {
      id: 'camp', name: 'Legion Camp', kind: 'battle', x: 0, y: 0, icon: '⛺', requires: 'aqueduct',
      hint: "Taurox's soldiers are camped by the road. Clear them out!",
      battle: {
        id: 'camp', name: 'Legion Camp', theme: 'aurelia',
        map: [
          'f.f..f.f',
          '........',
          '.RR..RR.',
          '...^^...',
          '.f....f.',
          '........',
          '..T..T..',
        ],
        allyStarts: [[0, 5], [1, 5], [0, 6], [1, 6], [0, 4]],
        enemies: [
          { id: 'legionrat', x: 6, y: 1 },
          { id: 'legionrat', x: 3, y: 0 },
          { id: 'scorpion', x: 3, y: 3 },
          { id: 'scorpion', x: 7, y: 1 },
          { id: 'boar', x: 5, y: 4 },
        ],
        intro: [
          { who: 'Legion Rat', text: 'Halt! Nobody walks this road without paying Taurox!' },
          { who: 'You', text: 'Roads are for everyone!' },
        ],
        outro: [
          { who: 'Rocco', text: '(An ibex hops down from the rocks.) Ha! You chased them all away!' },
          { who: 'Rocco', text: 'I am Rocco, an Alpine ibex. I can climb anything and charge hard. Let me help!', replies: ['Welcome, Rocco!', 'Charge!'] },
        ],
        reward: { gold: 130 },
        recruit: 'ibex',
      },
    },
    {
      id: 'arena', name: 'The Grand Arena', kind: 'battle', x: 0, y: 0, icon: '🏟️', requires: 'camp',
      hint: 'Face Legate Taurox in the Grand Arena!',
      battle: {
        id: 'arena', name: 'The Grand Arena', theme: 'aurelia',
        map: [
          'RR....RR',
          'R.f..f.R',
          '........',
          '...^^...',
          '........',
          'R.f..f.R',
          'RR....RR',
        ],
        allyStarts: [[2, 6], [3, 6], [4, 6], [5, 6], [3, 5]],
        enemies: [
          { id: 'taurox', x: 3, y: 1 },
          { id: 'legionrat', x: 1, y: 1 },
          { id: 'legionrat', x: 6, y: 1 },
          { id: 'scorpion', x: 4, y: 0 },
          { id: 'boar', x: 2, y: 2 },
        ],
        intro: [
          { who: 'Legate Taurox', text: 'MOOO-HA-HA! Welcome to my arena, little hero.' },
          { who: 'Legate Taurox', text: 'Thousands of people once came to arenas like this to watch. Today they will watch you lose!', replies: ['Not today!', 'We are a team!'] },
        ],
        outro: [
          { who: 'Legate Taurox', text: 'Moo... You fight with your brain, not just your muscles. Vexmar will not like this.' },
          { who: 'Senator Livia', text: 'Aurelia is free! The water flows again. Gratias, hero! That means thank you.', replies: ['We did it!', 'Gratias, Livia!'] },
          { who: 'Captain Suzu', text: 'Vexmar is hiding in Olympos, the land of old Greek stories. My ship is ready!' },
        ],
        reward: { gold: 170 },
      },
    },
  ],
};

// ===================== Olympos (Greek) =====================

export const AGORA_TALK: Line[] = [
  { who: 'Elder Theon', text: 'Welcome to the Agora! This is where people meet, shop and share ideas.' },
  { who: 'Elder Theon', text: 'Vexmar has built a Storm Citadel high on the mountain. His general, Leonix, guards the Acropolis.' },
  { who: 'Elder Theon', text: 'Win your battles one by one. Then you can climb to the citadel and face Vexmar!', replies: ['We are ready!', 'One step at a time.'] },
];

export const OLYMPOS_ARRIVAL: Line[] = [
  { who: 'Captain Suzu', text: 'Olympos! See that tall mountain? The ancient Greeks told stories about gods living on a mountain like that.' },
  { who: 'Captain Suzu', text: 'Dark clouds sit on top. That must be where Vexmar hides.' },
  { who: 'Captain Suzu', text: 'Go to the Agora first. Elder Theon will help you.', replies: ['Thanks, Captain!', 'Vexmar, here we come!'] },
];

export const OLYMPOS: Country = {
  id: 'olympos',
  name: 'Olympos',
  theme: 'Greek temples, olive groves and old stories',
  places: [
    { id: 'temple', name: 'Owl Temple', kind: 'home', x: 0, y: 0, icon: '🏛️' },
    { id: 'agora', name: 'The Agora', kind: 'town', x: 0, y: 0, icon: '🏘️', talk: AGORA_TALK, hint: 'Talk to Elder Theon in the Agora.' },
    {
      id: 'olive', name: 'Olive Grove', kind: 'battle', x: 0, y: 0, icon: '🫒', requires: 'agora',
      hint: 'Vipers are hiding in the Olive Grove. Chase them out!',
      battle: {
        id: 'olive', name: 'Olive Grove', theme: 'olympos',
        map: [
          '.f..f..f',
          '..f...f.',
          'f...^...',
          '..f...f.',
          '.f..,,..',
          '....,,.f',
          '..f.....',
        ],
        allyStarts: [[0, 6], [1, 6], [0, 5], [1, 5], [3, 6]],
        enemies: [
          { id: 'viper', x: 6, y: 0 },
          { id: 'jackal', x: 5, y: 2 },
          { id: 'jackal', x: 7, y: 4 },
        ],
        intro: [
          { who: 'Viper Hoplite', text: 'Ssss... These olive trees belong to General Leonix now.' },
          { who: 'You', text: 'They belong to the farmers! Let them go!' },
        ],
        outro: [
          { who: 'Glaux', text: '(A little owl flutters down from an olive branch.) Hoo! You were so brave.' },
          { who: 'Glaux', text: 'I am Glaux, a little owl. I can see far and strike from the sky. May I join you?', replies: ['Welcome, Glaux!', 'An owl friend!'] },
        ],
        reward: { gold: 150 },
        recruit: 'owl',
      },
    },
    {
      id: 'theatre', name: 'Hillside Theatre', kind: 'battle', x: 0, y: 0, icon: '🎭', requires: 'olive',
      hint: "Leonix's soldiers took over the Hillside Theatre.",
      battle: {
        id: 'theatre', name: 'Hillside Theatre', theme: 'olympos',
        map: [
          '.^^^^^^.',
          '..^..^..',
          '.f....f.',
          '........',
          '..R..R..',
          '........',
          '..,..,..',
        ],
        allyStarts: [[0, 6], [1, 6], [3, 6], [4, 6], [6, 6]],
        enemies: [
          { id: 'viper', x: 2, y: 1 },
          { id: 'raven', x: 4, y: 0 },
          { id: 'raven', x: 1, y: 0 },
          { id: 'jackal', x: 6, y: 2 },
          { id: 'jackal', x: 5, y: 3 },
        ],
        intro: [
          { who: 'Viper Hoplite', text: 'Welcome to the show! Our ravens sit on the high steps. You cannot reach them!' },
          { who: 'You', text: 'Then we will climb!', replies: ['Hills help us too!', 'Up we go!'] },
        ],
        outro: [
          { who: 'Pebble', text: '(A tortoise slowly walks out from under the stage.) Is... it... over?' },
          { who: 'Pebble', text: 'I am Pebble. I am slow, but my shell is tough and I can heal friends. Can I come?', replies: ['Welcome, Pebble!', 'Take your time!'] },
        ],
        reward: { gold: 170 },
        recruit: 'tortoise',
      },
    },
    {
      id: 'acropolis', name: 'The Acropolis', kind: 'battle', x: 0, y: 0, icon: '🏛️', requires: 'theatre',
      hint: 'Climb the Acropolis and face General Leonix!',
      battle: {
        id: 'acropolis', name: 'The Acropolis', theme: 'olympos',
        map: [
          'R.^^^^.R',
          '..^^^^..',
          '.f....f.',
          '...RR...',
          '.f....f.',
          '........',
          'T......T',
        ],
        allyStarts: [[2, 6], [3, 6], [4, 6], [5, 6], [3, 5]],
        enemies: [
          { id: 'leonix', x: 3, y: 1 },
          { id: 'viper', x: 1, y: 1 },
          { id: 'viper', x: 6, y: 1 },
          { id: 'raven', x: 2, y: 0 },
          { id: 'jackal', x: 4, y: 2 },
        ],
        intro: [
          { who: 'General Leonix', text: 'ROAR! I am General Leonix, the last general of Vexmar.' },
          { who: 'General Leonix', text: 'Nobody gets past me to the Storm Citadel!', replies: ['We will!', 'Team, together!'] },
        ],
        outro: [
          { who: 'General Leonix', text: 'Grr... You are strong. Go then. Vexmar waits at the top of the mountain.' },
          { who: 'Elder Theon', text: 'The path to the Storm Citadel is open! Rest, get ready, then climb.', replies: ["Let's finish this!", 'We will be ready.'] },
        ],
        reward: { gold: 200 },
      },
    },
    {
      id: 'citadel', name: 'Storm Citadel', kind: 'battle', x: 0, y: 0, icon: '⛈️', requires: 'acropolis',
      hint: 'The final battle! Climb to the Storm Citadel and face Warlord Vexmar.',
      battle: {
        id: 'citadel', name: 'Storm Citadel', theme: 'olympos',
        map: [
          'RR.^^.RR',
          'R..^^..R',
          '.f.,,.f.',
          '...,,...',
          '.f....f.',
          '........',
          'R......R',
        ],
        allyStarts: [[2, 6], [3, 6], [4, 6], [5, 6], [1, 6]],
        enemies: [
          { id: 'vexmar', x: 3, y: 1 },
          { id: 'jackal', x: 0, y: 2 },
          { id: 'jackal', x: 7, y: 2 },
          { id: 'raven', x: 4, y: 0 },
        ],
        intro: [
          { who: 'Warlord Vexmar', text: 'So. The little student from the Academy has come all this way.' },
          { who: 'Warlord Vexmar', text: 'You beat my captains and my generals. But I am Vexmar! I am the strongest of all!' },
          { who: 'You', text: 'Strong is good. But smart and kind is better!', replies: ['Ready, team!', 'For all the lands!'] },
        ],
        outro: [
          { who: 'Warlord Vexmar', text: 'No... How? I had the biggest army in the world!' },
          { who: 'You', text: 'You had an army. We had a team. And we never stopped learning.' },
          { who: 'Warlord Vexmar', text: 'Hmph... Maybe... I could learn a thing or two as well.' },
        ],
        reward: { gold: 300 },
      },
    },
  ],
};

export const ENDING: Line[] = [
  { who: 'Headmaster Oriel', text: 'You did it. All four lands are free, and Vexmar has put down his sword.' },
  { who: 'Headmaster Oriel', text: 'Do you remember your first day? You were a small student who had never been in a battle.' },
  { who: 'Headmaster Oriel', text: 'Every question you answered made you a little smarter. Every battle made you a little braver.', replies: ['I learned a lot!', 'My team helped me!'] },
  { who: 'Headmaster Oriel', text: 'Look at you now. You are not a student anymore. You are a true Academy hero.' },
  { who: 'Headmaster Oriel', text: 'But the world is big, and new adventures are waiting. Rest well, hero. Your next chapter begins soon.' },
];
