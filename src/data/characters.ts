import type { VoiceProfile } from '../speech';

export interface Character {
  portrait: string;
  color: string;
  voice: VoiceProfile;
  title?: string;
}

/** Everyone who talks in story scenes: face, name color and voice. */
export const CHARACTERS: Record<string, Character> = {
  'Headmaster Oriel': { portrait: '🧓', color: '#c9a2ff', title: 'Academy leader', voice: { pitch: 0.85, rate: 0.85, tone: 'low' } },
  'Elder Maren': { portrait: '👵', color: '#8fd18f', title: 'Village elder', voice: { pitch: 1.05, rate: 0.85, tone: 'soft' } },
  'Raider Wolf': { portrait: '🐺', color: '#ef7b7b', title: "Vexmar's soldier", voice: { pitch: 0.55, rate: 1.0, tone: 'low' } },
  'Captain Iron Fang': { portrait: '🐺', color: '#ff5252', title: "Vexmar's captain", voice: { pitch: 0.4, rate: 0.85, tone: 'low' } },
  'Brown Bear': { portrait: '🐻', color: '#d2a06d', title: 'Bramble', voice: { pitch: 0.5, rate: 0.85, tone: 'low' } },
  You: { portrait: '🧒', color: '#7cc4ff', title: 'Academy student', voice: { pitch: 1.2, rate: 0.95, tone: 'bright' } },
};

export const characterFor = (who: string): Character =>
  CHARACTERS[who] ?? { portrait: '🙂', color: '#f2c14e', voice: { pitch: 1, rate: 0.9, tone: 'soft' } };

CHARACTERS['Pip the Red Squirrel'] = { portrait: '🐿️', color: '#ff9b5e', title: 'Forest friend', voice: { pitch: 1.5, rate: 1.05, tone: 'bright' } };
CHARACTERS['Tobin the Trader'] = { portrait: '🧔', color: '#e8c36a', title: 'Merchant', voice: { pitch: 0.95, rate: 0.95, tone: 'low' } };
CHARACTERS['Study Stone'] = { portrait: '🗿', color: '#6fb6ff', title: 'Ancient stone', voice: { pitch: 0.7, rate: 0.8, tone: 'low' } };
CHARACTERS['Signpost'] = { portrait: '🪧', color: '#d2b48c', title: '', voice: { pitch: 1, rate: 0.9, tone: 'soft' } };
