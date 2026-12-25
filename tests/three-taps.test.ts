import { describe, expect, it } from 'vitest';
import { onTap } from '../src/three/taps';

/** A stand-in canvas: plain EventTarget, with pointer events built from plain Events. */
function setup() {
  const el = new EventTarget() as unknown as HTMLElement;
  let taps = 0;
  onTap(el, () => taps++);
  const fire = (type: string, id: number, x: number, y: number) =>
    el.dispatchEvent(Object.assign(new Event(type), { pointerId: id, clientX: x, clientY: y }));
  return { fire, taps: () => taps };
}

describe('3D board taps', () => {
  it('counts a quick tap', () => {
    const t = setup();
    t.fire('pointerdown', 1, 100, 100); t.fire('pointerup', 1, 103, 101);
    expect(t.taps()).toBe(1);
  });

  it('does not count a camera drag, even one that comes back to where it started', () => {
    const t = setup();
    t.fire('pointerdown', 1, 100, 100); t.fire('pointermove', 1, 160, 100); t.fire('pointermove', 1, 101, 100); t.fire('pointerup', 1, 101, 100);
    expect(t.taps()).toBe(0);
  });

  it('never counts a pinch, whichever finger lifts first', () => {
    const t = setup();
    // finger 1 holds still, finger 2 moves, finger 1 lifts first
    t.fire('pointerdown', 1, 100, 100); t.fire('pointerdown', 2, 200, 200);
    t.fire('pointermove', 2, 260, 260); t.fire('pointerup', 1, 100, 100); t.fire('pointerup', 2, 260, 260);
    // finger 2 holds still, finger 1 moves, finger 2 lifts first
    t.fire('pointerdown', 1, 100, 100); t.fire('pointerdown', 2, 200, 200);
    t.fire('pointermove', 1, 40, 40); t.fire('pointerup', 2, 200, 200); t.fire('pointerup', 1, 40, 40);
    expect(t.taps()).toBe(0);
    // and the next ordinary tap still works
    t.fire('pointerdown', 3, 50, 50); t.fire('pointerup', 3, 50, 50);
    expect(t.taps()).toBe(1);
  });

  it('does not count a cancelled touch', () => {
    const t = setup();
    t.fire('pointerdown', 1, 100, 100); t.fire('pointercancel', 1, 100, 100); t.fire('pointerup', 1, 100, 100);
    expect(t.taps()).toBe(0);
  });
});
