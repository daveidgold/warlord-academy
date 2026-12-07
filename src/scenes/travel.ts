import { LANDS, landOf, landOpen } from '../data/countries';
import { sfx } from '../sfx';
import { Save, store } from '../state';
import { dialogue, h, mount } from '../ui';
import { hud, worldMap } from './screens';

/** Captain Suzu's ship: pick a land to sail to. */
export function travelScreen(s: Save): void {
  const here = landOf(s.country);
  const map = h('div', { class: 'travel-map' },
    h('div', { class: 'travel-sea' }),
    ...LANDS.map((l) => {
      const open = landOpen(s.cleared, l);
      const isHere = l.id === here.id;
      const soon = !l.country;
      return h('button', {
        class: `land${open ? '' : ' locked'}${isHere ? ' here' : ''}`,
        style: `left:${l.x}%;top:${l.y}%`,
        disabled: !open || isHere,
        onclick: () => sail(l.id),
      },
        h('span', { class: 'land-emoji' }, open ? l.emoji : soon ? '🌫️' : '🔒'),
        h('span', { class: 'land-name' }, l.name),
        h('span', { class: 'land-blurb' }, isHere ? '📍 You are here' : soon ? 'Coming soon' : open ? l.blurb : 'Free Ironhold first'));
    }),
    h('div', { class: 'ship', style: `left:${here.x}%;top:${here.y}%` }, '⛵'),
  );
  mount(h('div', { class: 'scene' },
    hud(s),
    h('h2', {}, '⛵ Where should we sail?'),
    map,
    h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => worldMap(s) }, `◂ Stay in ${here.name}`)),
  ));

  async function sail(id: string) {
    const to = LANDS.find((l) => l.id === id)!;
    const ship = map.querySelector('.ship') as HTMLElement;
    ship.style.left = `${to.x}%`;
    ship.style.top = `${to.y}%`;
    sfx.power();
    await new Promise((r) => setTimeout(r, 1300));
    s.country = id;
    s.flags ??= {};
    const firstVisit = !s.flags[`visited-${id}`];
    s.flags[`visited-${id}`] = true;
    store(s);
    if (firstVisit && to.arrival) {
      const screen = h('div', { class: 'scene isles-bg' }, h('h2', {}, `Welcome to ${to.name}!`));
      mount(screen);
      await dialogue(to.arrival, screen);
    }
    worldMap(s);
  }
}
