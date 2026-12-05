import { ANIMALS, ENEMIES, HERO, UnitDef } from '../data/units';
import { BattleDef } from '../data/world';
import {
  Battle, Unit, outcome, planEnemyTurn, reachable, resolveAttack, targetsFrom, turnOrder, HitResult,
} from '../battle/logic';
import { nextQuestion, recordAnswer } from '../questions/engine';
import { Save, store } from '../state';
import { h, mount, wait, dialogue } from '../ui';
import { ask } from './question';

export interface BattleResult {
  won: boolean;
  correct: number;
  asked: number;
}

export async function runBattle(save: Save, def: BattleDef): Promise<BattleResult> {
  let uid = 0;
  const make = (d: UnitDef, team: 'ally' | 'enemy', x: number, y: number): Unit =>
    ({ uid: uid++, def: d, team, x, y, hp: d.hp, maxHp: d.hp, stunned: false });

  const allies = [HERO, ...save.party.map((id) => ANIMALS[id])];
  const b: Battle = {
    map: def.map,
    w: def.map[0].length,
    h: def.map.length,
    units: [
      ...allies.map((d, i) => make(d, 'ally', def.allyStarts[i][0], def.allyStarts[i][1])),
      ...def.enemies.map((e) => make(ENEMIES[e.id], 'enemy', e.x, e.y)),
    ],
  };
  const hero = b.units[0];
  hero.def = { ...HERO, name: save.name || 'You' };

  let correct = 0, asked = 0;

  // ---------- view ----------
  const board = h('div', { class: 'board', style: `--w:${b.w};--h:${b.h}` });
  const tiles: HTMLElement[][] = [];
  for (let y = 0; y < b.h; y++) {
    tiles.push([]);
    for (let x = 0; x < b.w; x++) {
      const t = b.map[y][x];
      const cls = t === 'T' ? 'tree' : t === 'R' ? 'rock' : t === '~' ? 'water' : 'grass';
      const deco = t === 'T' ? '🌲' : t === 'R' ? '🪨' : '';
      const tile = h('div', { class: `tile ${cls}`, 'data-x': x, 'data-y': y }, deco);
      tiles[y].push(tile);
      board.append(tile);
    }
  }
  const sprites = new Map<number, HTMLElement>();
  for (const u of b.units) {
    const el = h('div', { class: `unit ${u.team}` },
      h('span', { class: 'emoji' }, u.def.emoji),
      h('span', { class: 'hpbar' }, h('span', { class: 'hpfill' })));
    sprites.set(u.uid, el);
    board.append(el);
  }
  const log = h('div', { class: 'log' });
  const info = h('div', { class: 'info' });
  const actions = h('div', { class: 'actions' });
  const order = h('div', { class: 'order' });
  const panel = h('div', { class: 'panel' }, h('h2', {}, def.name), order, info, actions, log);
  const screen = h('div', { class: 'battle' }, board, panel);
  mount(screen);

  const draw = () => {
    for (const u of b.units) {
      const el = sprites.get(u.uid)!;
      el.style.setProperty('--x', String(u.x));
      el.style.setProperty('--y', String(u.y));
      el.classList.toggle('dead', u.hp <= 0);
      el.classList.toggle('stunned', u.stunned);
      (el.querySelector('.hpfill') as HTMLElement).style.width = `${(100 * u.hp) / u.maxHp}%`;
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
  const showHits = (hits: HitResult[]) => {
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
      h('div', { class: 'sub' }, `${u.def.species ? u.def.species + ' · ' : ''}${u.def.role} · HP ${u.hp}/${u.maxHp}`),
      u.team === 'ally' ? h('div', { class: 'sub' }, `⚡ ${u.def.power.name}: ${u.def.power.desc}`) : '',
    );
  };
  const drawOrder = (list: Unit[], current: Unit) => {
    order.replaceChildren(...list.filter((u) => u.hp > 0).map((u) =>
      h('span', { class: `chip ${u.team}${u === current ? ' now' : ''}` }, u.def.emoji)));
  };

  /** Wait for the player to click one of the given tiles. */
  const pickTile = (cells: { x: number; y: number }[], cls: 'move' | 'target', extra: HTMLElement[] = []) =>
    new Promise<{ x: number; y: number } | null>((resolve) => {
      const els = cells.map((c) => tiles[c.y][c.x]);
      els.forEach((e) => e.classList.add(cls));
      const handler = (e: Event) => {
        const tile = (e.target as HTMLElement).closest('.tile, .unit') as HTMLElement | null;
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

  // ---------- turns ----------
  async function allyTurn(u: Unit) {
    const start = { x: u.x, y: u.y };
    tiles[u.y][u.x].classList.add('active');
    actions.replaceChildren(h('div', { class: 'hint' }, 'Tap a blue square to move (or your own square to stay).'));
    const dest = await pickTile(reachable(b, u), 'move');
    if (dest) { u.x = dest.x; u.y = dest.y; draw(); }
    await wait(150);

    for (;;) {
      const targets = targetsFrom(b, u, u);
      const choice = await choose([
        { label: '⚔️ Attack', value: 'attack', disabled: !targets.length },
        { label: `⚡ ${u.def.power.name}`, value: 'power', disabled: !targets.length, cls: 'power' },
        { label: '↩️ Undo move', value: 'undo', disabled: start.x === u.x && start.y === u.y },
        { label: '⏸ Wait', value: 'wait' },
      ]);
      if (choice === 'wait') return;
      if (choice === 'undo') {
        u.x = start.x; u.y = start.y; draw();
        return allyTurn(u);
      }
      const cancel = h('button', {}, '✖ Back');
      actions.replaceChildren(h('div', { class: 'hint' }, 'Tap a red enemy to target.'), cancel);
      const pos = await pickTile(targets, 'target', [cancel]);
      if (!pos) continue;
      const target = targets.find((t) => t.x === pos.x && t.y === pos.y)!;
      let right = false;
      if (choice === 'power') {
        const q = nextQuestion(Math.random, save.progress);
        right = await ask(q, u.def.power.name);
        asked++;
        if (right) correct++;
        save.progress[q.subject] = recordAnswer(save.progress[q.subject], right);
        store(save);
      }
      const hits = resolveAttack(b, u, target, { power: choice === 'power', correct: right });
      say(choice === 'power'
        ? `${u.def.name} uses ${u.def.power.name}${right ? ' at FULL POWER' : ''}!`
        : `${u.def.name} attacks ${target.def.name}.`);
      showHits(hits);
      if (right && u.def.power.effect === 'stun' && target.hp > 0) say(`${target.def.name} is stunned!`);
      return;
    }
  }

  async function enemyTurn(u: Unit) {
    const plan = planEnemyTurn(b, u);
    tiles[u.y][u.x].classList.add('active');
    await wait(300);
    u.x = plan.move.x; u.y = plan.move.y;
    draw();
    await wait(350);
    if (plan.target) {
      const hits = resolveAttack(b, u, plan.target, { power: false, correct: false });
      say(`${u.def.name} attacks ${plan.target.def.name}.`);
      showHits(hits);
      await wait(400);
    }
    clearMarks();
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
    }
  }

  const won = outcome(b) === 'win';
  actions.replaceChildren();
  await wait(400);
  if (won) await dialogue(def.outro, screen);
  else await dialogue([{ who: 'Headmaster Oriel', text: 'Every great warrior loses sometimes. Rest at the Academy and try again!' }], screen);
  return { won, correct, asked };
}
