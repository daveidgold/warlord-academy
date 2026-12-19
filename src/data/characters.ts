import type { VoiceProfile } from '../speech';

export interface Character {
  portrait: string;
  color: string;
  voice: VoiceProfile;
  title?: string;
}

/** Everyone who talks in story scenes: face, name color and voice. */
export const CHARACTERS: Record<string, Character> = {
  'Headmaster Oriel': { portrait: '🧓', color: '#c9a2ff', title: 'Academy leader', voice: { pitch: 0.85, rate: 0.85, tone: 'low', clip: 'wizard' } },
  'Elder Maren': { portrait: '👵', color: '#8fd18f', title: 'Village elder', voice: { pitch: 1.05, rate: 0.85, tone: 'soft', clip: 'elderWoman' } },
  'Raider Wolf': { portrait: '🐺', color: '#ef7b7b', title: "Vexmar's soldier", voice: { pitch: 0.55, rate: 1.0, tone: 'low', clip: 'wolf' } },
  'Captain Iron Fang': { portrait: '🐺', color: '#ff5252', title: "Vexmar's captain", voice: { pitch: 0.4, rate: 0.85, tone: 'low', clip: 'wolfCaptain' } },
  'Brown Bear': { portrait: '🐻', color: '#d2a06d', title: 'Bramble', voice: { pitch: 0.5, rate: 0.85, tone: 'low', clip: 'bear' } },
  You: { portrait: '🧒', color: '#7cc4ff', title: 'Academy student', voice: { pitch: 1.2, rate: 0.95, tone: 'bright', clip: 'hero' } },
};

export const characterFor = (who: string): Character =>
  CHARACTERS[who] ?? { portrait: '🙂', color: '#f2c14e', voice: { pitch: 1, rate: 0.9, tone: 'soft', clip: 'narrator' } };

CHARACTERS['Pip the Red Squirrel'] = { portrait: '🐿️', color: '#ff9b5e', title: 'Forest friend', voice: { pitch: 1.5, rate: 1.05, tone: 'bright', clip: 'squirrel' } };
CHARACTERS['Tobin the Trader'] = { portrait: '🧔', color: '#e8c36a', title: 'Merchant', voice: { pitch: 0.95, rate: 0.95, tone: 'low', clip: 'trader' } };
CHARACTERS['Study Stone'] = { portrait: '🗿', color: '#6fb6ff', title: 'Ancient stone', voice: { pitch: 0.7, rate: 0.8, tone: 'low', clip: 'stone' } };
CHARACTERS['Signpost'] = { portrait: '🪧', color: '#d2b48c', title: '', voice: { pitch: 1, rate: 0.9, tone: 'soft', clip: 'narrator' } };

CHARACTERS['Captain Suzu'] = { portrait: '🧑‍✈️', color: '#7fd3ff', title: 'Ship captain', voice: { pitch: 1.05, rate: 0.95, tone: 'soft', clip: 'captain' } };
CHARACTERS['Headwoman Aiko'] = { portrait: '👵', color: '#ff9ec7', title: 'Leader of Shiomi Harbor', voice: { pitch: 1.0, rate: 0.85, tone: 'soft', clip: 'headwoman' } };
CHARACTERS['Ume the Mandarin Duck'] = { portrait: '🦆', color: '#ffb347', title: 'Pond friend', voice: { pitch: 1.4, rate: 1.0, tone: 'bright', clip: 'duck' } };
CHARACTERS['Tanuki Trickster'] = { portrait: '🦝', color: '#ef7b7b', title: "Kurokiba's soldier", voice: { pitch: 0.8, rate: 1.05, tone: 'low', clip: 'trickster' } };
CHARACTERS['General Kurokiba'] = { portrait: '🐻', color: '#ff5252', title: "Vexmar's general", voice: { pitch: 0.4, rate: 0.8, tone: 'low', clip: 'generalBear' } };
CHARACTERS['Momo'] = { portrait: '🐒', color: '#ff8a65', title: 'Japanese Macaque', voice: { pitch: 1.4, rate: 1.05, tone: 'bright', clip: 'monkey' } };
CHARACTERS['Hana'] = { portrait: '🦌', color: '#c8a26a', title: 'Sika Deer', voice: { pitch: 1.2, rate: 0.9, tone: 'soft', clip: 'deer' } };
CHARACTERS['Shrine Keeper'] = { portrait: '⛩️', color: '#ff6b6b', title: 'Mountain shrine', voice: { pitch: 0.9, rate: 0.85, tone: 'soft', clip: 'shrine' } };

CHARACTERS['Senator Livia'] = { portrait: '👩‍⚖️', color: '#ffd166', title: 'Leader of the Forum', voice: { pitch: 1.05, rate: 0.9, tone: 'soft', clip: 'senator' } };
CHARACTERS['Fiora the Hoopoe'] = { portrait: '🐦', color: '#ffa94d', title: 'Garden friend', voice: { pitch: 1.5, rate: 1.05, tone: 'bright', clip: 'bird' } };
CHARACTERS['Legion Rat'] = { portrait: '🐀', color: '#ef7b7b', title: "Taurox's soldier", voice: { pitch: 1.1, rate: 1.1, tone: 'low', clip: 'rat' } };
CHARACTERS['Legate Taurox'] = { portrait: '🐂', color: '#ff5252', title: "Vexmar's general", voice: { pitch: 0.4, rate: 0.8, tone: 'low', clip: 'bull' } };
CHARACTERS['Pepper'] = { portrait: '🦔', color: '#c8a26a', title: 'Crested Porcupine', voice: { pitch: 1.3, rate: 1.0, tone: 'bright', clip: 'porcupine' } };
CHARACTERS['Rocco'] = { portrait: '🐐', color: '#d9c7a1', title: 'Alpine Ibex', voice: { pitch: 0.9, rate: 1.0, tone: 'bright', clip: 'ibex' } };
CHARACTERS['Elder Theon'] = { portrait: '👴', color: '#8ecbff', title: 'Elder of the Agora', voice: { pitch: 0.85, rate: 0.85, tone: 'low', clip: 'elderMan' } };
CHARACTERS['Delphi the Dolphin'] = { portrait: '🐬', color: '#6fd3ff', title: 'Sea friend', voice: { pitch: 1.5, rate: 1.05, tone: 'bright', clip: 'dolphin' } };
CHARACTERS['Viper Hoplite'] = { portrait: '🐍', color: '#ef7b7b', title: "Leonix's soldier", voice: { pitch: 0.8, rate: 1.0, tone: 'low', clip: 'snake' } };
CHARACTERS['General Leonix'] = { portrait: '🦁', color: '#ff5252', title: "Vexmar's general", voice: { pitch: 0.4, rate: 0.8, tone: 'low', clip: 'lion' } };
CHARACTERS['Warlord Vexmar'] = { portrait: '🐲', color: '#ff3b3b', title: 'The warlord', voice: { pitch: 0.3, rate: 0.75, tone: 'low', clip: 'warlord' } };
CHARACTERS['Vexmar Unleashed'] = { portrait: '🐉', color: '#ff3b3b', title: 'The warlord, angry', voice: { pitch: 0.25, rate: 0.8, tone: 'low', clip: 'warlordAngry' } };
CHARACTERS['Glaux'] = { portrait: '🦉', color: '#c9a27a', title: 'Little Owl', voice: { pitch: 1.3, rate: 0.95, tone: 'soft', clip: 'owl' } };
CHARACTERS['Pebble'] = { portrait: '🐢', color: '#9ccc65', title: "Hermann's Tortoise", voice: { pitch: 0.8, rate: 0.75, tone: 'soft', clip: 'tortoise' } };
