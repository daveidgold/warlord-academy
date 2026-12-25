import { ANIMALS } from '../data/units';
import { OVERWORLDS, OverworldDef, Poi, findPath as findPathIn, poiAt as poiAtIn, walkable as walkableIn } from '../data/overworld';
import { allPlaces, landOf } from '../data/countries';
import { ITEMS } from '../gear/items';
import { ensureGear } from '../gear/gear';
import { STUDY_GAIN, activeTeam, addTeamMp, getMp, mpMax, teamFull, teamIds } from '../mp';
import { heroEmoji, jobOf, learnable, variantOf } from '../growth';
import { pickFor, recordFor } from '../parent';
import { tutorHooks } from '../tutor';
import { historyQuestion } from '../questions/history';
import { reducedMotion, settings } from '../settings';
import { groundSvg, poiArt, propsFor } from '../art/world';
import { lifeFor } from '../art/life';
import { sfx } from '../sfx';
import { createOverworldView, OverworldView } from '../three/overworld';
import { Save, store } from '../state';
import { dialogue, h, modal, mount, setHeroLook, setHeroName, wait } from '../ui';
import { gearScreen } from './gear';
import { teamScreen } from './team';
import { travelScreen } from './travel';
import { ask } from './question';
import { hud, isOpen, nextHint, visit, worldMapReturn } from './screens';

// Stable pseudo-random per tile, for natural-looking variety.
const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

function tileView(def: OverworldDef, x: number, y: number, fancy = false): HTMLElement {
  if (fancy) return h('div', { class: 'ow-tile' });
  const OVERWORLD = def.map;
  const th = def.theme;
  const c = OVERWORLD[y][x];
  const n = hash(x, y);
  const near = (ch: string) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => OVERWORLD[y + dy]?.[x + dx] === ch);
  let cls = 'ow-grass';
  let deco = '';
  if (c === '=' ) cls = 'ow-path';
  else if (c === '~') cls = 'ow-water';
  else if (c === '#') cls = 'ow-bridge';
  else if (c === 'T') { cls = 'ow-forest'; deco = th.trees[n % th.trees.length]; }
  else if (c === 'f') { cls = 'ow-forest blossom'; deco = th.blossoms[n % th.blossoms.length]; }
  else if (c === 'M') { cls = 'ow-mountain'; deco = th.mountains[n % th.mountains.length]; }
  else if (c === 'h') { cls = 'ow-grass'; deco = th.houses[n % th.houses.length]; }
  else if (c === ',') deco = th.flowers[n % th.flowers.length];
  const el = h('div', { class: `ow-tile ${cls} v${n % 4}` }, deco ? h('span', { class: `ow-deco${c === ',' ? ' small' : ''}` }, deco) : '');
  if (c === '~' || c === '#') {
    const [r, l, d, u] = near('~').map((w, i) => w || OVERWORLD[y + [0, 0, 1, -1][i]]?.[x + [1, -1, 0, 0][i]] === '#');
    if (!u) el.classList.add('shore-top');
    if (!d) el.classList.add('shore-bottom');
    if (!l) el.classList.add('shore-left');
    if (!r) el.classList.add('shore-right');
  }
  return el;
}

const POI_ICON: Record<Poi['kind'], string> = {
  academy: '🏫', elder: '👵', merchant: '🛒', friend: '🐿️', chest: '🧰', stone: '🗿', battle: '⚔️', dock: '⛵',
};

function poiIcon(s: Save, p: Poi): string {
  if (p.id === 'thornwood') return s.cleared.includes('thornwood') ? '🏕️' : '🐺';
  if (p.kind === 'stone' && p.name === 'Scroll Stone') return '📜';
  return p.icon ?? POI_ICON[p.kind];
}

const placeById = (id?: string) => (id ? allPlaces().find((q) => q.id === id) : undefined);

export function overworld(s: Save): void {
  ensureGear(s);
  setHeroName(s.name);
  setHeroLook(jobOf(s, 'hero').id, !!s.flags?.grownUp);
  const def = OVERWORLDS[s.country ?? 'ironhold'] ?? OVERWORLDS.ironhold;
  const OVERWORLD = def.map;
  const POIS = def.pois;
  const land = landOf(def.country);
  const walkable = (x: number, y: number) => walkableIn(def, x, y);
  const poiAt = (x: number, y: number) => poiAtIn(def, x, y);
  const findPath = (a: { x: number; y: number }, b: { x: number; y: number }) => findPathIn(def, a, b);
  // Older saves kept one position for Ironhold only.
  if (s.pos && !s.posBy) s.posBy = { ironhold: s.pos };
  const pos = { ...(s.posBy?.[def.country] ?? def.start) };
  const W = OVERWORLD[0].length, H = OVERWORLD.length;

  const fancy = settings().graphics !== 'simple';
  const world = h('div', { class: `ow-world${fancy ? ' fancy' : ''}`, style: `--cols:${W};--rows:${H}` });
  if (fancy) world.append(h('div', { class: 'ow-ground-wrap', html: groundSvg({ map: OVERWORLD, land: def.country, pois: POIS }) }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = tileView(def, x, y, fancy);
    t.dataset.x = String(x);
    t.dataset.y = String(y);
    world.append(t);
  }
  if (fancy) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = OVERWORLD[y][x];
      const free = !poiAt(x, y) && !(x === def.start.x && y === def.start.y);
      for (const pr of propsFor(def.country, c, x, y, OVERWORLD, free)) {
        world.append(h('div', {
          class: `ow-prop${pr.cls ? ' ' + pr.cls : ''}`,
          style: `--x:${x};--y:${y};--w:${pr.w};--h:${pr.h};--dx:${pr.dx.toFixed(3)};--dy:${pr.dy.toFixed(3)};z-index:${Math.round((y + 1 + pr.dy) * 10)}`,
          html: pr.svg,
        }));
      }
    }
  }
  const place = (el: HTMLElement, x: number, y: number) => {
    el.style.setProperty('--x', String(x));
    el.style.setProperty('--y', String(y));
  };
  for (const p of POIS) {
    const wp = placeById(p.place);
    const locked = wp ? !isOpen(s, wp) : false;
    const done = (p.kind === 'battle' && s.cleared.includes(p.place!)) || (p.kind === 'chest' && !!s.opened?.includes(p.id));
    const art = fancy ? poiArt(def.country, p, { done }) : null;
    const labelText = (p.kind === 'chest' && done ? 'Opened' : p.name) + (locked ? ' 🔒' : done ? ' ✓' : '');
    const el = h('div', { class: `ow-poi k-${p.kind}${art ? ' art' : ''}${locked ? ' locked' : ''}${done ? ' done' : ''}${p.kind === 'battle' && !locked && !done ? ' danger' : ''}` },
      art ? h('span', { class: 'ow-poi-icon', style: `--aw:${art.w};--ah:${art.h}`, html: art.svg }) : h('span', { class: 'ow-poi-icon' }, poiIcon(s, p)),
      fancy ? '' : h('span', { class: 'ow-poi-label' }, labelText));
    if (fancy) {
      const lab = h('div', { class: 'ow-label' + (done ? ' done' : '') }, h('span', {}, labelText));
      place(lab, p.x, p.y);
      world.append(lab);
    }
    place(el, p.x, p.y);
    if (fancy) el.style.zIndex = String((p.y + 1) * 10 + 1);
    world.append(el);
  }
  const team = activeTeam(s);
  const partnerId = team[team.length - 1] ?? s.party[0];
  const partner = h('div', { class: 'ow-actor partner' }, h('span', {}, ANIMALS[partnerId]?.emoji ?? ''));
  const player = h('div', { class: 'ow-actor player' }, h('span', {}, heroEmoji(s)), h('span', { class: 'ow-shadow' }));
  world.append(partner, player);
  const clouds = h('div', { class: 'ow-clouds' });
  const viewport = h('div', { class: 'ow-viewport', tabindex: 0, 'aria-label': 'World map. Use arrow keys or tap to walk.' }, world, clouds);
  if (fancy) {
    const life = lifeFor(def.country, OVERWORLD, reducedMotion());
    world.append(...life.world);
    viewport.append(...life.view);
  }
  // 3D land: drawn behind the map's own tiles, which still handle taps and walking
  let view: OverworldView | null = null;
  /** Back to the flat painted map (the 3D one could not start, or stopped). */
  const flatMap = () => {
    const v = view; view = null;
    try { v?.dispose(); } catch { /* its graphics context is already gone */ }
    viewport.querySelectorAll('canvas.ow3d, .ow3d-labels, .ow3d-sky').forEach((n) => n.remove());
    viewport.classList.remove('three');
  };
  if (fancy && settings().graphics === 'fancy') try {
    view = createOverworldView({
      host: viewport, def, reduced: reducedMotion(), partner: partnerId, lost: flatMap,
      partnerGear: { ...(s.equipment?.[partnerId] ?? {}), job: jobOf(s, partnerId).id, tint: variantOf(s, partnerId)?.filter },
      hero: { ...(s.equipment?.hero ?? {}), job: jobOf(s, 'hero').id },
      places: POIS.map((p) => {
        const wp = placeById(p.place);
        const locked = wp ? !isOpen(s, wp) : false;
        const done = (p.kind === 'battle' && s.cleared.includes(p.place!)) || (p.kind === 'chest' && !!s.opened?.includes(p.id));
        return { poi: p, locked, done, label: (p.kind === 'chest' && done ? 'Opened' : p.name) + (locked ? ' 🔒' : done ? ' ✓' : '') };
      }),
      tile: (x, y) => world.querySelector(`.ow-tile[data-x="${x}"][data-y="${y}"]`),
    });
    if (view) viewport.classList.add('three');
  } catch (err) {
    console.warn('3D map failed to start, using the flat map', err);
    flatMap();
  }
  const toast = h('div', { class: 'ow-toast', hidden: true });

  const mpRow = h('div', { class: 'mp-row' }, ...teamIds(s).map((id) => {
    const emoji = id === 'hero' ? heroEmoji(s) : ANIMALS[id].emoji;
    const pct = (100 * getMp(s, id)) / mpMax(s, id);
    return h('span', { class: 'mp-chip', title: 'MP' }, emoji,
      h('span', { class: 'mp-mini' }, h('span', { style: `width:${pct}%` })),
      `${getMp(s, id)}`);
  }));

  const ready = teamIds(s).some((id) => learnable(s, id).length > 0);
  mount(h('div', { class: `scene ow-scene ${def.theme.cls}` },
    hud(s),
    h('div', { class: 'ow-head' }, h('h2', {}, `${land.emoji} ${land.name}`), mpRow,
      h('button', { class: 'small team-open', onclick: () => { if (busy) return; leave(); teamScreen(s, () => worldMapReturn(s)); } }, '🧑‍🤝‍🧑 Team and jobs', ready ? h('span', { class: 'pts' }, '📖 New skill!') : '')),
    viewport,
    toast,
    h('p', { class: 'hint' }, `${nextHint(s)} · Walk with arrow keys or tap a spot.${view ? ' Scroll to look closer.' : ''}`),
  ));

  // The partner animal trails one step behind; start it on a free tile next to you.
  const trail: { x: number; y: number }[] = [];
  const beside = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: pos.x + dx, y: pos.y + dy }))
    .find((c) => walkable(c.x, c.y) && !poiAt(c.x, c.y));
  let partnerPos = beside ?? { ...pos };
  let facing = 1;
  const camera = () => {
    const tile = player.offsetWidth || 56;
    const vw = viewport.clientWidth, vh = viewport.clientHeight;
    const cx = Math.max(Math.min(vw / 2 - (pos.x + 0.5) * tile, 0), vw - W * tile);
    const cy = Math.max(Math.min(vh / 2 - (pos.y + 0.5) * tile, 0), vh - H * tile);
    world.style.transform = `translate(${cx}px, ${cy}px)`;
  };
  const drawActors = () => {
    place(player, pos.x, pos.y);
    place(partner, partnerPos.x, partnerPos.y);
    player.style.setProperty('--face', String(facing));
    view?.actors(pos, partnerPos);
    if (fancy) {
      player.style.zIndex = String((pos.y + 1) * 10 + 3);
      partner.style.zIndex = String((partnerPos.y + 1) * 10 + 2);
    }
    camera();
  };
  // Place the camera instantly on first draw (no sliding in from the corner).
  world.classList.add('no-anim');
  player.classList.add('no-anim');
  partner.classList.add('no-anim');
  drawActors();
  requestAnimationFrame(() => {
    camera();
    requestAnimationFrame(() => [world, player, partner].forEach((e) => e.classList.remove('no-anim')));
  });
  const onResize = () => camera();
  window.addEventListener('resize', onResize);

  let busy = false;
  let alive = true;
  const leave = () => {
    alive = false;
    view?.dispose();
    window.removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey);
    s.posBy = { ...s.posBy, [def.country]: { ...pos } };
    store(s);
  };

  const showToast = (text: string) => {
    toast.textContent = text;
    toast.hidden = false;
    setTimeout(() => (toast.hidden = true), 2600);
  };

  async function step(nx: number, ny: number): Promise<boolean> {
    if (!walkable(nx, ny)) return false;
    if (nx !== pos.x) facing = nx > pos.x ? -1 : 1;
    trail.push({ ...pos });
    if (trail.length > 8) trail.shift();
    partnerPos = { ...pos };
    pos.x = nx; pos.y = ny;
    player.classList.remove('hop');
    void player.offsetWidth;
    player.classList.add('hop');
    sfx.step();
    drawActors();
    await wait(reducedMotion() ? 60 : 150);
    const p = poiAt(nx, ny);
    if (p) {
      await interact(p);
      return false;
    }
    return true;
  }

  async function walkTo(tx: number, ty: number) {
    if (busy) return;
    const path = findPath(pos, { x: tx, y: ty });
    if (!path) return;
    busy = true;
    for (const c of path) {
      if (!alive || !(await step(c.x, c.y))) break;
    }
    busy = false;
  }

  /** Step back off a thing you visited so you don't re-trigger it. */
  const backOff = () => {
    const back = trail.pop();
    if (back) {
      pos.x = back.x; pos.y = back.y;
      partnerPos = trail[trail.length - 1] ?? beside ?? partnerPos;
      if (partnerPos.x === pos.x && partnerPos.y === pos.y) partnerPos = beside ?? partnerPos;
    }
    s.posBy = { ...s.posBy, [def.country]: { ...pos } };
    store(s);
    drawActors();
  };

  async function interact(p: Poi) {
    busy = true;
    const scene = viewport.parentElement as HTMLElement;
    const wp = placeById(p.place);
    if (wp && !isOpen(s, wp)) {
      await dialogue([{ who: 'Signpost', text: `${p.name} is locked. ${nextHint(s)}` }], scene);
      backOff();
      busy = false;
      return;
    }
    switch (p.kind) {
      case 'academy':
      case 'elder':
        backOff(); leave();
        return visit(s, wp!);
      case 'battle': {
        backOff();
        const go = await choice(`Enter ${p.name}?`, ['⚔️ Fight!', 'Not yet']);
        if (go === 0) { leave(); return visit(s, wp!); }
        break;
      }
      case 'merchant': {
        backOff();
        await dialogue(def.merchant, scene);
        leave();
        return gearScreen(s, () => worldMapReturn(s));
      }
      case 'friend':
        backOff();
        await dialogue(def.friend[Math.floor(Math.random() * def.friend.length)], scene);
        break;
      case 'dock':
        backOff(); leave();
        return travelScreen(s);
      case 'chest':
        backOff();
        await openChest(p);
        break;
      case 'stone':
        backOff();
        await studyStone(p.name === 'Scroll Stone');
        break;
    }
    busy = false;
  }

  /** Open a chest: the lid pops, loot flies out, and a card lists it until you tap OK. */
  async function openChest(p: Poi) {
    s.opened ??= [];
    if (s.opened.includes(p.id)) return showToast('You already opened this chest.');
    s.opened.push(p.id);
    const l = p.loot ?? {};
    s.supplies.wood += l.wood ?? 0;
    s.supplies.herbs += l.herbs ?? 0;
    s.supplies.iron += l.iron ?? 0;
    s.gold += l.gold ?? 0;
    const loot: [string, string][] = [];
    if (l.gold) loot.push(['💰', `${l.gold} gold`]);
    if (l.wood) loot.push(['🪵', `${l.wood} wood`]);
    if (l.herbs) loot.push(['🌿', `${l.herbs} herbs`]);
    if (l.iron) loot.push(['⛓️', `${l.iron} iron`]);
    for (const [id, n] of Object.entries(l.items ?? {})) {
      s.inventory![id] = (s.inventory![id] ?? 0) + n;
      loot.push([ITEMS[id].emoji, `${n > 1 ? n + ' ' : ''}${ITEMS[id].name}`]);
    }
    store(s);
    sfx.victory();
    await new Promise<void>((resolve) => {
      const { close } = modal(
        h('div', { class: 'chest-open' }, h('span', { class: 'chest-lid' }, '🧰'), h('span', { class: 'chest-sparkle' }, '✨')),
        h('h2', { class: 'chest-title' }, `${p.name} opened!`),
        h('div', { class: 'chest-loot' }, ...loot.map(([e, t], i) =>
          h('div', { class: 'loot-item', style: `animation-delay:${0.35 + i * 0.18}s` }, h('span', { class: 'loot-emoji' }, e), t))),
        h('button', { class: 'primary big-choice', onclick: () => { close(); resolve(); } }, 'Awesome! ▸'),
      );
    });
    overworldRefresh();
  }

  async function studyStone(scroll = false) {
    const scene = viewport.parentElement as HTMLElement;
    if (teamFull(s)) {
      await dialogue([{ who: 'Study Stone', text: 'Your team is full of MP. Come back after a battle!' }], scene);
      return;
    }
    await dialogue([{ who: 'Study Stone', text: `Answer my questions. Each right answer gives your whole team ${STUDY_GAIN} MP.` }], scene);
    let right = 0;
    for (let i = 0; i < 3 && !teamFull(s); i++) {
      const q = scroll ? historyQuestion(Math.random, s.progress.english.level, s.country) : pickFor(Math.random, s, { history: false });
      const a = await ask(q, `Study Stone (${i + 1} of 3)`, tutorHooks(s, q, { place: 'stone', land: s.country }));
      recordFor(s, q, a.right);
      if (a.right) { right++; addTeamMp(s, STUDY_GAIN); }
      store(s);
    }
    sfx.heal();
    await dialogue([{ who: 'Study Stone', text: right ? `Well done! ${right} right. Your team feels stronger. 🔷` : 'Keep practicing. You can try again any time!' }], scene);
    overworldRefresh();
  }

  function choice(question: string, options: string[]): Promise<number> {
    return new Promise((resolve) => {
      const { close } = modal(h('div', { class: 'q-prompt' }, question),
        h('div', { class: 'choices' }, ...options.map((o, i) =>
          h('button', { class: i === 0 ? 'primary big-choice' : 'big-choice', onclick: () => { close(); resolve(i); } }, o))));
    });
  }

  function overworldRefresh() {
    leave();
    overworld(s);
  }

  const onKey = (e: KeyboardEvent) => {
    if (busy || document.querySelector('.modal, .dialogue')) return;
    const d: Record<string, [number, number]> = {
      ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
      w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
    };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    busy = true;
    void step(pos.x + v[0], pos.y + v[1]).finally(() => { busy = false; });
  };
  document.addEventListener('keydown', onKey);

  world.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('.ow-tile, .ow-poi') as HTMLElement | null;
    if (!t || document.querySelector('.modal, .dialogue')) return;
    let x: number, y: number;
    if (t.classList.contains('ow-poi')) {
      x = Number(t.style.getPropertyValue('--x'));
      y = Number(t.style.getPropertyValue('--y'));
    } else {
      x = Number(t.dataset.x); y = Number(t.dataset.y);
    }
    void walkTo(x, y);
  });
  viewport.focus();
}
