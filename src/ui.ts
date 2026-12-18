import type { Line } from './data/world';
import { characterFor } from './data/characters';
import { reducedMotion, settings, setSetting } from './settings';
import { canSpeakAny, speak, stopSpeaking } from './speech';
import { CAST, CAST_SPRITE, heroPortrait, personPortrait } from './art/portraits';
import { spriteSvg } from './art/sprites';

type Attrs = Record<string, string | number | boolean | ((e: Event) => void)>;

/** Tiny DOM builder: h('div', { class: 'x', onclick: fn }, 'text', child). */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: (Node | string | null | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (v === false) continue;
    else if (k === 'html') el.innerHTML = String(v); // only for SVG we generate in code
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of children) if (c) el.append(c);
  return el;
}

export const root = () => document.getElementById('app')!;

export function mount(...nodes: Node[]): void {
  root().replaceChildren(...nodes);
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

let heroName = 'You';
/** The player's name, shown on their own lines. */
export const setHeroName = (n: string) => { heroName = n || 'You'; };
/** The hero's current job, so the hero's dialogue portrait wears the right outfit. */
let heroLook = { job: 'squire', grown: false };
export const setHeroLook = (job: string, grown = false) => { heroLook = { job, grown }; };

/** Drawn portrait markup for a speaker, or '' to fall back to their emoji. */
function speakerArt(who: string): string {
  if (settings().graphics === 'simple') return '';
  const zoom = (svg: string) => svg.replace('viewBox="0 0 200 220"', 'viewBox="26 0 152 172"'); // frame the face
  if (who === 'You' || who === 'hero') return zoom(heroPortrait(heroLook.job, heroLook.grown));
  const person = CAST[who];
  if (person) return zoom(personPortrait(`cast-${who.replace(/\W/g, '')}`, person));
  const sprite = CAST_SPRITE[who];
  return sprite ? spriteSvg(sprite) : '';
}

/**
 * Story dialogue: speaker portrait, typewriter text, optional voice,
 * and reply buttons. Resolves when the player has read every line.
 */
export function dialogue(input: Line[], host: HTMLElement = root()): Promise<void> {
  return new Promise((resolve) => {
    const lines = input.slice();
    let i = 0;
    let typing: ReturnType<typeof setInterval> | null = null;
    let full = '';
    const face = h('div', { class: 'portrait' });
    const who = h('div', { class: 'who' });
    const role = h('div', { class: 'role' });
    const text = h('div', { class: 'text', 'aria-live': 'polite' });
    const replies = h('div', { class: 'replies' });
    const hint = h('div', { class: 'hint' }, 'tap to continue ▸');
    const voiceBtn = canSpeakAny()
      ? h('button', { class: 'small voice-toggle', 'aria-label': 'Character voices on or off', onclick: (e: Event) => {
          e.stopPropagation();
          setSetting('voiceDialogue', !settings().voiceDialogue);
          voiceBtn!.textContent = settings().voiceDialogue ? '🗣️ Voices on' : '🔈 Voices off';
          if (settings().voiceDialogue) say(); else stopSpeaking();
        } }, settings().voiceDialogue ? '🗣️ Voices on' : '🔈 Voices off')
      : null;
    const box = h('div', { class: 'dialogue', role: 'dialog', tabindex: 0 },
      face, h('div', { class: 'body' }, h('div', { class: 'name-row' }, who, role, voiceBtn), text, replies, hint));

    const say = () => {
      if (settings().voiceDialogue) speak([lines[i].text], characterFor(lines[i].who).voice);
    };
    const finishTyping = () => {
      if (typing) clearInterval(typing);
      typing = null;
      text.textContent = full;
      const r = lines[i].replies;
      if (r?.length) {
        hint.hidden = true;
        replies.replaceChildren(...r.map((t) => h('button', { class: 'reply', onclick: (e: Event) => {
          e.stopPropagation();
          lines.splice(i + 1, 0, { who: 'You', text: t });
          replies.replaceChildren();
          next();
        } }, t)));
        (replies.firstChild as HTMLButtonElement).focus();
      } else hint.hidden = false;
    };
    const show = () => {
      const line = lines[i];
      const c = characterFor(line.who);
      const art = speakerArt(line.who);
      if (art) face.innerHTML = art; else face.textContent = c.portrait;
      face.classList.toggle('art', !!art);
      face.style.setProperty('--c', c.color);
      face.classList.remove('talk');
      void face.offsetWidth; // restart the bounce animation
      face.classList.add('talk');
      who.textContent = line.who === 'You' ? heroName : line.who;
      who.style.color = c.color;
      role.textContent = c.title ?? '';
      box.classList.toggle('hero', line.who === 'You');
      replies.replaceChildren();
      hint.hidden = true;
      full = line.text;
      text.textContent = '';
      let n = 0;
      if (reducedMotion()) return finishTyping();
      typing = setInterval(() => {
        n += 1;
        text.textContent = full.slice(0, n);
        if (n >= full.length) finishTyping();
      }, 28);
      say();
    };
    const next = () => {
      if (typing) return finishTyping();
      if (lines[i].replies?.length && replies.childElementCount) return; // must pick a reply
      i++;
      if (i >= lines.length) {
        stopSpeaking();
        box.remove();
        document.removeEventListener('keydown', onKey);
        resolve();
      } else show();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if ((e.target as HTMLElement).classList?.contains('reply')) return;
        e.preventDefault();
        next();
      }
    };
    box.addEventListener('click', next);
    document.addEventListener('keydown', onKey);
    host.append(box);
    show();
    box.focus();
  });
}

export function modal(...content: Node[]): { el: HTMLElement; close: () => void } {
  const card = h('div', { class: 'modal-card' }, ...content);
  const el = h('div', { class: 'modal' }, card);
  root().append(el);
  return { el: card, close: () => el.remove() };
}

/** Victory confetti made of emoji. */
export function confetti(n = 40): void {
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bits = ['🎉', '⭐', '✨', '🪙', '🎊', '💎'];
  for (let i = 0; i < n; i++) {
    const el = h('span', { class: 'confetti' }, bits[i % bits.length]);
    el.style.left = `${Math.random() * 100}vw`;
    el.style.animationDuration = `${1.8 + Math.random() * 1.6}s`;
    el.style.animationDelay = `${Math.random() * 0.6}s`;
    document.body.append(el);
    setTimeout(() => el.remove(), 4200);
  }
}
