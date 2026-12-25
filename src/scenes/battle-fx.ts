/**
 * Attack effects for the 3D battle view: arrows and spells that leave the attacker's
 * hands and fly along an arc, sword and claw slashes, beams and sky sparks.
 * Everything here works in the units layer's own pixel space, so the camera can move freely.
 */
import { h } from '../ui';

/** A point in the units layer, with the scale of a unit standing there. */
export interface Pt { x: number; y: number; s: number }
export type ShotKind = 'arrow' | 'sting' | 'feather' | 'spark' | 'orb' | 'star';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const ARROW = '<svg viewBox="0 0 60 16" aria-hidden="true"><path d="M2 8 H44" stroke="#2a1c14" stroke-width="5" stroke-linecap="round"/>' +
  '<path d="M2 8 H44" stroke="#c48a4a" stroke-width="2.4" stroke-linecap="round"/>' +
  '<path d="M42 2 L58 8 L42 14 Z" fill="#dfe6ee" stroke="#2a1c14" stroke-width="2" stroke-linejoin="round"/>' +
  '<path d="M2 8 L-2 2 H10 L14 8 L10 14 H-2 Z" fill="#e8483f" stroke="#2a1c14" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const STING = '<svg viewBox="0 0 60 16" aria-hidden="true"><path d="M4 8 Q 30 2 44 8 Q 30 14 4 8 Z" fill="#9bdc3a" stroke="#2a1c14" stroke-width="2"/>' +
  '<path d="M42 3 L58 8 L42 13 Z" fill="#3a2a10" stroke="#2a1c14" stroke-width="1.6"/></svg>';
const FEATHER = '<svg viewBox="0 0 60 16" aria-hidden="true"><path d="M6 8 Q 26 -2 54 8 Q 26 18 6 8 Z" fill="#f4ead8" stroke="#2a1c14" stroke-width="2"/>' +
  '<path d="M4 8 H54" stroke="#7a4a22" stroke-width="1.6"/></svg>';

const STAR = '<svg viewBox="0 0 60 16" aria-hidden="true"><path d="M46 -6 L49 5 L60 8 L49 11 L46 22 L43 11 L32 8 L43 5 Z" fill="#cfd6de" stroke="#2a1c14" stroke-width="2" stroke-linejoin="round"/><circle cx="46" cy="8" r="2.4" fill="#2a1c14"/></svg>';

/** Throw something from `a` to `b` along an arc. `arc` is how high it flies, as a share of the distance. */
export async function shoot(layer: HTMLElement, a: Pt, b: Pt, kind: ShotKind, opts: { arc?: number; peak?: number; ms?: number; element?: string; stick?: boolean; delay?: number } = {}) {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const H = Math.max(opts.peak ?? 0, (opts.arc ?? 0.18) * dist + (opts.arc === 0 ? 0 : 8 * a.s));
  const ms = opts.ms ?? Math.round(Math.min(560, 200 + dist * 0.9));
  const art = kind === 'arrow' ? ARROW : kind === 'sting' ? STING : kind === 'feather' ? FEATHER : kind === 'star' ? STAR : '';
  const el = h('span', { class: `shot shot-${kind}${opts.element ? ' el-' + opts.element : ''}`, html: art });
  if (kind === 'orb' || kind === 'spark') el.append(h('i', {}), h('i', {}), h('i', {}));
  el.append(h('b', { class: 'trail' }));
  const at = (t: number) => {
    const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t - H * 4 * t * (1 - t);
    const ang = Math.atan2(b.y - a.y - H * 4 * (1 - 2 * t), b.x - a.x);
    const s = a.s + (b.s - a.s) * t;
    return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${ang.toFixed(3)}rad) scale(${s.toFixed(3)})`;
  };
  const frames: Keyframe[] = [];
  for (let i = 0; i <= 16; i++) frames.push({ transform: at(i / 16), offset: i / 16 });
  el.style.transform = at(0);
  el.style.opacity = '0';
  layer.append(el);
  if (opts.delay) await wait(opts.delay);
  el.style.opacity = '1';
  const anim = el.animate(frames, { duration: ms, easing: 'linear', fill: 'forwards' });
  await anim.finished.catch(() => undefined);
  if (opts.stick) {
    // the arrow stays stuck in the target for a moment
    el.classList.add('stuck');
    el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 550, fill: 'forwards' })
      .finished.then(() => el.remove(), () => el.remove());
  } else {
    el.remove();
  }
}

/** A weapon swoosh or claw marks over the target. `dir` is 1 when the attacker faces right. */
export function slash(layer: HTMLElement, at: Pt, dir: number, kind: 'blade' | 'claw', big: boolean) {
  const el = h('span', { class: `slash slash-${kind}${big ? ' big' : ''}` });
  if (kind === 'blade') {
    el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M14 78 Q 30 14 92 18 Q 44 30 14 78 Z" fill="#fff"/>' +
      '<path d="M14 78 Q 30 14 92 18" fill="none" stroke="#ffe9a8" stroke-width="3"/></svg>';
    if (big) el.innerHTML += '<svg class="x" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 22 Q 30 86 92 82 Q 44 70 14 22 Z" fill="#fff"/></svg>';
  } else {
    el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' +
      [0, 1, 2].map((k) => `<path d="M${22 + k * 18} 18 Q ${36 + k * 18} 50 ${30 + k * 18} 84" fill="none" stroke="#fff" stroke-width="${big ? 9 : 7}" stroke-linecap="round"/>`).join('') + '</svg>';
  }
  el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%) scale(${at.s * (big ? 1.3 : 1)}) scaleX(${dir < 0 ? -1 : 1})`;
  layer.append(el);
  setTimeout(() => el.remove(), 450);
}

/** A straight beam of light from the caster to the target. */
export async function beam(layer: HTMLElement, a: Pt, b: Pt, element: string) {
  const len = Math.hypot(b.x - a.x, b.y - a.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
  const el = h('span', { class: `beam el-${element}` }, h('i', {}), h('b', {}));
  el.style.width = `${len}px`;
  el.style.setProperty('--bs', String(a.s));
  el.style.transform = `translate(${a.x}px, ${a.y}px) rotate(${ang}rad)`;
  layer.append(el);
  await wait(260);
  setTimeout(() => el.remove(), 320);
}

/** A spark that leaps from the caster's staff up into the sky (before lightning comes down). */
export async function skyward(layer: HTMLElement, a: Pt, element: string) {
  const el = h('span', { class: `shot shot-spark sky el-${element}` }, h('i', {}), h('i', {}), h('i', {}), h('b', { class: 'trail' }));
  layer.append(el);
  const s = a.s * 1.7;
  const from = `translate(${a.x}px, ${a.y}px) translate(-50%, -50%) rotate(-1.5708rad) scale(${s})`;
  const to = `translate(${a.x}px, ${a.y - 900}px) translate(-50%, -50%) rotate(-1.5708rad) scale(${s})`;
  await el.animate([{ transform: from }, { transform: to }], { duration: 300, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).finished.catch(() => undefined);
  el.remove();
}

/** A little puff of dust where an arrow is let go or a foot pushes off. */
export function puff(layer: HTMLElement, at: Pt, cls = '') {
  const el = h('span', { class: `release ${cls}` }, h('i', {}), h('i', {}));
  el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -50%) scale(${at.s})`;
  layer.append(el);
  setTimeout(() => el.remove(), 400);
}

/** A spirit animal rises out of the mist over a spot, then fades. */
export async function spiritRise(layer: HTMLElement, at: Pt, emoji: string, size: number) {
  const el = h('span', { class: 'spirit-rise' }, h('i', {}), h('b', {}, emoji));
  el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -75%) scale(${at.s * size})`;
  layer.append(el);
  await wait(620);
  setTimeout(() => el.remove(), 600);
}
