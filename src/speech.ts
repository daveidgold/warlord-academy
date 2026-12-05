/** Read text aloud with the browser's built-in voice (no AI, works offline on most devices). */

/** Turn math symbols into words so the voice reads them naturally. */
export function speakable(text: string): string {
  return text
    .replace(/= \?/g, 'equals what?')
    .replace(/−/g, ' minus ')
    .replace(/×/g, ' times ')
    .replace(/÷/g, ' divided by ')
    .replace(/\+/g, ' plus ')
    .replace(/_{2,}/g, ' blank ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(parts: string[]): void {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  for (const p of parts) {
    const u = new SpeechSynthesisUtterance(speakable(p));
    u.rate = 0.9;
    u.pitch = 1.05;
    const voice = synth.getVoices().find((v) => v.lang.startsWith('en') && v.localService);
    if (voice) u.voice = voice;
    synth.speak(u);
  }
}

export function stopSpeaking(): void {
  if (canSpeak()) window.speechSynthesis.cancel();
}
