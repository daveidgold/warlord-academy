import './style.css';
import { titleScreen } from './scenes/screens';
import { loadClips, unlockAudio } from './voice/clips';

void loadClips();
// Browsers only allow sound after a tap or key press.
for (const ev of ['pointerdown', 'keydown'] as const) addEventListener(ev, unlockAudio, { capture: true });

titleScreen();
