import { ENEMIES, UnitDef } from '../data/units';
import { BattleDef, LOSE_LINES, PHASES } from '../data/world';
import {
  Battle, Unit, outcome, terrainNote, planEnemyTurn, reachable, resolveAttack, targetsFrom, turnOrder, HitResult, threatTiles,
} from '../battle/logic';
import { Effect } from '../data/units';
import { reducedMotion, settings, setSetting } from '../settings';
import { sfx } from '../sfx';
import { pickFor, recordFor } from '../parent';
import { Save, store } from '../state';
import { h, mount, wait, dialogue } from '../ui';
import { ask } from './question';
import { count, ensureGear } from '../gear/gear';
import { XP, levelFor, unitDefFor, variantOf } from '../growth';
import { hasSprite, spriteSvg } from '../art/sprites';
import { HERB_POTION, MP_TONIC, ITEMS } from '../gear/items';
import { FOCUS_GAIN, POWER_COST, getMp, mpMax, setMp, teamIds } from '../mp';
import { dist } from '../battle/logic';

export interface BattleResult {
  won: boolean;
  correct: number;
  asked: number;
  /** XP earned by each teammate id. */
  xp: Record<string, number>;
}

export async function runBattle(save: Save, def: BattleDef): Promise<BattleResult> {
  let uid = 0;
  const make = (d: UnitDef, team: 'ally' | 'enemy', x: number, y: number): Unit =>
    ({ uid: uid++, def: d, team, x, y, hp: d.hp, maxHp: d.hp, stunned: false });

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
  allyIds.forEach((id, i) => {
    const u = b.units[i];
    u.key = id;
    u.maxMp = mpMax(save, id);
    u.mp = getMp(save, id);
  });

  let correct = 0, asked = 0;
  const xp: Record<string, number> = Object.fromEntries(allyIds.map((id) => [id, 0]));
  const special = (u: Unit) => (u.key && u.key !== 'hero' ? variantOf(save, u.key)?.special : undefined);

  // ---------- view ----------
  const fancy = settings().graphics !== 'simple';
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
      const tile = h('div', { class: `tile ${cls}`, 'data-x': x, 'data-y': y }, deco ? h('span', { class: 'deco' }, deco) : '');
      tiles[y].push(tile);
      board.append(tile);
    }
  }
  const artFor = (u: Unit) => (fancy && hasSprite(u.def.id)
    ? spriteSvg(u.def.id, { role: save.heroRole ?? 'squire', grown: !!save.flags?.grownUp }) : '');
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
  const sprites = new Map<number, HTMLElement>();
  /** In the tilted view, units stand in a flat layer above the board, placed over their tile. */
  const layer = fancy ? h('div', { class: 'units-layer' }) : board;
  const stage = h('div', { class: `stage${fancy ? ' tilt' : ''}` }, board, ...(fancy ? [layer] : []));
  const project = (fx: number, fy: number) => {
    const sr = stage.getBoundingClientRect();
    const cx = Math.max(0, Math.min(b.w - 1, fx)), cy = Math.max(0, Math.min(b.h - 1, fy));
    const x0 = Math.floor(cx), y0 = Math.floor(cy), x1 = Math.min(b.w - 1, x0 + 1), y1 = Math.min(b.h - 1, y0 + 1);
    const c = (x: number, y: number) => {
      const r = tiles[y][x].getBoundingClientRect();
      return { x: r.left + r.width / 2 - sr.left, y: r.top + r.height * 0.6 - sr.top, w: r.width, h: r.height };
    };
    const tx = cx - x0, ty = cy - y0;
    const lerp = (p: ReturnType<typeof c>, q: ReturnType<typeof c>, t: number) =>
      ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, w: p.w + (q.w - p.w) * t, h: p.h + (q.h - p.h) * t });
    return lerp(lerp(c(x0, y0), c(x1, y0), tx), lerp(c(x0, y1), c(x1, y1), tx), ty);
  };
  const tileBase = () => tiles[b.h - 1][0].offsetWidth || 1;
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
  const addSprite = (u: Unit) => {
    const el = h('div', { class: `unit ${u.team}` },
      h('span', { class: 'ushadow' }),
      artFor(u) ? h('span', { class: 'emoji has-art', html: artFor(u) }) : h('span', { class: 'emoji' }, u.def.emoji),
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
      const el = sprites.get(u.uid)!;
      const em = el.querySelector('.emoji') as HTMLElement;
      if (artFor(u)) em.innerHTML = artFor(u); else em.textContent = u.def.emoji;
      el.classList.add('phase2');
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
      el.classList.toggle('dead', u.hp <= 0);
      el.classList.toggle('stunned', u.stunned);
      (el.querySelector('.hpfill') as HTMLElement).style.width = `${(100 * u.hp) / u.maxHp}%`;
      const mpf = el.querySelector('.mpfill') as HTMLElement | null;
      if (mpf && u.maxMp) mpf.style.width = `${(100 * (u.mp ?? 0)) / u.maxMp}%`;
    }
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
  const burst = (u: Unit, effect: Effect, powered: boolean) => {
    const el = h('span', { class: `burst${powered ? ' powered' : ''}` }, powered ? BURST[effect] : '💥');
    layer.append(el);
    pos(el, u.x, u.y);
    setTimeout(() => el.remove(), 700);
    if (powered && !reducedMotion()) {
      board.classList.add('shake', 'flash');
      setTimeout(() => board.classList.remove('shake', 'flash'), 450);
    }
  };
  const showHits = (hits: HitResult[], powered = false) => {
    if (hits.some((r) => r.kind === 'heal')) sfx.heal();
    if (hits.some((r) => r.kind === 'damage')) (powered ? sfx.bigHit : sfx.hit)();
    for (const r of hits) {
      float(r.target, (r.kind === 'heal' ? '+' : '-') + r.amount, r.kind);
      sprites.get(r.target.uid)!.classList.add(r.kind === 'heal' ? 'healed' : 'hit');
      setTimeout(() => sprites.get(r.target.uid)!.classList.remove('hit', 'healed'), 400);
      if (r.kind === 'damage' && r.target.hp <= 0) say(`${r.target.def.name} is out!`);
    }
    draw();
  };
  const clearMarks = () => tiles.flat().forEach((t) => t.classList.remove('move', 'target', 'active'));
  const showInfo = (u: Unit) => {
    info.replaceChildren(
      h('div', { class: 'who-big' }, `${u.def.emoji} ${u.def.name}`),
      h('div', { class: 'sub' }, `${u.def.species ? u.def.species + ' · ' : ''}${u.def.role} · ❤️ ${u.hp}/${u.maxHp}${u.maxMp ? ` · 🔷 ${u.mp}/${u.maxMp} MP` : ''}`),
      u.team === 'ally' ? h('div', { class: 'sub' }, `⚡ ${u.def.power.name}: ${u.def.power.desc}`) : '',
      special(u) ? h('div', { class: 'sub special' }, `🌟 ${special(u)!.name}: ${special(u)!.desc}`) : '',
      terrainNote(b.map[u.y][u.x]) ? h('div', { class: 'terrain-note' }, `Standing on: ${terrainNote(b.map[u.y][u.x])}`) : '',
    );
  };
  const drawOrder = (list: Unit[], current: Unit) => {
    order.replaceChildren(...list.filter((u) => u.hp > 0).map((u) =>
      h('span', { class: `chip ${u.team}${u === current ? ' now' : ''}` }, u.def.emoji)));
  };

  /** Wait for the player to click one of the given tiles. */
  const pickTile = (cells: { x: number; y: number }[], cls: 'move' | 'target', extra: HTMLElement[] = []) =>
    new Promise<{ x: number; y: number } | null>((resolve) => {
      busyPicking = true;
      const els = cells.map((c) => tiles[c.y][c.x]);
      els.forEach((e) => e.classList.add(cls));
      const handler = (e: Event) => {
        const tile = ((e.target as HTMLElement).closest('.tile, .unit') ?? tileFromPoint(e)) as HTMLElement | null;
        if (!tile) return;
        let x: number, y: number;
        if (tile.classList.contains('unit')) {
          const u = b.units.find((v) => sprites.get(v.uid) === tile && v.hp > 0);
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

  const choose = (opts: { label: string; value: string; disabled?: boolean; cls?: string }[]) =>
    new Promise<string>((resolve) => {
      actions.replaceChildren(...opts.map((o) =>
        h('button', { class: o.cls ?? '', disabled: !!o.disabled, onclick: () => { actions.replaceChildren(); resolve(o.value); } }, o.label)));
    });

  // ---------- attack animations ----------
  const animateAttack = async (u: Unit, target: Unit) => {
    if (reducedMotion()) return;
    const el = sprites.get(u.uid)!;
    if (dist(u, target) > 1) {
      const shot = h('span', { class: 'projectile' }, u.def.flying ? '🪶' : '➹');
      layer.append(shot);
      pos(shot, u.x, u.y);
      const a = project(u.x, u.y), z = project(target.x, target.y);
      shot.style.setProperty('--rot', `${fancy ? Math.atan2(z.y - a.y, z.x - a.x) : Math.atan2(target.y - u.y, target.x - u.x)}rad`);
      void shot.offsetWidth;
      pos(shot, target.x, target.y);
      await wait(260);
      shot.remove();
    } else {
      face(u, target.x - u.x);
      el.style.setProperty('--lx', String(Math.sign(target.x - u.x) * 0.35));
      el.style.setProperty('--ly', String(Math.sign(target.y - u.y) * 0.35));
      el.classList.add('lunge');
      await wait(160);
      el.classList.remove('lunge');
    }
    const t = sprites.get(target.uid)!;
    t.style.setProperty('--kx', String(Math.sign(target.x - u.x) * 0.12));
    t.style.setProperty('--ky', String(Math.sign(target.y - u.y) * 0.12));
  };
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
  async function allyTurn(u: Unit, fresh = true) {
    const sp = special(u);
    if (fresh && sp?.kind === 'regen' && u.hp < u.maxHp) {
      const amt = Math.min(3, u.maxHp - u.hp);
      u.hp += amt;
      showHits([{ target: u, amount: amt, kind: 'heal' }]);
    }
    if (fresh && sp?.kind === 'mpRegen') gainMp(u, 1);
    const start = { x: u.x, y: u.y };
    tiles[u.y][u.x].classList.add('active');
    if (++tipAge >= 2) tip.hidden = true;
    showTip('move');
    actions.replaceChildren(h('div', { class: 'hint' }, 'Tap a blue square to move (or your own square to stay).'));
    const dest = await pickTile(reachable(b, u), 'move');
    if (dest && (dest.x !== u.x || dest.y !== u.y)) { u.x = dest.x; u.y = dest.y; sfx.step(); draw(); }
    await wait(150);
    if (targetsFrom(b, u, u).length) showTip('act');

    for (;;) {
      const targets = targetsFrom(b, u, u);
      const choice = await choose([
        { label: '⚔️ Attack', value: 'attack', disabled: !targets.length },
        { label: `⚡ ${u.def.power.name} · ${POWER_COST} MP`, value: 'power', disabled: !targets.length || (u.mp ?? 0) < POWER_COST, cls: 'power' },
        { label: '🧘 Focus: answer for MP', value: 'focus', disabled: (u.mp ?? 0) >= (u.maxMp ?? 0), cls: 'focus' },
        { label: `🧪 Potion (${count(save, HERB_POTION) + count(save, MP_TONIC)})`, value: 'item', disabled: !count(save, HERB_POTION) && !count(save, MP_TONIC) },
        { label: start.x === u.x && start.y === u.y ? '↩️ Move again' : '↩️ Undo move', value: 'undo' },
        { label: '⏸ Wait', value: 'wait' },
      ]);
      if (choice === 'wait') return;
      if (choice === 'focus') {
        const q = pickFor(Math.random, save);
        const { right } = await ask(q, 'Focus (+MP)');
        asked++;
        if (right) { correct++; xp[u.key!] += XP.correct; }
        recordFor(save, q, right);
        sfx.heal();
        gainMp(u, right ? FOCUS_GAIN.right : FOCUS_GAIN.wrong);
        say(`${u.def.name} focuses and gains MP.`);
        store(save);
        return;
      }
      if (choice === 'item') {
        const pick = await choose([
          { label: `🌿 Herb Potion: +15 ❤️ (${count(save, HERB_POTION)})`, value: HERB_POTION, disabled: !count(save, HERB_POTION) || u.hp >= u.maxHp },
          { label: `🔷 MP Tonic: +5 MP (${count(save, MP_TONIC)})`, value: MP_TONIC, disabled: !count(save, MP_TONIC) || (u.mp ?? 0) >= (u.maxMp ?? 0) },
          { label: '✖ Back', value: 'back' },
        ]);
        if (pick === 'back') continue;
        const it = ITEMS[pick];
        save.inventory![pick] -= 1;
        if (!save.inventory![pick]) delete save.inventory![pick];
        if (it.stats.hp) {
          const amt = Math.min(u.maxHp - u.hp, it.stats.hp);
          u.hp += amt;
          showHits([{ target: u, amount: amt, kind: 'heal' }]);
        }
        if (it.stats.mp) { sfx.heal(); gainMp(u, it.stats.mp); }
        say(`${u.def.name} uses a ${it.name}.`);
        store(save);
        return;
      }
      if (choice === 'undo') {
        u.x = start.x; u.y = start.y; draw();
        return allyTurn(u, false);
      }
      const cancel = h('button', {}, '✖ Back');
      actions.replaceChildren(h('div', { class: 'hint' }, 'Tap a red enemy to target.'), cancel);
      const pos = await pickTile(targets, 'target', [cancel]);
      if (!pos) continue;
      const target = targets.find((t) => t.x === pos.x && t.y === pos.y)!;
      let right = false, hinted = false;
      if (choice === 'power') {
        u.mp = (u.mp ?? 0) - POWER_COST;
        draw();
        sfx.power();
        const q = pickFor(Math.random, save);
        ({ right, hinted } = await ask(q, u.def.power.name));
        asked++;
        if (right) { correct++; xp[u.key!] += XP.correct; }
        recordFor(save, q, right);
        store(save);
      }
      const powered = choice === 'power' && right;
      await animateAttack(u, target);
      const hits = resolveAttack(b, u, target, { power: choice === 'power', correct: right, hinted });
      say(choice === 'power'
        ? `${u.def.name} uses ${u.def.power.name}${powered ? ' at FULL POWER' : ''}!`
        : `${u.def.name} attacks ${target.def.name}.`);
      burst(target, u.def.power.effect, powered);
      showHits(hits, powered);
      xp[u.key!] += XP.ko * hits.filter((r) => r.kind === 'damage' && r.target.hp <= 0 && r.target.team === 'enemy').length;
      if (powered) await wait(350);
      if (right && u.def.power.effect === 'stun' && target.hp > 0) say(`${target.def.name} is stunned!`);
      return;
    }
  }

  async function enemyTurn(u: Unit) {
    const plan = planEnemyTurn(b, u, settings().aiLevel);
    tiles[u.y][u.x].classList.add('active');
    await wait(300);
    if (plan.move.x !== u.x || plan.move.y !== u.y) sfx.step();
    u.x = plan.move.x; u.y = plan.move.y;
    draw();
    await wait(350);
    if (plan.target) {
      await animateAttack(u, plan.target);
      const hits = resolveAttack(b, u, plan.target, { power: false, correct: false });
      say(`${u.def.name} attacks ${plan.target.def.name}.`);
      burst(plan.target, 'none', false);
      showHits(hits);
      if (special(plan.target)?.kind === 'thorns' && u.hp > 0) {
        await wait(250);
        const amt = Math.min(u.hp, 2);
        u.hp -= amt;
        say(`${plan.target.def.name}'s ${special(plan.target)!.name} hurts ${u.def.name}!`);
        showHits([{ target: u, amount: amt, kind: 'damage' }]);
      }
      await wait(400);
    }
    clearMarks();
    showTip('enemy');
  }

  draw();
  await dialogue(def.intro, screen);

  while (!outcome(b)) {
    const list = turnOrder(b);
    for (const u of list) {
      if (u.hp <= 0 || outcome(b)) continue;
      drawOrder(list, u);
      showInfo(u);
      if (u.stunned) {
        u.stunned = false;
        say(`${u.def.name} is stunned and skips a turn.`);
        draw();
        await wait(600);
        continue;
      }
      if (u.team === 'ally') await allyTurn(u);
      else await enemyTurn(u);
      clearMarks();
      await checkPhases();
    }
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
  return { won, correct, asked, xp };
}
