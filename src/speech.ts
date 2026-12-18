/**
 * Read text aloud. Lines play from recorded neural-voice clips when they exist (src/voice),
 * and fall back to the browser's built-in voices for anything not recorded.
 */
import { settings } from './settings';
import { clipsReady, planSentence, playSteps, sentences, Step, stopClips } from './voice/clips';
import type { VoiceName } from './voice/voices';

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
  /** Recorded voice for this character (src/voice/voices.ts). Defaults to the narrator. */
  clip?: VoiceName;
}

/** Calm, slow storyteller voice for questions. */
export const NARRATOR: VoiceProfile = { pitch: 1.0, rate: 0.8, tone: 'soft', clip: 'narrator' };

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

/** Device voices sound robotic when bent far from their natural pitch, so keep it close. */
const gentle = (pitch: number) => Math.min(1.25, Math.max(0.8, pitch));

function utterance(text: string, profile: VoiceProfile, voice: SpeechSynthesisVoice | undefined): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(text);
  u.rate = profile.rate;
  u.pitch = gentle(profile.pitch);
  u.volume = 0.9;
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  return u;
}

/** True when lines can be read some way: recorded clips or device voices. */
export const canSpeakAny = () => canSpeak() || clipsReady();

export function speak(parts: string[], profile: VoiceProfile = NARRATOR): void {
  // One sentence at a time gives natural pauses instead of a run-on robot voice.
  const lines = parts.flatMap((p) => sentences(speakable(p)));
  if (!lines.length) return;
  stopSpeaking();
  const voice = canSpeak() ? pickVoice(profile.tone) : undefined;
  if (settings().voiceMode !== 'device' && clipsReady()) {
    const clip = profile.clip ?? 'narrator';
    const steps: Step[] = lines.map((t) => {
      const keys = planSentence(clip, t);
      return keys ? { clips: keys, text: t } : { device: t };
    });
    void playSteps(steps, (text) => new Promise<void>((done) => {
      if (!canSpeak()) return done();
      const u = utterance(text, profile, voice);
      const t = setTimeout(done, 400 + text.length * 120);
      u.onend = u.onerror = () => { clearTimeout(t); done(); };
      window.speechSynthesis.speak(u);
    }));
    return;
  }
  if (!canSpeak()) return;
  for (const t of lines) window.speechSynthesis.speak(utterance(t, profile, voice));
}

export function stopSpeaking(): void {
  stopClips();
  if (canSpeak()) window.speechSynthesis.cancel();
}

// Some browsers load voices late; touching the list starts that early.
if (canSpeak()) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
}
