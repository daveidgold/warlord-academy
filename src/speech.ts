/** Read text aloud with the browser's built-in voices (no AI, works offline on most devices). */
import { settings } from './settings';

/** Turn math symbols into words so the voice reads them naturally. */
export function speakable(text: string): string {
  return text
    .replace(/= \?/g, 'equals what?')
    .replace(/−/g, ' minus ')
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/\+/g, ' plus ')
    .replace(/_{2,}/g, ' blank ')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export interface VoiceProfile {
  pitch: number;
  rate: number;
  /** Which kind of voice suits the character. */
  tone: 'soft' | 'low' | 'bright';
}

/** Calm, slow storyteller voice for questions. */
export const NARRATOR: VoiceProfile = { pitch: 1.0, rate: 0.8, tone: 'soft' };

// Voices that sound warm and natural on common devices, best first.
const SOFT = ['Natural', 'Neural', 'Premium', 'Enhanced', 'Samantha', 'Ava', 'Allison', 'Susan', 'Serena', 'Moira',
  'Karen', 'Tessa', 'Aria', 'Jenny', 'Libby', 'Sonia', 'Google UK English Female', 'Google US English', 'Zira'];
const LOW = ['Natural', 'Neural', 'Premium', 'Enhanced', 'Daniel', 'Arthur', 'Oliver', 'Aaron', 'Tom', 'Rishi', 'Guy',
  'Ryan', 'Google UK English Male', 'Alex', 'David', 'Fred'];
const BRIGHT = ['Natural', 'Neural', 'Premium', 'Enhanced', 'Ava', 'Samantha', 'Nicky', 'Jenny', 'Google US English', 'Zira'];
// Robotic or joke voices we never pick automatically.
const AVOID = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Good News|Hysterical|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Junior|Ralph|Kathy|Princess/i;

export const englishVoices = (): SpeechSynthesisVoice[] =>
  canSpeak() ? window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en') && !AVOID.test(v.name)) : [];

function rank(voices: SpeechSynthesisVoice[], prefs: string[]): SpeechSynthesisVoice | undefined {
  for (const p of prefs) {
    const v = voices.find((x) => x.name.includes(p));
    if (v) return v;
  }
  return voices[0];
}

export function pickVoice(tone: VoiceProfile['tone']): SpeechSynthesisVoice | undefined {
  const voices = englishVoices();
  const chosen = settings().voiceName;
  if (tone === 'soft' && chosen) {
    const v = voices.find((x) => x.name === chosen);
    if (v) return v;
  }
  return rank(voices, tone === 'low' ? LOW : tone === 'bright' ? BRIGHT : SOFT);
}

export function speak(parts: string[], profile: VoiceProfile = NARRATOR): void {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const voice = pickVoice(profile.tone);
  // One sentence at a time gives natural pauses instead of a run-on robot voice.
  const sentences = parts.flatMap((p) => speakable(p).match(/[^.!?]+[.!?]*/g) ?? [p]).map((t) => t.trim()).filter(Boolean);
  for (const p of sentences) {
    const u = new SpeechSynthesisUtterance(p);
    u.rate = profile.rate;
    u.pitch = profile.pitch;
    u.volume = 0.9;
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    }
    synth.speak(u);
  }
}

export function stopSpeaking(): void {
  if (canSpeak()) window.speechSynthesis.cancel();
}

// Some browsers load voices late; touching the list starts that early.
if (canSpeak()) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
}
