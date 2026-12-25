import { ENEMIES, UnitDef } from '../data/units';
import { BattleDef, LOSE_LINES, PHASES } from '../data/world';
import {
  Battle, KO_TURNS, Unit, faceTowards, genHeights, hashId, heightAt, outcome, revivable, revive, terrainNote, planEnemyTurn, reachable, landHit, resolveAttack, targetsFrom, turnOrder, HitResult, threatTiles,
} from '../battle/logic';
import { Effect, Element, PowerMove } from '../data/units';
import { reducedMotion, settings, setSetting } from '../settings';
import { sfx } from '../sfx';
import { parentOf, pickFor, recordFor } from '../parent';
import { startSession, tutorHooks } from '../tutor';
import { Save, store } from '../state';
import { h, mount, wait, dialogue } from '../ui';
import { AskWords, ask } from './question';
import { count, ensureGear } from '../gear/gear';
import { XP, battleSkills, jobOf, levelFor, unitDefFor, variantOf, wornTalents } from '../growth';
import { STATUS, Skill, Status } from '../data/skills';
import { SkillResult, addStatus, affected, resolveSkill, skillRange, skillTargets, statusEnd, statusStart, stepBehind } from '../battle/skills';
import { hasSprite, spriteSvg } from '../art/sprites';
import { BattleView, Look, createBattleView } from '../three/view';
import { hasModel } from '../three/models';
import { heroPortrait } from '../art/portraits';
import { ITEMS, ITEM_LIST } from '../gear/items';
import { FOCUS_GAIN, getMp, mpMax, setMp, teamIds } from '../mp';
import { dist } from '../battle/logic';
import { Pt, ShotKind, beam, puff, shoot, skyward, slash, spiritRise } from './battle-fx';

export interface BattleResult {
  won: boolean;
  correct: number;
  asked: number;
  /** XP earned by each teammate id. */
  xp: Record<string, number>;
  /** Teammates (animal ids) who were not revived in time. */
  fallen: string[];
}

export async function runBattle(save: Save, def: BattleDef): Promise<BattleResult> {
  let uid = 0;
  const make = (d: UnitDef, team: 'ally' | 'enemy', x: number, y: number): Unit =>
    ({ uid: uid++, def: d, team, x, y, hp: d.hp, maxHp: d.hp, stunned: false, fx: 0, fy: team === 'ally' ? -1 : 1 });

  ensureGear(save);
  const allyIds = teamIds(save);
  const allies = allyIds.map((id) => unitDefFor(save, id));
  const b: Battle = {
    map: def.map,
    w: def.map[0].length,
    h: def.map.length,
    units: [
      ...allies.map((d, i) => make(d, 'ally', def.allyStarts[i][0], def.allyStarts[i][1])),
      ...def.enemies.map((e) => make(ENEMIES[e.id], 'enemy', e.x, e.y)),
    ],
  };
  b.hts = genHeights(def.map, hashId(def.id));
  allyIds.forEach((id, i) => {
    const u = b.units[i];
    u.key = id;
    u.maxMp = mpMax(save, id);
    u.mp = getMp(save, id);
    if (wornTalents(save, id).some((t) => t.perk === 'startWard')) addStatus(u, 'ward', 5);
  });

  let correct = 0, asked = 0;
  startSession();
  const xp: Record<string, number> = Object.fromEntries(allyIds.map((id) => [id, 0]));
  const special = (u: Unit) => (u.key && u.key !== 'hero' ? variantOf(save, u.key)?.special : undefined);

  /** Does this teammate have a passive power, from their colour form or a talent? */
  const perkName = (u: Unit, kind: 'regen' | 'mpRegen' | 'thorns' | 'counter'): string | undefined =>
    (special(u)?.kind === kind ? special(u)!.name : undefined) ?? (u.key ? wornTalents(save, u.key).find((t) => t.perk === kind)?.name : undefined);
  const skillsOf = (u: Unit): Skill[] => (u.key ? battleSkills(save, u.key) : []);

  // ---------- view ----------
  const fancy = settings().graphics !== 'simple';
  /** The real 3D board (three.js); null in classic and simple modes or without WebGL. */
  let view: BattleView | null = null;
  const board = h('div', { class: `board${def.theme ? ' theme-' + def.theme : ''}${fancy ? ' tilt' : ''}`, style: `--w:${b.w};--h:${b.h}` });
  const tiles: HTMLElement[][] = [];
  for (let y = 0; y < b.h; y++) {
    tiles.push([]);
    for (let x = 0; x < b.w; x++) {
      const t = b.map[y][x];
      const cls = ({ T: 'tree', R: 'rock', '~': 'water', '^': 'hill', f: 'cover', ',': 'shallow' } as Record<string, string>)[t] ?? 'grass';
      const cover = ({ isles: '🎋', aurelia: '🏛️', olympos: '🫒' } as Record<string, string>)[def.theme ?? ''] ?? '🌿';
      const tree = def.theme === 'aurelia' || def.theme === 'olympos' ? '🌳' : '🌲';
      const deco = t === 'T' ? tree : t === 'R' ? '🪨' : t === 'f' ? cover : t === '^' ? '⛰️' : '';
      const hh = b.hts![y][x];
      const tile = h('div', { class: `tile ${cls}${hh ? ' lift' : ''}`, 'data-x': x, 'data-y': y, 'data-h': hh, style: `--h:${hh}` }, deco ? h('span', { class: 'deco' }, deco) : '');
      // Cliff walls where the neighbour is lower, so raised ground looks like blocks.
      if (hh && fancy) for (const [side, dx, dy] of [['s', 0, 1], ['e', 1, 0], ['w', -1, 0], ['n', 0, -1]] as const) {
        const nh = b.hts![y + dy]?.[x + dx] ?? 0;
        if (nh < hh) tile.append(h('span', { class: `wall ${side}`, style: `--d:${hh - nh}` }));
      }
      tiles[y].push(tile);
      board.append(tile);
    }
  }
  const artFor = (u: Unit) => (fancy && hasSprite(u.def.id)
    ? spriteSvg(u.def.id, { role: jobOf(save, 'hero').id, job: u.team === 'ally' && u.key ? jobOf(save, u.key).id : undefined, grown: !!save.flags?.grownUp }) : '');
  /** Picture for the question card: the hero's storybook portrait, or the animal's sprite. */
  const whoArt = (u: Unit) => (!fancy ? '' : u.def.id === 'hero' && u.team === 'ally'
    ? heroPortrait(u.key ? jobOf(save, u.key).id : save.heroRole ?? 'squire', !!save.flags?.grownUp) : artFor(u));
  /** Face left or right. Enemies start facing left. */
  const face = (u: Unit, dx: number) => {
    const el = sprites.get(u.uid);
    if (!el || !dx) return;
    el.classList.toggle('face-left', dx < 0);
  };
  /** In the tilted view a tap can land on the board itself; find the tile under the finger. */
  const tileFromPoint = (e: Event): HTMLElement | null => {
    const me = e as MouseEvent;
    if (!fancy || typeof document.elementsFromPoint !== 'function') return null;
    return (document.elementsFromPoint(me.clientX, me.clientY).find((n) => n.classList?.contains('tile')) as HTMLElement) ?? null;
  };
  const hard = !!parentOf(save).hardMode;
  const koFresh = new Set<number>(); // knocked out this round: the countdown starts next round
  const sprites = new Map<number, HTMLElement>();
  /** In the tilted view, units stand in a flat layer above the board, placed over their tile. */
  const layer = fancy ? h('div', { class: 'units-layer' }) : board;
  const cam = h('div', { class: 'cam' }, board, ...(fancy ? [layer] : []));
  const stage = h('div', { class: `stage${fancy ? ' tilt' : ''}` }, cam);
  const project = (fx: number, fy: number) => {
    if (view) return view.project(fx, fy);
    const sr = cam.getBoundingClientRect();
    // Read the camera scale as it is right now: it may still be gliding to its new zoom.
    const camScale = (cam.offsetWidth && sr.width / cam.offsetWidth) || 1;
    const cx = Math.max(0, Math.min(b.w - 1, fx)), cy = Math.max(0, Math.min(b.h - 1, fy));
    const x0 = Math.floor(cx), y0 = Math.floor(cy), x1 = Math.min(b.w - 1, x0 + 1), y1 = Math.min(b.h - 1, y0 + 1);
    const c = (x: number, y: number) => {
      const r = tiles[y][x].getBoundingClientRect();
      return { x: (r.left + r.width / 2 - sr.left) / camScale, y: (r.top + r.height * 0.6 - sr.top) / camScale, w: r.width / camScale, h: r.height / camScale };
    };
    const tx = cx - x0, ty = cy - y0;
    const lerp = (p: ReturnType<typeof c>, q: ReturnType<typeof c>, t: number) =>
      ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, w: p.w + (q.w - p.w) * t, h: p.h + (q.h - p.h) * t });
    return lerp(lerp(c(x0, y0), c(x1, y0), tx), lerp(c(x0, y1), c(x1, y1), tx), ty);
  };
  const tileBase = () => (view ? view.tileBase() : tiles[b.h - 1][0].offsetWidth || 1);
  const pos = (el: HTMLElement, fx: number, fy: number) => {
    el.style.setProperty('--x', String(fx));
    el.style.setProperty('--y', String(fy));
    if (!fancy) return;
    const p = project(fx, fy);
    el.style.setProperty('--px', String(p.x));
    el.style.setProperty('--py', String(p.y));
    el.style.setProperty('--ps', String(p.w / tileBase()));
    el.style.setProperty('--tw', String(p.w));
    el.style.setProperty('--th', String(p.h));
    el.style.zIndex = String(10 + Math.round(fy * 10));
  };
  if (fancy) addEventListener('resize', () => draw());
  if (fancy && settings().graphics !== 'classic') {
    const look3d = (u: Unit): Look => {
      const key = u.team === 'ally' ? u.key : undefined;
      const v = key && key !== 'hero' ? variantOf(save, key) : undefined;
      return { model: hasModel(u.def.id) ? u.def.id : undefined, gear: key ? { ...(save.equipment?.[key] ?? {}), job: jobOf(save, key).id } : {}, svg: artFor(u) || undefined, emoji: u.def.emoji, filter: v?.filter };
    };
    const placeAll = () => { for (const u of b.units) { const el = sprites.get(u.uid); if (el) pos(el, u.x, u.y); } };
    /** Back to the classic board in the middle of a fight, keeping the battle as it is. */
    const classicBoard = (redraw = true) => {
      const v = view; view = null;
      try { v?.dispose(); } catch { /* its graphics context is already gone */ }
      stage.querySelector('canvas.board3d')?.remove();
      stage.classList.remove('three');
      if (redraw) { placeAll(); draw(); }
    };
    try {
      view = createBattleView({
        stage, b, theme: def.theme, seed: hashId(def.id), tiles, sprites, look: look3d, reduced: reducedMotion(),
        moved: placeAll, lost: () => classicBoard(),
      });
    } catch (err) {
      console.warn('3D board failed to start, using the classic board', err);
      classicBoard(false); // nothing is drawn yet: the first draw below places everyone
    }
    if (view) stage.classList.add('three');
  }

  // ---------- camera ----------
  const camOn = () => fancy && settings().camera !== false && !reducedMotion();
  let userZoom = 1;
  const setCam = (s: number, cx: number, cy: number, ms = 600) => {
    const W = cam.offsetWidth, H = cam.offsetHeight;
    const vw = stage.clientWidth, vh = stage.clientHeight;
    let tx = vw / 2 - s * cx, ty = vh * 0.55 - s * cy;
    tx = Math.min(0, Math.max(vw - s * W, tx));
    ty = Math.min(0, Math.max(vh - s * H, ty));
    if (s <= 1) { tx = 0; ty = 0; }
    cam.style.transition = `transform ${ms}ms cubic-bezier(.3,.7,.3,1)`;
    cam.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  };
  /** Point the camera at some units. */
  const focus = (units: Unit[], zoom = 1.3, ms = 600) => {
    if (!camOn()) return;
    if (view) { view.focus(units, zoom, ms); return; }
    const ps = units.map((u) => project(u.x, u.y));
    const cx = ps.reduce((t, p) => t + p.x, 0) / ps.length, cy = ps.reduce((t, p) => t + p.y, 0) / ps.length;
    setCam(Math.max(1, zoom * userZoom), cx, cy - 20, ms);
  };
  const camReset = (ms = 600) => { if (view) view.reset(ms); else if (fancy) setCam(userZoom, cam.offsetWidth / 2, cam.offsetHeight / 2, ms); };
  // classic zoom (wheel / pinch); the 3D board has its own, and these wake up if it falls back mid-battle
  if (fancy) {
    stage.addEventListener('wheel', (e) => {
      if (view) return;
      e.preventDefault();
      userZoom = Math.max(1, Math.min(2, userZoom * (e.deltaY < 0 ? 1.1 : 0.9)));
      camReset(200);
    }, { passive: false });
    let pinch = 0;
    stage.addEventListener('touchmove', (e) => {
      if (view || e.touches.length !== 2) return;
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinch) { userZoom = Math.max(1, Math.min(2, userZoom * (d / pinch))); camReset(0); }
      pinch = d;
    }, { passive: true });
    stage.addEventListener('touchend', () => { pinch = 0; });
  }
  const addSprite = (u: Unit) => {
    const el = h('div', { class: `unit ${u.team}${u.team === 'ally' && u.key && jobOf(save, u.key).magic ? ' magic' : ''}` },
      h('span', { class: 'ushadow' }, h('i', { class: 'facing' })),
      artFor(u) ? h('span', { class: 'emoji has-art', html: artFor(u) }) : h('span', { class: 'emoji' }, u.def.emoji),
      h('span', { class: 'statuses' }),
      h('span', { class: 'hpbar' }, h('span', { class: 'hpfill' })),
      u.team === 'ally' ? h('span', { class: 'mpbar' }, h('span', { class: 'mpfill' })) : '',
      u.team === 'ally' ? h('span', { class: 'lvl' }, `${levelFor(save, allyIds[u.uid])}`) : '');
    if (u.team === 'ally') {
      const v = allyIds[u.uid] !== 'hero' ? variantOf(save, allyIds[u.uid]) : undefined;
      if (v?.filter) (el.querySelector('.emoji') as HTMLElement).style.filter = v.filter;
      if (v && v.tier !== 'common') el.classList.add(`tier-${v.tier}`);
    }
    el.style.setProperty('--bob', `${(u.uid % 5) * 0.3}s`);
    if (u.team === 'enemy') el.classList.add('face-left');
    el.dataset.pos = `${u.x},${u.y}`;
    sprites.set(u.uid, el);
    layer.append(el);
  };
  b.units.forEach(addSprite);

  /** Bosses with a second form come back stronger, with helpers. */
  const checkPhases = async () => {
    for (const u of [...b.units]) {
      const ph = u.team === 'enemy' && u.hp <= 0 ? PHASES[u.def.id] : undefined;
      if (!ph) continue;
      draw();
      await wait(500);
      await dialogue(ph.lines, screen);
      u.def = ENEMIES[ph.next];
      u.hp = u.maxHp = u.def.hp;
      u.stunned = false;
      u.status = undefined;
      const el = sprites.get(u.uid)!;
      const em = el.querySelector('.emoji') as HTMLElement;
      if (artFor(u)) em.innerHTML = artFor(u); else em.textContent = u.def.emoji;
      el.classList.add('phase2');
      if (fancy) { fx(u, 'phase', true); stage.classList.add('flash', 'shake', 'storm'); setTimeout(() => stage.classList.remove('flash', 'shake'), 500); }
      for (const sm of ph.summon) {
        if (b.units.some((o) => o.hp > 0 && o.x === sm.x && o.y === sm.y)) continue;
        const nu = make(ENEMIES[sm.id], 'enemy', sm.x, sm.y);
        b.units.push(nu);
        addSprite(nu);
      }
      sfx.power();
      say(`${u.def.name} appears!`);
      draw();
      await wait(400);
    }
  };
  const log = h('div', { class: 'log' });
  const info = h('div', { class: 'info' });
  const actions = h('div', { class: 'actions' });
  const order = h('div', { class: 'order' });
  const tip = h('div', { class: 'tip', hidden: true });
  const muteBtn = h('button', { class: 'small mute', 'aria-label': 'Sound on or off', onclick: () => {
    setSetting('sound', !settings().sound);
    muteBtn.textContent = settings().sound ? '🔊' : '🔇';
  } }, settings().sound ? '🔊' : '🔇');
  const hasTerrain = def.map.some((r) => /[\^f,]/.test(r));
  const legend = hasTerrain
    ? h('details', { class: 'legend' }, h('summary', {}, '🗺️ Terrain tips'),
        ...['^', 'f', ','].filter((t) => def.map.some((r) => r.includes(t))).map((t) => h('div', { class: 'sub' }, terrainNote(t))))
    : '';
  const panel = h('div', { class: 'panel' }, h('div', { class: 'panel-head' }, h('h2', {}, def.name), muteBtn), order, tip, info, actions, legend, log);
  const screen = h('div', { class: 'battle' }, stage, panel);
  mount(screen);

  const statusesOf = (u: Unit) => Object.keys(u.status ?? {}) as Status[];
  const draw = () => {
    for (const u of b.units) {
      const el = sprites.get(u.uid)!;
      const here = `${u.x},${u.y}`;
      if (el.dataset.pos !== here) {
        const [px] = (el.dataset.pos ?? here).split(',').map(Number);
        face(u, u.x - px);
        el.dataset.pos = here;
        el.classList.add('walking');
        setTimeout(() => el.classList.remove('walking'), 420);
      }
      pos(el, u.x, u.y);
      if (u.team === 'ally' && u.hp <= 0 && u.ko === undefined && !u.fallen) {
        u.ko = KO_TURNS;
        koFresh.add(u.uid);
        say(`💤 ${u.def.name} is knocked out! A teammate next to them can revive them within ${KO_TURNS} turns.${hard && u.key !== 'hero' ? ' Hard mode: if not, they leave for good!' : ''}`);
      }
      const isKo = u.hp <= 0 && (u.ko ?? 0) > 0;
      el.classList.toggle('ko', isKo);
      el.dataset.ko = isKo ? `💤${u.ko}` : '';
      el.classList.toggle('dead', u.hp <= 0 && !isKo);
      el.classList.toggle('stunned', u.stunned);
      el.classList.toggle('guarding', !!u.guard);
      el.classList.toggle('warded', !!u.status?.ward);
      const st = u.hp > 0 ? statusesOf(u).map((k) => STATUS[k].emoji).join('') : '';
      const stEl = el.querySelector('.statuses')!;
      if (stEl.textContent !== st) stEl.textContent = st;
      el.style.setProperty('--fa', `${u.fx === 1 ? 90 : u.fx === -1 ? 270 : u.fy === 1 ? 180 : 0}deg`);
      (el.querySelector('.hpfill') as HTMLElement).style.width = `${(100 * u.hp) / u.maxHp}%`;
      const mpf = el.querySelector('.mpfill') as HTMLElement | null;
      if (mpf && u.maxMp) mpf.style.width = `${(100 * (u.mp ?? 0)) / u.maxMp}%`;
    }
    view?.sync();
  };
  const say = (msg: string) => {
    log.prepend(h('div', {}, msg));
    while (log.childElementCount > 6) log.lastChild!.remove();
  };
  const float = (u: Unit, text: string, cls: string) => {
    const el = sprites.get(u.uid)!;
    const f = h('span', { class: `float ${cls}` }, text);
    el.append(f);
    setTimeout(() => f.remove(), 1000);
  };
  const BURST: Record<Effect, string> = { none: '💥', stun: '💫', area: '🐾', heal: '💚', pierce: '🌀' };
  /** Particle effects in the 3D view; the old emoji burst in simple mode. */
  const fx = (u: Unit, effect: Effect | 'hit' | 'phase', powered: boolean, element?: Element) => {
    const box = h('span', { class: `fx fx-${effect}${powered ? ' big' : ''}${element ? ' el-' + element : ''}` });
    const n = effect === 'heal' ? 10 : effect === 'phase' ? 18 : powered ? 14 : 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const r = (powered ? 1.4 : 0.95) * (0.6 + Math.random() * 0.6);
      const p = h('i', {});
      p.style.setProperty('--dx', (Math.cos(a) * r).toFixed(2));
      p.style.setProperty('--dy', (Math.sin(a) * r * 0.7).toFixed(2));
      p.style.setProperty('--d', `${Math.round(Math.random() * 120)}ms`);
      box.append(p);
    }
    box.append(h('b', { class: 'ring' }), h('b', { class: 'glow' }), h('b', { class: 'star' }));
    if (effect === 'stun') for (let i = 0; i < 3; i++) box.append(h('em', { style: `--k:${i}` }, '★'));
    layer.append(box);
    pos(box, u.x, u.y);
    setTimeout(() => box.remove(), 1100);
  };
  const burst = (u: Unit, effect: Effect, powered: boolean, element?: Element) => {
    if (fancy) fx(u, powered ? effect : 'hit', powered, element);
    const el = h('span', { class: `burst${powered ? ' powered' : ''}` }, powered ? BURST[effect] : '💥');
    if (!fancy) { layer.append(el); pos(el, u.x, u.y); setTimeout(() => el.remove(), 700); }
    if (powered && !reducedMotion()) {
      (fancy ? stage : board).classList.add('shake', 'flash');
      setTimeout(() => (fancy ? stage : board).classList.remove('shake', 'flash'), 450);
    }
  };
  const showHits = (hits: HitResult[], powered = false) => {
    if (hits.some((r) => r.kind === 'heal')) sfx.heal();
    if (hits.some((r) => r.kind === 'damage')) (powered ? sfx.bigHit : sfx.hit)();
    for (const r of hits) {
      float(r.target, (r.kind === 'heal' ? '+' : '-') + r.amount, r.kind + (powered ? ' crit' : ''));
      if (r.blocked) { setTimeout(() => float(r.target, '🛡️ Block!', 'block'), 150); say(`🛡️ ${r.target.def.name} blocks${r.target.team === 'ally' ? ' (1 MP)' : ''}!`); }
      else if (r.side === 'back' && r.kind === 'damage') { setTimeout(() => float(r.target, 'Behind!', 'back'), 150); say(`🎯 Hit from behind! ${r.target.def.name} takes extra damage.`); }
      else if (r.side === 'side' && r.kind === 'damage') setTimeout(() => float(r.target, 'Side!', 'side'), 150);
      if (r.warded) { setTimeout(() => float(r.target, '🔮 Ward!', 'block'), 200); say(`🔮 The ward around ${r.target.def.name} takes half the hit.`); }
      if (fancy && r.kind === 'heal') fx(r.target, 'heal', false);
      sprites.get(r.target.uid)!.classList.add(r.kind === 'heal' ? 'healed' : 'hit');
      setTimeout(() => sprites.get(r.target.uid)!.classList.remove('hit', 'healed'), 400);
      if (r.kind === 'damage' && r.target.hp <= 0) say(`${r.target.def.name} is out!`);
    }
    draw();
  };
  const clearMarks = () => tiles.flat().forEach((t) => t.classList.remove('move', 'target', 'help', 'active'));
  const showInfo = (u: Unit) => {
    info.replaceChildren(
      h('div', { class: 'who-big' }, `${u.def.emoji} ${u.def.name}`),
      h('div', { class: 'sub' }, `${u.def.species ? u.def.species + ' · ' : ''}${u.def.role} · ❤️ ${u.hp}/${u.maxHp}${u.maxMp ? ` · 🔷 ${u.mp}/${u.maxMp} MP` : ''}`),
      u.team === 'ally' ? h('div', { class: 'sub' }, `⚡ ${u.def.power.name}: ${u.def.power.desc}`) : '',
      ...statusesOf(u).map((k) => h('div', { class: 'sub status-line' }, `${STATUS[k].emoji} ${STATUS[k].name} (${u.status![k]}): ${STATUS[k].desc}`)),
      special(u) ? h('div', { class: 'sub special' }, `🌟 ${special(u)!.name}: ${special(u)!.desc}`) : '',
      terrainNote(b.map[u.y][u.x]) ? h('div', { class: 'terrain-note' }, `Standing on: ${terrainNote(b.map[u.y][u.x])}`) : '',
      heightAt(b, u.x, u.y) ? h('div', { class: 'terrain-note' }, `⛰️ Height ${heightAt(b, u.x, u.y)}: hits harder on lower enemies${u.def.range > 1 && heightAt(b, u.x, u.y) >= 2 ? ', shoots 1 further' : ''}`) : '',
    );
  };
  const drawOrder = (list: Unit[], current: Unit) => {
    order.replaceChildren(...list.filter((u) => u.hp > 0).map((u) =>
      h('span', { class: `chip ${u.team}${u === current ? ' now' : ''}` }, u.def.emoji)));
  };

  /** Wait for the player to click one of the given tiles. */
  const pickTile = (cells: { x: number; y: number }[], cls: 'move' | 'target' | 'help', extra: HTMLElement[] = []) =>
    new Promise<{ x: number; y: number } | null>((resolve) => {
      busyPicking = true;
      const els = cells.map((c) => tiles[c.y][c.x]);
      els.forEach((e) => e.classList.add(cls));
      const handler = (e: Event) => {
        const tile = ((e.target as HTMLElement).closest('.tile, .unit') ?? tileFromPoint(e)) as HTMLElement | null;
        if (!tile) return;
        let x: number, y: number;
        if (tile.classList.contains('unit')) {
          const u = b.units.find((v) => sprites.get(v.uid) === tile && (v.hp > 0 || (v.ko ?? 0) > 0));
          if (!u) return;
          x = u.x; y = u.y;
        } else {
          x = Number(tile.dataset.x); y = Number(tile.dataset.y);
        }
        if (!cells.some((c) => c.x === x && c.y === y)) return;
        done({ x, y });
      };
      const done = (v: { x: number; y: number } | null) => {
        board.removeEventListener('click', handler);
        busyPicking = false;
        extra.forEach((x) => x.remove());
        clearMarks();
        resolve(v);
      };
      board.addEventListener('click', handler);
      extra.forEach((btn) => btn.addEventListener('click', () => done(null)));
    });

  const choose = (opts: { label: string; value: string; disabled?: boolean; cls?: string; sub?: string }[]) =>
    new Promise<string>((resolve) => {
      actions.replaceChildren(...opts.map((o) =>
        h('button', { class: o.cls ?? '', disabled: !!o.disabled, onclick: () => { actions.replaceChildren(); resolve(o.value); } }, o.label, o.sub ? h('small', {}, o.sub) : '')));
    });

  // ---------- attack animations ----------
  /** A spot on a unit in layer pixels: `lift` is how high up its body (0 feet, 1 head), `fwd` how far towards where it faces. */
  const pt = (u: Unit, lift = 0.5, fwd = 0, toward?: Unit): Pt => {
    if (view) return view.pt(u, lift, fwd, toward);
    const p = project(u.x, u.y), s = p.w / tileBase();
    const size = (sprites.get(u.uid)?.offsetWidth || tileBase()) * s;
    const dir = toward ? (sprites.get(u.uid)?.classList.contains('face-left') ? -1 : 1) : 1;
    return { x: p.x + dir * fwd * size, y: p.y + size * 0.1 - lift * size, s };
  };
  /** What a ranged attacker throws: archers loose arrows, scorpions fire stings, birds flick feathers, casters zap. */
  const shotKind = (u: Unit): ShotKind => {
    if (u.def.id === 'scorpion') return 'sting';
    if (u.key && jobOf(save, u.key).id === 'ninja') return 'star';
    if (u.team === 'ally' && u.key && jobOf(save, u.key).magic) return 'spark';
    if (u.def.flying) return 'feather';
    return 'arrow';
  };
  /** Weapon users swing a blade; animals claw. */
  const meleeKind = (u: Unit): 'blade' | 'claw' => (sprites.get(u.uid)?.querySelector('.sprite.k-biped') ? 'blade' : 'claw');
  /** Pull the unit back a little, ready to strike or shoot. */
  const windUp = async (u: Unit, target: Unit, ms: number, cls: string) => {
    const el = sprites.get(u.uid)!;
    el.style.setProperty('--lx', String(-Math.sign(target.x - u.x) * 0.1));
    el.style.setProperty('--ly', String(-Math.sign(target.y - u.y) * 0.1));
    el.classList.add('lunge', cls);
    await wait(ms);
  };

  /** A spell: casting pose and magic circle, then the magic leaves the caster's staff. */
  const castSpell = async (u: Unit, target: Unit, element: Element, spirit?: string) => {
    const el = sprites.get(u.uid)!;
    face(u, target.x - u.x);
    const circle = h('span', { class: `mcircle el-${element}` }, h('i', {}), h('b', {}));
    layer.append(circle);
    pos(circle, u.x, u.y);
    el.classList.add('casting');
    sfx.power();
    await wait(520);
    circle.classList.add('done');
    setTimeout(() => circle.remove(), 400);
    const staff = pt(u, 0.85, 0.3, target);
    if (spirit) {
      el.classList.remove('casting');
      await spiritRise(layer, pt(target, 0), spirit, 1.7);
    } else if (element === 'thunder' || element === 'star') {
      // the bolt leaps up from the staff, then crashes down on the target
      await skyward(layer, staff, element);
      el.classList.remove('casting');
      const strike = h('span', { class: `skystrike el-${element}` }, h('i', {}));
      layer.append(strike);
      pos(strike, target.x, target.y);
      await wait(260);
      setTimeout(() => strike.remove(), 400);
    } else if (element === 'light') {
      await beam(layer, staff, pt(target, 0.45), element);
      el.classList.remove('casting');
    } else if (element === 'nature') {
      el.classList.remove('casting');
      await shoot(layer, pt(u, 0.35, 0.3, target), pt(target, 0.15), 'orb', { element, arc: 0.05 });
      const vines = h('span', { class: 'vines' }, ...[0, 1, 2, 3, 4].map((k) => h('i', { style: `--k:${k}` })));
      layer.append(vines);
      pos(vines, target.x, target.y);
      await wait(320);
      setTimeout(() => vines.remove(), 500);
    } else if (element === 'shadow') {
      el.classList.remove('casting');
      const smoke = (x: number, y: number) => { const p = h('span', { class: 'smoke' }, h('i', {}), h('i', {}), h('i', {})); layer.append(p); pos(p, x, y); setTimeout(() => p.remove(), 700); };
      smoke(u.x, u.y);
      el.classList.add('vanish');
      await wait(200);
      smoke(target.x, target.y);
      el.classList.remove('vanish');
      el.style.setProperty('--lx', String(Math.sign(target.x - u.x) * 0.35));
      el.style.setProperty('--ly', String(Math.sign(target.y - u.y) * 0.35));
      el.classList.add('lunge');
      await wait(160);
      slash(layer, pt(target, 0.5), Math.sign(target.x - u.x) || 1, 'blade', true);
      el.classList.remove('lunge');
    } else {
      el.classList.remove('casting');
      el.classList.add('recoil');
      setTimeout(() => el.classList.remove('recoil'), 200);
      await shoot(layer, staff, pt(target, 0.45), 'orb', { element, arc: 0.22, ms: 420 });
    }
  };

  /** Ranged attack: aim, let go, and the shot flies from the attacker to the target. */
  const fireShot = async (u: Unit, target: Unit, power?: PowerMove) => {
    const el = sprites.get(u.uid)!;
    const kind = shotKind(u);
    face(u, target.x - u.x);
    await windUp(u, target, power ? 380 : 260, 'aiming');
    // stay pulled back while letting go, so the shot leaves from where the shooter is drawn
    el.classList.remove('aiming');
    el.classList.add('recoil');
    setTimeout(() => el.classList.remove('recoil'), 220);
    // the same offset the pulled-back pose uses in CSS (--lx * --tw, --ly * --th)
    const back = (p: Pt): Pt => {
      const o = project(u.x, u.y);
      return { ...p, x: p.x - Math.sign(target.x - u.x) * 0.1 * o.w, y: p.y - Math.sign(target.y - u.y) * 0.1 * o.h };
    };
    const from = back(kind === 'sting' ? pt(u, 0.8, -0.15, target) : pt(u, 0.55, 0.3, target)), to = pt(target, 0.45);
    const rain = power?.effect === 'area' && kind === 'arrow';
    // stay put until the last arrow of a volley has left
    setTimeout(() => el.classList.remove('lunge'), rain ? 360 : 120);
    puff(layer, from, 'release-' + kind);
    sfx.shoot();
    if (rain) {
      // Arrow Rain: a volley goes high up and comes down around the target
      const spots = [{ x: 0, y: 0 }, { x: -0.35, y: 0.1 }, { x: 0.35, y: 0.05 }, { x: -0.15, y: -0.2 }, { x: 0.2, y: 0.25 }];
      const size = to.s * (el.offsetWidth || tileBase());
      await Promise.all(spots.map((d, i) => shoot(layer, from, { x: to.x + d.x * size * 1.6, y: to.y + d.y * size + size * 0.3, s: to.s }, 'arrow',
        { arc: 0.5, peak: size * 2.6, ms: 700, delay: i * 70, stick: true })));
      return;
    }
    await shoot(layer, from, to, kind, { arc: kind === 'spark' ? 0.08 : kind === 'feather' ? 0.1 : 0.16, stick: kind === 'arrow' || kind === 'sting' });
  };

  /** Close attack: crouch, dash in, swing. */
  const strike = async (u: Unit, target: Unit, power?: PowerMove) => {
    const el = sprites.get(u.uid)!;
    face(u, target.x - u.x);
    await windUp(u, target, power ? 200 : 130, 'windup');
    el.classList.remove('windup');
    el.style.setProperty('--lx', String(Math.sign(target.x - u.x) * 0.38));
    el.style.setProperty('--ly', String(Math.sign(target.y - u.y) * 0.38));
    if (power) el.classList.add('big');
    el.classList.add('swing');
    sfx.swoosh();
    await wait(110);
    slash(layer, pt(target, 0.5), Math.sign(pt(target).x - pt(u).x) || 1, meleeKind(u), !!power);
    await wait(power ? 150 : 90);
    el.classList.remove('lunge', 'big', 'swing');
  };

  const animateAttack = async (u: Unit, target: Unit, power?: PowerMove) => {
    faceTowards(u, target);
    if (reducedMotion()) { draw(); return; }
    focus([u, target], 1.45, 350);
    await wait(250);
    const el = sprites.get(u.uid)!;
    if (fancy) {
      if (power?.element) await castSpell(u, target, power.element, power.spirit);
      else if (dist(u, target) > 1 || (u.def.range > 1 && !u.def.flying)) await fireShot(u, target, power);
      else await strike(u, target, power);
    } else if (dist(u, target) > 1) {
      const shot = h('span', { class: 'projectile' }, u.def.flying ? '🪶' : '➹');
      layer.append(shot);
      pos(shot, u.x, u.y);
      shot.style.setProperty('--rot', `${Math.atan2(target.y - u.y, target.x - u.x)}rad`);
      void shot.offsetWidth;
      pos(shot, target.x, target.y);
      await wait(260);
      shot.remove();
    } else {
      face(u, target.x - u.x);
      el.style.setProperty('--lx', String(Math.sign(target.x - u.x) * 0.35));
      el.style.setProperty('--ly', String(Math.sign(target.y - u.y) * 0.35));
      if (power) el.classList.add('big');
      el.classList.add('lunge');
      await wait(power ? 220 : 160);
      el.classList.remove('lunge', 'big');
    }
    setTimeout(() => camReset(700), 900);
    const t = sprites.get(target.uid)!;
    t.style.setProperty('--kx', String(Math.sign(target.x - u.x) * 0.12));
    t.style.setProperty('--ky', String(Math.sign(target.y - u.y) * 0.12));
  };
  /** Skills that happen around the user or help friends: a pose, a magic circle, then sparkles. */
  const animateSelf = async (u: Unit, s: Skill) => {
    if (reducedMotion() || !fancy) return;
    focus([u], 1.2, 350);
    const el = sprites.get(u.uid)!;
    let circle: HTMLElement | undefined;
    if (s.element) {
      circle = h('span', { class: `mcircle el-${s.element}` }, h('i', {}), h('b', {}));
      layer.append(circle);
      pos(circle, u.x, u.y);
    }
    el.classList.add('casting');
    sfx.power();
    await wait(600);
    if (s.spirit) await spiritRise(layer, pt(u, 0), s.spirit.emoji, 2.2);
    el.classList.remove('casting');
    if (circle) { circle.classList.add('done'); setTimeout(() => circle!.remove(), 400); }
    setTimeout(() => camReset(700), 900);
  };

  const SKILL_WORDS: AskWords = {
    right: '✨ FULL POWER!', hinted: '✨ Good power!', wrong: 'Not quite. Your skill still works, just weaker.',
    hintNote: 'Using a hint still works, with a little less power.', go: 'Go! ▸',
  };

  /** Use a learned skill: question, MP, animation, effect. Returns the teammate who gets an extra turn, if any. */
  const useSkill = async (u: Unit, s: Skill, target: Unit): Promise<void> => {
    const q = pickFor(Math.random, save);
    const words = s.again ? { ...SKILL_WORDS, wrong: 'Not quite. The magic fizzles, but you keep your MP.' } : SKILL_WORDS;
    const { right, hinted } = await ask(q, s.name, tutorHooks(save, q, { place: 'battle', land: save.country, move: s.name }), whoArt(u), words);
    asked++;
    if (right) { correct++; xp[u.key!] += XP.correct; }
    recordFor(save, q, right);
    if (right || !s.again) u.mp = Math.max(0, (u.mp ?? 0) - s.mp);
    if (right) gainMp(u, 1);
    draw();
    if (right && s.behind && stepBehind(b, u, target)) draw();
    const effect: Effect = s.area || s.chain ? 'area' : s.stun ? 'stun' : s.pierce ? 'pierce' : 'none';
    if (s.dmg && s.aim === 'enemy') await animateAttack(u, target, { name: s.name, desc: s.desc, effect, element: s.element, spirit: s.spirit?.emoji });
    else {
      if (target !== u) faceTowards(u, target);
      await animateSelf(u, s);
      // Sky magic comes down on every enemy it reaches.
      if (fancy && !reducedMotion() && s.dmg && s.element) {
        for (const t of affected(b, u, u, s)) {
          const bolt = h('span', { class: `skystrike el-${s.element}` }, h('i', {}));
          layer.append(bolt);
          pos(bolt, t.x, t.y);
          setTimeout(() => bolt.remove(), 650);
          await wait(110);
        }
        await wait(140);
      }
    }
    const r: SkillResult = resolveSkill(b, u, target, s, { right, hinted });
    say(`${s.emoji} ${u.def.name} uses ${s.name}${right ? ' at FULL POWER' : ''}!`);
    for (const x of r.hits) if (x.kind === 'damage') burst(x.target, x.target === target ? effect : 'none', right, s.element);
    showHits(r.hits, right && !!s.dmg);
    for (const t of r.statused) {
      setTimeout(() => float(t, `${STATUS[s.status!].emoji} ${STATUS[s.status!].name}`, 'status'), 300);
      if (fancy && !s.dmg) fx(t, 'heal', false, s.element);
    }
    if (r.pushed.length) sfx.swoosh();
    if (s.stun && right && target.hp > 0) say(`${target.def.name} is stunned!`);
    if (s.spirit) say(`📜 ${s.spirit.fact}`);
    if (r.again) { extraTurn = r.again; say(`⏰ ${r.again.def.name} gets another turn!`); }
    xp[u.key!] += XP.ko * r.hits.filter((x) => x.kind === 'damage' && x.target.hp <= 0 && x.target.team === 'enemy').length;
    store(save);
    draw();
    await wait(right ? 450 : 250);
  };
  let extraTurn: Unit | null = null;

  const gainMp = (u: Unit, n: number) => {
    const before = u.mp ?? 0;
    u.mp = Math.min(u.maxMp ?? 0, before + n);
    if (u.mp > before) float(u, `+${u.mp - before} MP`, 'mp');
    draw();
  };

  // ---------- tutorial (first battle only, once) ----------
  const tutorialOn = def.id === 'thornwood' && !save.flags?.tutorialDone;
  const tipsShown = new Set<string>();
  let tipAge = 0;
  const TIPS: Record<string, string> = {
    move: '👋 Your turn! Blue squares show where you can walk. Tap one to move next to an enemy.',
    act: '⚔️ Attack is a normal hit. ⚡ Power Move asks a question: get it right for DOUBLE damage!',
    enemy: '👀 Tip: tap an enemy any time to see how far it can reach. Red squares are danger!',
  };
  const showTip = (key: string) => {
    if (!tutorialOn || tipsShown.has(key)) return;
    tipsShown.add(key);
    tipAge = 0;
    tip.hidden = false;
    tip.replaceChildren(h('div', {}, TIPS[key]),
      h('button', { class: 'small', onclick: () => { tip.hidden = true; endTutorial(); } }, 'Skip tips'));
    if (tipsShown.size === Object.keys(TIPS).length) endTutorial(false);
  };
  const endTutorial = (hide = true) => {
    save.flags = { ...save.flags, tutorialDone: true };
    store(save);
    if (hide) tipsShown.add('move').add('act').add('enemy');
  };

  // ---------- tap an enemy to see its reach ----------
  let busyPicking = false;
  board.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest('.unit') as HTMLElement | null;
    const tileEl = ((e.target as HTMLElement).closest('.tile') ?? tileFromPoint(e)) as HTMLElement | null;
    const u = el
      ? b.units.find((v) => sprites.get(v.uid) === el && v.hp > 0)
      : tileEl ? b.units.find((v) => v.hp > 0 && v.x === Number(tileEl.dataset.x) && v.y === Number(tileEl.dataset.y)) : undefined;
    if (!u || u.team !== 'enemy') return;
    if (busyPicking && tiles[u.y][u.x].classList.contains('target')) return;
    tiles.flat().forEach((t) => t.classList.remove('danger'));
    threatTiles(b, u).forEach((c) => tiles[c.y][c.x].classList.add('danger'));
    showInfo(u);
    setTimeout(() => tiles.flat().forEach((t) => t.classList.remove('danger')), 2200);
  });

  // ---------- turns ----------
  const potions = () => ITEM_LIST.filter((it) => it.slot === 'potion' && count(save, it.id) > 0);
  async function allyTurn(u: Unit, fresh = true) {
    if (fresh) camReset(); // keep the whole board in view while the kid picks a square
    if (fresh && perkName(u, 'regen') && u.hp < u.maxHp) {
      const amt = Math.min(3, u.maxHp - u.hp);
      u.hp += amt;
      showHits([{ target: u, amount: amt, kind: 'heal' }]);
    }
    if (fresh && perkName(u, 'mpRegen')) gainMp(u, 1);
    const start = { x: u.x, y: u.y };
    let moved = false;
    tiles[u.y][u.x].classList.add('active');
    if (++tipAge >= 2) tip.hidden = true;
    /** Let the player move. Returns false if they chose to act first. */
    const doMove = async (after: boolean): Promise<boolean> => {
      showTip('move');
      const btn = h('button', { class: after ? '' : 'act-first' }, after ? '⏸ Stay here' : '⚔️ Act first, move after');
      actions.replaceChildren(h('div', { class: 'hint' }, after ? 'Now you can move. Tap a blue square, or stay here.' : 'Tap a blue square to move (or your own square to stay).'), btn);
      const dest = await pickTile(reachable(b, u), 'move', [btn]);
      clearMarks();
      tiles[u.y][u.x].classList.add('active');
      if (!dest) return after;
      if (dest.x !== u.x || dest.y !== u.y) { faceTowards(u, dest); face(u, dest.x - u.x); u.x = dest.x; u.y = dest.y; sfx.step(); draw(); }
      return true;
    };
    moved = await doMove(false);
    await wait(150);
    if (targetsFrom(b, u, u).length) showTip('act');
    for (;;) {
      const r = await act();
      if (r === 'wait') return;
      if (r === 'undo') { u.x = start.x; u.y = start.y; draw(); moved = await doMove(false); continue; }
      if (r === 'move') { moved = await doMove(false); continue; }
      if (!moved && u.hp > 0 && !outcome(b)) { await wait(250); await doMove(true); }
      return;
    }

    async function act(): Promise<'acted' | 'wait' | 'undo' | 'move'> {
    for (;;) {
      const targets = targetsFrom(b, u, u);
      const downs = revivable(b, u);
      const choice = await choose([
        ...downs.map((t) => ({ label: `💖 Revive ${t.def.name} (💤${t.ko})`, value: `revive:${t.uid}`, cls: 'revive' })),
        { label: '⚔️ Attack', value: 'attack', disabled: !targets.length },
        { label: `⚡ ${u.def.power.name}: answer to power up`, value: 'power', disabled: !targets.length, cls: 'power' },
        ...(skillsOf(u).length ? [{ label: `📖 Skills (${skillsOf(u).length})`, value: 'skills', cls: 'skills' }] : []),
        { label: '🛡️ Guard: block more', value: 'guard', cls: 'guard' },
        { label: '🧘 Focus: answer for MP', value: 'focus', disabled: (u.mp ?? 0) >= (u.maxMp ?? 0), cls: 'focus' },
        { label: `🧪 Potion (${potions().reduce((n, it) => n + count(save, it.id), 0)})`, value: 'item', disabled: !potions().length },
        moved ? { label: start.x === u.x && start.y === u.y ? '↩️ Move again' : '↩️ Undo move', value: 'undo' } : { label: '👣 Move first', value: 'move' },
        { label: '⏸ Wait', value: 'wait' },
      ]);
      if (choice === 'wait') return 'wait';
      if (choice === 'move') return 'move';
      if (choice === 'skills') {
        const pick = await choose([
          ...skillsOf(u).map((s) => {
            const usable = skillTargets(b, u, s).length > 0;
            const poor = (u.mp ?? 0) < s.mp;
            return { label: `${s.emoji} ${s.name} · ${s.mp} MP`, value: s.id, cls: s.element ? 'power' : 'skills', disabled: poor || !usable,
              sub: poor ? `Needs ${s.mp} MP. Focus to get more.` : !usable ? `Nobody in reach (${skillRange(b, u, s)} squares).` : s.desc };
          }),
          { label: '✖ Back', value: 'back' },
        ]);
        const s = skillsOf(u).find((k) => k.id === pick);
        if (!s) continue;
        let target: Unit = u;
        if (s.aim !== 'self') {
          const options = skillTargets(b, u, s);
          const cancel = h('button', {}, '✖ Back');
          actions.replaceChildren(h('div', { class: 'hint' }, `${s.emoji} ${s.name}: ${s.aim === 'enemy' ? 'tap a red enemy' : s.aim === 'fallen' ? 'tap a knocked-out friend' : 'tap a green friend'}.`), cancel);
          const at = await pickTile(options, s.aim === 'enemy' ? 'target' : 'help', [cancel]);
          if (!at) continue;
          target = options.find((t) => t.x === at.x && t.y === at.y)!;
        }
        actions.replaceChildren();
        await useSkill(u, s, target);
        return 'acted';
      }
      if (choice === 'guard') {
        u.guard = true;
        sfx.click();
        say(`🛡️ ${u.def.name} guards and will block more until their next turn.`);
        draw();
        return 'acted';
      }
      if (choice.startsWith('revive:')) {
        const t = b.units.find((v) => v.uid === Number(choice.slice(7)))!;
        const q = pickFor(Math.random, save);
        const { right } = await ask(q, `Revive ${t.def.name}`, tutorHooks(save, q, { place: 'revive', land: save.country }));
        asked++;
        if (right) { correct++; xp[u.key!] += XP.correct; }
        recordFor(save, q, right);
        const hp = revive(t, right);
        sfx.heal();
        if (fancy) fx(t, 'heal', true);
        say(right ? `💖 ${u.def.name} revives ${t.def.name} with ${hp} HP!` : `💖 ${u.def.name} revives ${t.def.name}, but only a little (${hp} HP).`);
        draw();
        store(save);
        return 'acted';
      }
      if (choice === 'focus') {
        const q = pickFor(Math.random, save);
        const { right } = await ask(q, 'Focus (+MP)', tutorHooks(save, q, { place: 'focus', land: save.country }));
        asked++;
        if (right) { correct++; xp[u.key!] += XP.correct; }
        recordFor(save, q, right);
        sfx.heal();
        gainMp(u, right ? FOCUS_GAIN.right : FOCUS_GAIN.wrong);
        say(`${u.def.name} focuses and gains MP.`);
        store(save);
        return 'acted';
      }
      if (choice === 'item') {
        const pick = await choose([
          ...potions().map((it) => ({
            label: `${it.emoji} ${it.name}: ${[it.stats.hp ? `+${it.stats.hp} ❤️` : '', it.stats.mp ? `+${it.stats.mp} MP` : '', it.ward ? '🔮 Ward' : ''].filter(Boolean).join(', ')} (${count(save, it.id)})`,
            value: it.id,
            disabled: !it.ward && !(it.stats.hp && u.hp < u.maxHp) && !(it.stats.mp && (u.mp ?? 0) < (u.maxMp ?? 0)),
          })),
          { label: '✖ Back', value: 'back' },
        ]);
        if (pick === 'back') continue;
        const it = ITEMS[pick];
        save.inventory![pick] -= 1;
        if (!save.inventory![pick]) delete save.inventory![pick];
        if (it.stats.hp) {
          const amt = Math.min(u.maxHp - u.hp, it.stats.hp);
          u.hp += amt;
          if (amt) showHits([{ target: u, amount: amt, kind: 'heal' }]);
        }
        if (it.stats.mp) { sfx.heal(); gainMp(u, it.stats.mp); }
        // 4: one count goes at the end of this (the drinker's own) turn, like self-cast ward skills
        if (it.ward) { sfx.heal(); addStatus(u, 'ward', 4); float(u, '🔮 Ward', 'status'); draw(); }
        say(`${u.def.name} uses a ${it.name}.`);
        store(save);
        return 'acted';
      }
      if (choice === 'undo') return 'undo';
      const cancel = h('button', {}, '✖ Back');
      actions.replaceChildren(h('div', { class: 'hint' }, 'Tap a red enemy to target.'), cancel);
      const pos = await pickTile(targets, 'target', [cancel]);
      if (!pos) continue;
      const target = targets.find((t) => t.x === pos.x && t.y === pos.y)!;
      let right = false, hinted = false;
      if (choice === 'power') {
        sfx.power();
        const q = pickFor(Math.random, save);
        ({ right, hinted } = await ask(q, u.def.power.name, tutorHooks(save, q, { place: 'battle', land: save.country, move: u.def.power.name }), whoArt(u)));
        asked++;
        if (right) { correct++; xp[u.key!] += XP.correct; gainMp(u, 1); }
        recordFor(save, q, right);
        store(save);
      }
      const powered = choice === 'power' && right;
      await animateAttack(u, target, choice === 'power' ? u.def.power : undefined);
      const hits = resolveAttack(b, u, target, { power: choice === 'power', correct: right, hinted });
      say(choice === 'power'
        ? `${u.def.name} uses ${u.def.power.name}${powered ? ' at FULL POWER' : ''}!`
        : `${u.def.name} attacks ${target.def.name}.`);
      burst(target, u.def.power.effect, powered, choice === 'power' ? u.def.power.element : undefined);
      showHits(hits, powered);
      xp[u.key!] += XP.ko * hits.filter((r) => r.kind === 'damage' && r.target.hp <= 0 && r.target.team === 'enemy').length;
      if (powered) await wait(350);
      if (right && u.def.power.effect === 'stun' && target.hp > 0) say(`${target.def.name} is stunned!`);
      return 'acted';
    }
    }
  }

  async function enemyTurn(u: Unit) {
    const plan = planEnemyTurn(b, u, settings().aiLevel);
    focus([u], 1.25);
    tiles[u.y][u.x].classList.add('active');
    await wait(300);
    if (plan.move.x !== u.x || plan.move.y !== u.y) { sfx.step(); faceTowards(u, plan.move); face(u, plan.move.x - u.x); }
    u.x = plan.move.x; u.y = plan.move.y;
    draw();
    await wait(350);
    if (plan.target) {
      await animateAttack(u, plan.target);
      const hits = resolveAttack(b, u, plan.target, { power: false, correct: false });
      say(`${u.def.name} attacks ${plan.target.def.name}.`);
      burst(plan.target, 'none', false);
      showHits(hits);
      const spikes = perkName(plan.target, 'thorns'), back = perkName(plan.target, 'counter');
      if (spikes && u.hp > 0) {
        await wait(250);
        const amt = Math.min(u.hp, 2);
        u.hp -= amt;
        say(`${plan.target.def.name}'s ${spikes} hurts ${u.def.name}!`);
        showHits([{ target: u, amount: amt, kind: 'damage' }]);
      }
      if (back && u.hp > 0 && plan.target.hp > 0 && dist(u, plan.target) === 1) {
        await wait(350);
        say(`🤺 ${back}! ${plan.target.def.name} hits back.`);
        await animateAttack(plan.target, u);
        const hit = landHit(b, plan.target, u, 0.6);
        burst(u, 'none', false);
        showHits([hit]);
        if (u.hp <= 0) xp[plan.target.key!] += XP.ko;
      }
      await wait(400);
    }
    clearMarks();
    showTip('enemy');
  }

  draw();
  if (camOn()) {
    // Intro sweep: look at the enemies, then come back to the team.
    const foes = b.units.filter((u) => u.team === 'enemy');
    focus(foes, 1.5, 0);
    setTimeout(() => camReset(1600), 900);
  }
  await dialogue(def.intro, screen);

  /** One whole turn. Borrowed turns follow the same guard and effect rules, but skip the once-a-round passive bonuses. */
  const takeTurn = async (u: Unit, list: Unit[], fresh = true): Promise<void> => {
    drawOrder(list, u);
    showInfo(u);
    u.guard = false;
    const ticks = statusStart(u);
    if (ticks.length) {
      say(ticks.map((t) => (t.kind === 'heal' ? `🌱 ${u.def.name} regrows ${t.amount} HP.` : `🔥 ${u.def.name} burns for ${t.amount}.`)).join(' '));
      showHits(ticks);
      await wait(400);
    }
    if (u.stunned) {
      u.stunned = false;
      say(`${u.def.name} is stunned and skips a turn.`);
      statusEnd(u);
      draw();
      await wait(600);
      return;
    }
    if (u.team === 'ally') await allyTurn(u, fresh);
    else await enemyTurn(u);
    statusEnd(u);
    draw();
    clearMarks();
    await checkPhases();
  };

  while (!outcome(b)) {
    const list = turnOrder(b);
    for (const u of list) {
      if (u.hp <= 0 || outcome(b)) continue;
      await takeTurn(u, list);
      // Borrowed Time: the chosen friend goes again before anyone else.
      const again = extraTurn as Unit | null;
      extraTurn = null;
      if (again && again.hp > 0 && !outcome(b)) await takeTurn(again, list, false);
    }
    // End of a full round: knocked-out teammates get closer to falling.
    for (const u of b.units) {
      if (u.hp > 0 || !(u.ko ?? 0) || outcome(b)) continue;
      if (koFresh.has(u.uid)) { koFresh.delete(u.uid); continue; }
      u.ko!--;
      if (u.ko === 0) {
        u.ko = undefined;
        u.fallen = true;
        say(hard && u.key !== 'hero'
          ? `🕊️ ${u.def.name} was not revived in time and has left your team for good.`
          : `🕊️ ${u.def.name} was not revived in time and is out for the rest of this battle.`);
      } else say(`💤 ${u.def.name} can still be revived: ${u.ko} turn${u.ko === 1 ? '' : 's'} left.`);
    }
    draw();
  }

  const won = outcome(b) === 'win';
  for (const id of allyIds) xp[id] += won ? XP.win : XP.loss;
  for (const u of b.units) if (u.key) setMp(save, u.key, u.mp ?? 0);
  store(save);
  actions.replaceChildren();
  (won ? sfx.victory : sfx.defeat)();
  await wait(400);
  if (won) await dialogue(def.outro, screen);
  else await dialogue(LOSE_LINES, screen);
  const fallen = b.units.filter((u) => u.fallen && u.key && u.key !== 'hero').map((u) => u.key!);
  return { won, correct, asked, xp, fallen };
}
