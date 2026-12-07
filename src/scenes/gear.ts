import { ANIMALS, UnitDef } from '../data/units';
import { baseDefFor, levelFor, variantOf } from '../growth';
import { EQUIP_SLOTS, EquipSlot, applyGear, buy, canBuy, canCraft, canEquip, canUpgrade, count, craft, ensureGear, equip, maxMp, upgrade } from '../gear/gear';
import { BASE_MP, ITEMS, ITEM_LIST, Item, StatKey } from '../gear/items';
import { Save, store } from '../state';
import { h, modal, mount } from '../ui';

type Tab = 'team' | 'bag' | 'craft' | 'shop';
let tab: Tab = 'team';
let note = '';

const STAT_ICON: Record<StatKey, string> = { hp: '❤️', atk: '⚔️', def: '🛡️', move: '👣', speed: '💨', range: '🎯', mp: 'MP' };
const SLOT_LABEL: Record<EquipSlot, string> = { weapon: '⚔️ Weapon', armor: '🛡️ Armor', charm: '✨ Charm' };
const ORDER: StatKey[] = ['hp', 'atk', 'def', 'move', 'speed', 'range', 'mp'];

const fmt = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const statText = (it: Item) =>
  ORDER.filter((k) => it.stats[k]).map((k) => `${fmt(it.stats[k]!)} ${STAT_ICON[k]}`).join('  ');
const costText = (c: NonNullable<Item['recipe']>) =>
  [c.wood ? `🪵${c.wood}` : '', c.herbs ? `🌿${c.herbs}` : '', c.iron ? `⛓️${c.iron}` : '', c.gold ? `💰${c.gold}` : '']
    .filter(Boolean).join(' ');

interface Member { id: string; def: UnitDef }
const members = (s: Save): Member[] => [
  { id: 'hero', def: baseDefFor(s, 'hero') },
  ...s.party.filter((id) => ANIMALS[id]).map((id) => ({ id, def: baseDefFor(s, id) })),
];

export function gearScreen(s: Save, back: () => void): void {
  ensureGear(s);
  const change = (msg = '') => { note = msg; store(s); gearScreen(s, back); };

  const tabs = h('div', { class: 'gear-tabs', role: 'tablist' },
    ...([['team', '🧒 Team'], ['bag', '🎒 Bag'], ['craft', '🔨 Craft'], ['shop', '💰 Shop']] as [Tab, string][]).map(([t, label]) =>
      h('button', { class: t === tab ? 'primary' : '', role: 'tab', 'aria-selected': t === tab, onclick: () => { tab = t; note = ''; gearScreen(s, back); } }, label)));

  const body = tab === 'team' ? teamTab(s, change) : tab === 'bag' ? bagTab(s, change)
    : tab === 'craft' ? craftTab(s, change) : shopTab(s, change);

  mount(h('div', { class: 'scene academy-bg gear' },
    h('div', { class: 'hud' },
      h('b', {}, '🎒 Gear & Crafting'),
      h('span', {}, `💰 ${s.gold}`),
      h('span', {}, `🪵 ${s.supplies.wood} 🌿 ${s.supplies.herbs} ⛓️ ${s.supplies.iron}`)),
    tabs,
    h('div', { class: 'gear-note', 'aria-live': 'polite' }, note),
    body,
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: back }, '◂ Back'))));
}

function statBlock(base: UnitDef, eq: Parameters<typeof applyGear>[1]): HTMLElement {
  const g = applyGear(base, eq);
  const cell = (k: StatKey, b: number, total: number) => {
    const d = total - b;
    return h('div', { class: 'stat' }, STAT_ICON[k], ' ', String(total),
      d ? h('span', { class: d > 0 ? 'up' : 'down' }, ` (${fmt(d)})`) : null);
  };
  const mpTotal = maxMp(eq);
  return h('div', { class: 'stat-block' },
    cell('hp', base.hp, g.hp), cell('atk', base.atk, g.atk), cell('def', base.def, g.def),
    cell('move', base.move, g.move), cell('speed', base.speed, g.speed), cell('range', base.range, g.range),
    cell('mp', BASE_MP, mpTotal));
}

function teamTab(s: Save, change: (m?: string) => void): HTMLElement {
  return h('div', { class: 'gear-team' }, ...members(s).map(({ id, def }) => {
    const eq = s.equipment?.[id];
    const slots = EQUIP_SLOTS.map((slot) => {
      const it = eq?.[slot] ? ITEMS[eq[slot]!] : undefined;
      return h('button', { class: `slot ${it ? '' : 'empty'}`, 'aria-label': `${def.name} ${slot}`, onclick: () => picker(s, id, def, slot, change) },
        h('span', { class: 'slot-label' }, SLOT_LABEL[slot]),
        it ? h('span', { class: 'slot-item' }, `${it.emoji} ${it.name}`) : h('span', { class: 'slot-item' }, '＋ empty'));
    });
    return h('div', { class: 'card char-card' },
      h('div', { class: 'char-head' },
        h('span', { class: `portrait-big tier-${variantOf(s, id)?.tier ?? 'common'}`, style: variantOf(s, id)?.filter ? `filter:${variantOf(s, id)!.filter}` : '' }, def.emoji),
        h('div', {}, h('b', {}, def.name), h('div', { class: 'sub' }, `Lv ${levelFor(s, id)} · ${variantOf(s, id)?.tier !== 'common' && variantOf(s, id) ? variantOf(s, id)!.name + ' · ' : ''}${def.role}`))),
      h('div', { class: 'slots' }, ...slots),
      statBlock(def, eq));
  }));
}

function picker(s: Save, unitId: string, def: UnitDef, slot: EquipSlot, change: (m?: string) => void): void {
  const cur = s.equipment?.[unitId]?.[slot];
  const curDef = applyGear(def, s.equipment?.[unitId]);
  const m = modal();
  const close = () => m.close();
  const options = ITEM_LIST.filter((it) => it.slot === slot && canEquip(it, unitId) && (count(s, it.id) > 0));
  const diffs = (it: Item) => {
    const eq = { ...(s.equipment?.[unitId] ?? {}), [slot]: it.id };
    const next = applyGear(def, eq);
    const parts: (Node | string)[] = [];
    (['hp', 'atk', 'def', 'move', 'speed', 'range'] as const).forEach((k) => {
      const d = next[k] - curDef[k];
      if (d) parts.push(h('span', { class: d > 0 ? 'up' : 'down' }, `${fmt(d)} ${STAT_ICON[k]} `));
    });
    const dm = maxMp(eq) - maxMp(s.equipment?.[unitId]);
    if (dm) parts.push(h('span', { class: dm > 0 ? 'up' : 'down' }, `${fmt(dm)} MP`));
    return parts.length ? parts : ['no change'];
  };
  m.el.append(
    h('h3', {}, `${def.emoji} ${def.name}: ${SLOT_LABEL[slot]}`),
    h('div', { class: 'picker' },
      ...options.map((it) => h('button', { class: 'pick' + (it.id === cur ? ' current' : ''), onclick: () => {
        equip(s, unitId, slot, it.id); close(); change(`${def.name} equipped ${it.name}.`);
      } }, h('b', {}, `${it.emoji} ${it.name}`, ` ×${count(s, it.id)}`), h('div', { class: 'sub' }, ...diffs(it)))),
      options.length === 0 ? h('p', { class: 'sub' }, 'Nothing to equip here yet. Craft or buy some gear!') : null),
    h('div', { class: 'row' },
      cur ? h('button', { onclick: () => { equip(s, unitId, slot, undefined); close(); change('Unequipped.'); } }, 'Unequip') : null,
      h('button', { class: 'primary', onclick: close }, 'Close')));
}

const itemCard = (it: Item, extra: (Node | null)[], owned?: number) =>
  h('div', { class: 'card item-card' },
    h('div', { class: 'item-head' },
      h('span', { class: 'big-emoji' }, it.emoji),
      h('div', {}, h('b', {}, it.name, owned !== undefined ? ` ×${owned}` : ''),
        h('div', { class: 'sub' }, `${statText(it)} · ${it.for === 'any' ? 'anyone' : it.for === 'hero' ? 'hero' : 'animals'}`))),
    h('div', { class: 'fact' }, `📜 ${it.fact}`),
    ...extra);

function bagTab(s: Save, change: (m?: string) => void): HTMLElement {
  void change;
  const owned = ITEM_LIST.filter((it) => count(s, it.id) > 0);
  return h('div', { class: 'gear-grid' },
    ...(owned.length ? owned.map((it) => itemCard(it, [], count(s, it.id)))
      : [h('p', { class: 'sub' }, 'Your bag is empty. Craft or buy something!')]));
}

function craftTab(s: Save, change: (m?: string) => void): HTMLElement {
  const ups: Node[] = [];
  for (const { id, def } of members(s)) {
    for (const slot of EQUIP_SLOTS) {
      const cur = s.equipment?.[id]?.[slot];
      const next = cur ? ITEMS[ITEMS[cur].upgradesTo ?? ''] : undefined;
      if (!cur || !next) continue;
      ups.push(h('div', { class: 'card item-card' },
        h('b', {}, `${def.emoji} ${def.name}: ${ITEMS[cur].emoji} ${ITEMS[cur].name} → ${next.emoji} ${next.name}`),
        h('div', { class: 'sub' }, `${statText(next)} · cost ${costText(next.recipe ?? {})}`),
        h('button', { class: 'primary', disabled: !canUpgrade(s, id, slot), onclick: () => {
          if (upgrade(s, id, slot)) change(`${def.name} upgraded to ${next.name}!`);
        } }, '⬆️ Upgrade')));
    }
  }
  return h('div', {},
    h('h3', {}, '⬆️ Upgrade equipped gear'),
    h('div', { class: 'gear-grid' }, ...(ups.length ? ups : [h('p', { class: 'sub' }, 'Nothing equipped can be upgraded yet.')])),
    h('h3', {}, '🔨 Recipes'),
    h('div', { class: 'gear-grid' }, ...ITEM_LIST.filter((it) => it.recipe).map((it) =>
      itemCard(it, [
        h('div', { class: 'sub' }, `Cost: ${costText(it.recipe!)}`),
        h('button', { class: 'primary', disabled: !canCraft(s, it.id), onclick: () => { if (craft(s, it.id)) change(`Crafted ${it.name}!`); } }, '🔨 Craft'),
      ], count(s, it.id)))));
}

function shopTab(s: Save, change: (m?: string) => void): HTMLElement {
  return h('div', { class: 'gear-grid' }, ...ITEM_LIST.map((it) =>
    itemCard(it, [
      h('button', { class: 'primary', disabled: !canBuy(s, it.id), onclick: () => { if (buy(s, it.id)) change(`Bought ${it.name}.`); } }, `Buy 💰 ${it.price}`),
    ], count(s, it.id))));
}
