import type { Line } from './data/world';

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

/** Shows dialogue lines one by one, resolves when the player has read them all. */
export function dialogue(lines: Line[], host: HTMLElement = root()): Promise<void> {
  return new Promise((resolve) => {
    let i = 0;
    const who = h('div', { class: 'who' });
    const text = h('div', { class: 'text' });
    const box = h('div', { class: 'dialogue', role: 'dialog', tabindex: 0 }, who, text,
      h('div', { class: 'hint' }, 'tap to continue ▸'));
    const show = () => {
      who.textContent = lines[i].who;
      text.textContent = lines[i].text;
    };
    const next = () => {
      i++;
      if (i >= lines.length) {
        box.remove();
        document.removeEventListener('keydown', onKey);
        resolve();
      } else show();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        next();
      }
    };
    box.addEventListener('click', next);
    document.addEventListener('keydown', onKey);
    show();
    host.append(box);
    box.focus();
  });
}

export function modal(...content: Node[]): { el: HTMLElement; close: () => void } {
  const card = h('div', { class: 'modal-card' }, ...content);
  const el = h('div', { class: 'modal' }, card);
  root().append(el);
  return { el: card, close: () => el.remove() };
}
