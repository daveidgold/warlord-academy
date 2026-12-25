/**
 * Calls `tap` for a quick one-finger tap (or click) on `el`. A drag that went further than
 * `slop` pixels, even if it came back, never counts, and neither does any part of a gesture
 * that had two or more fingers down (a pinch or a two-finger turn of the camera).
 */
export function onTap(el: HTMLElement, tap: (ev: PointerEvent) => void, slop = 8) {
  const live = new Set<number>();
  let first: { id: number; x: number; y: number; drag: boolean } | null = null;
  const far = (ev: PointerEvent, f: { x: number; y: number }) => Math.hypot(ev.clientX - f.x, ev.clientY - f.y) > slop;
  el.addEventListener('pointerdown', (ev) => {
    live.add(ev.pointerId);
    // a second finger turns the whole gesture into a camera move
    first = live.size === 1 ? { id: ev.pointerId, x: ev.clientX, y: ev.clientY, drag: false } : null;
    // keep getting this finger's events even if it slides off the canvas, so it is never stuck "down"
    try { el.setPointerCapture?.(ev.pointerId); } catch { /* not a live pointer (synthetic event) */ }
  });
  el.addEventListener('pointermove', (ev) => {
    if (first && ev.pointerId === first.id && far(ev, first)) first.drag = true;
  });
  el.addEventListener('pointerup', (ev) => {
    live.delete(ev.pointerId);
    const f = first;
    if (!f || f.id !== ev.pointerId) return;
    first = null;
    if (!f.drag && !far(ev, f)) tap(ev);
  });
  el.addEventListener('pointercancel', (ev) => { live.delete(ev.pointerId); first = null; });
  el.addEventListener('lostpointercapture', (ev) => { live.delete(ev.pointerId); });
}
