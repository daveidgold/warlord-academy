import { ANIMALS, UnitDef } from '../data/units';
import { baseDefFor, jobOf, unitDefFor, levelFor, variantOf } from '../growth';
import { FAV_BONUS, isMagicWeapon } from '../data/jobs';
import { EQUIP_SLOTS, EquipSlot, afterPaying, buy, canBuy, canCraft, canEquip, canUpgrade, canUpgradeItem, count, craft, ensureGear, equip, maxMp, upgrade, upgradeItem } from '../gear/gear';
import { BASE_MP, ITEMS, ITEM_LIST, Item, StatKey } from '../gear/items';
import { Save, store } from '../state';
import { confetti, h, modal, mount } from '../ui';
import { sfx } from '../sfx';

type Tab = 'team' | 'bag' | 'craft' | 'shop';
let tab: Tab = 'team';
let note = '';

const STAT_ICON: Record<StatKey, string> = { hp: '❤️', atk: '⚔️', def: '🛡️', move: '👣', speed: '💨', range: '🎯', mp: 'MP', mag: '🔮' };
const SLOT_LABEL: Record<EquipSlot, string> = { weapon: '⚔️ Weapon', armor: '🛡️ Armor', charm: '✨ Charm' };
const ORDER: StatKey[] = ['hp', 'atk', 'def', 'move', 'speed', 'range', 'mag', 'mp'];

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

type Eq = NonNullable<Save['equipment']>[string];
/** Real battle stats with this gear on: talents and the favourite-weapon bonus count too. */
const statsWith = (s: Save, id: string, eq: Eq = {}): UnitDef => unitDefFor({ ...s, equipment: { ...s.equipment, [id]: eq } }, id);

function statBlock(s: Save, id: string): HTMLElement {
  const eq = s.equipment?.[id];
  const base = statsWith(s, id), g = statsWith(s, id, eq);
  const cell = (k: StatKey, b: number, total: number) => {
    const d = total - b;
    return h('div', { class: 'stat' }, STAT_ICON[k], ' ', String(total),
      d ? h('span', { class: d > 0 ? 'up' : 'down' }, ` (${fmt(d)})`) : null);
  };
  const mpTotal = maxMp(eq);
  return h('div', { class: 'stat-block' },
    cell('hp', base.hp, g.hp), cell('atk', base.atk, g.atk), cell('def', base.def, g.def),
    cell('move', base.move, g.move), cell('speed', base.speed, g.speed), cell('range', base.range, g.range),
    ...(g.mag ? [cell('mag', base.mag ?? 0, g.mag)] : []),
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
      statBlock(s, id));
  }));
}

function picker(s: Save, unitId: string, def: UnitDef, slot: EquipSlot, change: (m?: string) => void): void {
  const cur = s.equipment?.[unitId]?.[slot];
  const curDef = statsWith(s, unitId, s.equipment?.[unitId]);
  const m = modal();
  const close = () => m.close();
  const options = ITEM_LIST.filter((it) => it.slot === slot && canEquip(it, unitId) && (count(s, it.id) > 0));
  const diffs = (it: Item) => {
    const eq = { ...(s.equipment?.[unitId] ?? {}), [slot]: it.id };
    const next = statsWith(s, unitId, eq);
    const parts: (Node | string)[] = [];
    (['hp', 'atk', 'def', 'move', 'speed', 'range', 'mag'] as const).forEach((k) => {
      const d = (next[k] ?? 0) - (curDef[k] ?? 0);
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
      } }, h('b', {}, `${it.emoji} ${it.name}`, ` ×${count(s, it.id)}`), h('div', { class: 'sub' }, ...diffs(it)),
        it.kind && it.kind === jobOf(s, unitId).fav ? h('div', { class: 'sub fav' }, favText(s, unitId)) : null)),
      options.length === 0 ? h('p', { class: 'sub' }, 'Nothing to equip here yet. Craft or buy some gear!') : null),
    h('div', { class: 'row' },
      cur ? h('button', { onclick: () => { equip(s, unitId, slot, undefined); close(); change('Unequipped.'); } }, 'Unequip') : null,
      h('button', { class: 'primary', onclick: close }, 'Close')));
}

const favText = (s: Save, unitId: string) => {
  const j = jobOf(s, unitId);
  return `💛 ${j.name} favourite: +${isMagicWeapon(j.fav) ? `${FAV_BONUS.mag} 🔮` : `${FAV_BONUS.atk} ⚔️`} `;
};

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

type Cost = NonNullable<Item['recipe']>;
const RES_ICON = { gold: '💰', wood: '🪵', herbs: '🌿', iron: '⛓️' } as const;
const RES_NAME = { gold: 'gold', wood: 'wood', herbs: 'herbs', iron: 'iron' } as const;

/** Stat lines "⚔️ 1 → 3" comparing two items (or nothing → item). */
function compareRows(from: Item | undefined, to: Item): HTMLElement {
  const rows = ORDER.filter((k) => from?.stats[k] || to.stats[k]).map((k) => {
    const a = from?.stats[k] ?? 0, b = to.stats[k] ?? 0;
    return h('div', { class: 'cmp-row' }, h('span', {}, STAT_ICON[k]),
      from ? h('span', { class: 'cmp-old' }, fmt(a)) : null, from ? h('span', {}, '➜') : null,
      h('b', { class: b > a ? 'up' : b < a ? 'down' : '' }, fmt(b)));
  });
  return h('div', { class: 'cmp' }, ...rows);
}

interface Checkout { verb: 'Buy' | 'Craft' | 'Upgrade'; item: Item; from?: Item; cost: Cost; who?: string; doIt: () => boolean; equipNow?: boolean }

/** Step 1: show what you get and what it costs, and ask before paying. */
function checkout(s: Save, c: Checkout, change: (m?: string) => void): void {
  sfx.click();
  const m = modal();
  const pay = afterPaying(s, c.cost);
  const ok = pay.every((p) => p.have >= p.pay);
  m.el.classList.add('checkout');
  m.el.append(
    h('h3', {}, '🧾 Checkout'),
    h('div', { class: 'co-item' },
      c.from ? h('span', { class: 'big-emoji' }, c.from.emoji) : null,
      c.from ? h('span', { class: 'co-arrow' }, '➜') : null,
      h('span', { class: 'big-emoji' }, c.item.emoji),
      h('div', {},
        h('b', {}, c.from ? `${c.from.name} ➜ ${c.item.name}` : c.item.name),
        h('div', { class: 'sub' }, c.verb === 'Upgrade' ? `Upgrade${c.who ? ' for ' + c.who : ''}. Your old one turns into this.`
          : c.verb === 'Craft' ? 'Make a brand new one at the forge.' : 'Buy it from the shop.'))),
    compareRows(c.from, c.item),
    h('div', { class: 'co-bill' },
      h('div', { class: 'co-bill-head' }, h('span', {}, 'You pay'), h('span', {}, 'You have'), h('span', {}, 'Left after')),
      ...pay.map((p) => h('div', { class: 'co-line' + (p.have < p.pay ? ' short' : '') },
        h('span', {}, `${RES_ICON[p.key]} ${p.pay} ${RES_NAME[p.key]}`),
        h('span', {}, String(p.have)),
        h('b', {}, p.have >= p.pay ? String(p.have - p.pay) : `need ${p.pay - p.have} more`)))),
    h('div', { class: 'row' },
      h('button', { onclick: () => m.close() }, '✖ Not now'),
      h('button', { class: 'primary', disabled: !ok, onclick: () => {
        m.close();
        if (!c.doIt()) { change('Not enough to pay for that yet.'); return; }
        change(`${c.verb === 'Upgrade' ? 'Upgraded to' : c.verb === 'Craft' ? 'Crafted' : 'Bought'} ${c.item.name}!`);
        reveal(s, c, change);
      } }, `✅ Pay and ${c.verb.toLowerCase()}`)));
}

/** Step 2: the "you got it" moment, with a chance to equip new gear right away. */
function reveal(s: Save, c: Checkout, change: (m?: string) => void): void {
  sfx.victory();
  confetti(24);
  const m = modal();
  m.el.classList.add('reveal');
  const sparkles = ['✨', '⭐', '✨', '💫', '⭐', '✨'].map((e, i) => {
    const sp = h('span', { class: 'chest-sparkle' }, e);
    sp.style.left = `${8 + i * 16}%`;
    sp.style.animationDelay = `${0.25 + i * 0.08}s`;
    return sp;
  });
  const fresh = c.item.slot !== 'potion' && !c.equipNow;
  const takers = fresh ? members(s).filter((mb) => canEquip(c.item, mb.id)) : [];
  m.el.append(
    h('div', { class: 'reveal-stage' },
      h('div', { class: 'reveal-ring' }),
      c.from ? h('span', { class: 'reveal-old' }, c.from.emoji) : null,
      h('span', { class: 'reveal-item' + (c.from ? ' late' : '') }, c.item.emoji),
      ...sparkles),
    h('h2', { class: 'chest-title' }, c.verb === 'Upgrade' ? `⬆️ Now it's a ${c.item.name}!` : `🎁 You got: ${c.item.name}!`),
    compareRows(c.from, c.item),
    h('div', { class: 'fact' }, `📜 ${c.item.fact}`),
    ...(takers.length ? [h('p', { class: 'sub' }, 'Who should use it? (It only helps once someone has it on.)')] : []),
    h('div', { class: 'row wrap' },
      ...takers.map((mb) => {
        const now = s.equipment?.[mb.id]?.[c.item.slot as EquipSlot];
        return h('button', { class: 'primary', onclick: () => {
          equip(s, mb.id, c.item.slot as EquipSlot, c.item.id); m.close(); sfx.correct();
          change(`${mb.def.name} equipped ${c.item.name}!`);
        } }, `${mb.def.emoji} Give to ${mb.def.name}${now ? ` (swap ${ITEMS[now].emoji})` : ''}`);
      }),
      h('button', { class: takers.length ? '' : 'primary', onclick: () => m.close() }, takers.length ? '🎒 Keep in bag' : '🎉 Awesome!')));
}

function craftTab(s: Save, change: (m?: string) => void): HTMLElement {
  const ups: Node[] = [];
  for (const { id, def } of members(s)) {
    for (const slot of EQUIP_SLOTS) {
      const cur = s.equipment?.[id]?.[slot];
      const next = cur ? ITEMS[ITEMS[cur].upgradesTo ?? ''] : undefined;
      if (!cur || !next) continue;
      ups.push(upCard(`${def.emoji} ${def.name}: `, ITEMS[cur], next, canUpgrade(s, id, slot), () =>
        checkout(s, { verb: 'Upgrade', item: next, from: ITEMS[cur], cost: next.recipe ?? {}, who: def.name, equipNow: true,
          doIt: () => upgrade(s, id, slot) }, change)));
    }
  }
  for (const it of ITEM_LIST) {
    const next = it.upgradesTo ? ITEMS[it.upgradesTo] : undefined;
    if (!next || count(s, it.id) < 1) continue;
    ups.push(upCard(`🎒 In bag (×${count(s, it.id)}): `, it, next, canUpgradeItem(s, it.id), () =>
      checkout(s, { verb: 'Upgrade', item: next, from: it, cost: next.recipe ?? {}, doIt: () => upgradeItem(s, it.id) }, change)));
  }
  return h('div', {},
    h('h3', {}, '⬆️ Upgrade your gear'),
    h('p', { class: 'sub' }, 'Upgrading turns gear you already have into a stronger one.'),
    h('div', { class: 'gear-grid' }, ...(ups.length ? ups : [h('p', { class: 'sub' }, 'Nothing you own can be upgraded yet.')])),
    h('h3', {}, '🔨 Recipes'),
    h('p', { class: 'sub' }, 'Crafting makes a brand new item for your bag.'),
    h('div', { class: 'gear-grid' }, ...ITEM_LIST.filter((it) => it.recipe).map((it) =>
      itemCard(it, [
        h('div', { class: 'sub' }, `Cost: ${costText(it.recipe!)}`),
        h('button', { class: 'primary', disabled: !canCraft(s, it.id), onclick: () =>
          checkout(s, { verb: 'Craft', item: it, cost: it.recipe!, doIt: () => craft(s, it.id) }, change) }, '🔨 Craft…'),
      ], count(s, it.id)))));
}

function upCard(label: string, from: Item, next: Item, can: boolean, go: () => void): HTMLElement {
  return h('div', { class: 'card item-card' },
    h('b', {}, label, `${from.emoji} ${from.name} ➜ ${next.emoji} ${next.name}`),
    compareRows(from, next),
    h('div', { class: 'sub' }, `Cost: ${costText(next.recipe ?? {})}`),
    h('button', { class: 'primary', disabled: !can, onclick: go }, '⬆️ Upgrade…'));
}

function shopTab(s: Save, change: (m?: string) => void): HTMLElement {
  return h('div', { class: 'gear-grid' }, ...ITEM_LIST.map((it) =>
    itemCard(it, [
      h('button', { class: 'primary', disabled: !canBuy(s, it.id), onclick: () =>
        checkout(s, { verb: 'Buy', item: it, cost: { gold: it.price }, doIt: () => buy(s, it.id) }, change) }, `Buy 💰 ${it.price}…`),
    ], count(s, it.id))));
}
