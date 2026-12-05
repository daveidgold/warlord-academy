import { ANIMALS, STARTERS } from '../data/units';
import { ACADEMY_INTRO, IRONHOLD, Place, VILLAGE_TALK } from '../data/world';
import { Save, load, newSave, store, wipe } from '../state';
import { settings, setSetting } from '../settings';
import { sfx } from '../sfx';
import { dialogue, h, mount, setHeroName } from '../ui';
import { canSpeak, englishVoices, speak } from '../speech';
import { runBattle } from './battle';
import { gearScreen } from './gear';

export function titleScreen(): void {
  const existing = load();
  mount(h('div', { class: 'title' },
    h('div', { class: 'logo' }, '🦊⚔️🐻'),
    h('h1', {}, 'Warlord Academy'),
    h('p', { class: 'tag' }, 'Answer well. Strike hard. Free the lands.'),
    existing ? h('button', { class: 'primary big', onclick: () => worldMap(existing) }, `▶ Continue as ${existing.name}`) : null,
    h('button', { class: existing ? 'big' : 'primary big', onclick: () => newGame() }, '✨ New Game'),
  ));
}

async function newGame(): Promise<void> {
  const screen = h('div', { class: 'scene academy-bg' });
  mount(screen);
  setHeroName('You');
  await dialogue(ACADEMY_INTRO, screen);

  const input = h('input', { class: 'name', maxlength: 16, placeholder: 'Your warrior name', value: 'Gio' });
  const cards = STARTERS.map((id) => {
    const a = ANIMALS[id];
    return h('button', { class: 'starter', onclick: () => start(id) },
      h('div', { class: 'big-emoji' }, a.emoji),
      h('div', { class: 'nm' }, `${a.name} the ${a.species}`),
      h('div', { class: 'sub' }, a.role),
      h('div', { class: 'stats' }, `❤️ ${a.hp}  ⚔️ ${a.atk}  🛡️ ${a.def}  👣 ${a.move}${a.range > 1 ? `  🎯 ${a.range}` : ''}`),
      h('div', { class: 'fact' }, `📜 ${a.facts![0]}`),
      h('div', { class: 'sub' }, `⚡ ${a.power.name}: ${a.power.desc}`),
    );
  });
  screen.replaceChildren(
    h('h2', {}, 'What is your name?'), input,
    h('h2', {}, 'Choose your animal partner'),
    h('div', { class: 'starters' }, ...cards),
  );
  function start(id: string) {
    const s = newSave(input.value.trim() || 'Gio', id);
    s.factsSeen.push(ANIMALS[id].species!);
    store(s);
    worldMap(s);
  }
}

const isOpen = (s: Save, p: Place) => !p.requires || s.cleared.includes(p.requires);

export function worldMap(s: Save): void {
  setHeroName(s.name);
  const c = IRONHOLD;
  const map = h('div', { class: 'worldmap' });
  // Roads between places, drawn in order.
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  for (let i = 1; i < c.places.length; i++) {
    const a = c.places[i - 1], b = c.places[i];
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    Object.entries({ x1: a.x, y1: a.y, x2: b.x, y2: b.y }).forEach(([k, v]) => line.setAttribute(k, String(v)));
    line.setAttribute('class', isOpen(s, b) ? 'road open' : 'road');
    svg.append(line);
  }
  map.append(svg);
  for (const p of c.places) {
    const open = isOpen(s, p);
    const done = s.cleared.includes(p.id);
    map.append(h('button', {
      class: `place ${p.kind}${open ? '' : ' locked'}${done ? ' done' : ''}`,
      style: `left:${p.x}%;top:${p.y}%`,
      disabled: !open,
      onclick: () => visit(s, p),
    }, h('span', { class: 'icon' }, open ? p.icon : '🔒'), h('span', { class: 'label' }, p.name + (done && p.kind === 'battle' ? ' ✓' : ''))));
  }
  mount(h('div', { class: 'scene' },
    hud(s),
    h('h2', {}, `${c.name}: ${c.theme}`),
    map,
    h('p', { class: 'hint' }, nextHint(s)),
  ));
}

function nextHint(s: Save): string {
  if (!s.cleared.includes('village')) return 'Visit Millbrook Village to hear what\'s happening.';
  if (!s.cleared.includes('thornwood')) return 'Raiders hold Thornwood Pass. Go free it!';
  if (!s.cleared.includes('keep')) return 'Storm the gates of Ironhold Keep!';
  return 'Ironhold is free! The Hidden Isles are coming in the next update...';
}

export function hud(s: Save): HTMLElement {
  const m = s.progress.math, e = s.progress.english;
  return h('div', { class: 'hud' },
    h('span', {}, `🧒 ${s.name}`),
    h('span', {}, `💰 ${s.gold}`),
    h('span', {}, `🪵 ${s.supplies.wood} 🌿 ${s.supplies.herbs} ⛓️ ${s.supplies.iron}`),
    h('span', { title: 'Math level' }, `🔢 Lv ${m.level}`),
    h('span', { title: 'English level' }, `📖 Lv ${e.level}`),
    h('button', { class: 'small', 'aria-label': 'Sound on or off', onclick: (e: Event) => {
      setSetting('sound', !settings().sound);
      (e.currentTarget as HTMLElement).textContent = settings().sound ? '🔊' : '🔇';
      sfx.click();
    } }, settings().sound ? '🔊' : '🔇'),
    h('button', { class: 'small', onclick: () => titleScreen() }, '☰ Menu'),
  );
}

async function visit(s: Save, p: Place): Promise<void> {
  if (p.kind === 'home') return academy(s);
  if (p.kind === 'town') {
    const screen = h('div', { class: 'scene village-bg' }, h('h2', {}, p.name));
    mount(screen);
    await dialogue(VILLAGE_TALK, screen);
    if (!s.cleared.includes(p.id)) s.cleared.push(p.id);
    store(s);
    return worldMap(s);
  }
  const def = p.battle!;
  const result = await runBattle(s, def);
  if (result.won) {
    const rng = Math.random;
    const gold = def.reward.gold + result.correct * 5;
    const loot = {
      wood: 1 + Math.floor(rng() * 3),
      herbs: 1 + Math.floor(rng() * 2) + result.correct,
      iron: Math.floor(rng() * 2) + (p.id === 'keep' ? 2 : 0),
    };
    s.gold += gold;
    s.supplies.wood += loot.wood;
    s.supplies.herbs += loot.herbs;
    s.supplies.iron += loot.iron;
    const firstClear = !s.cleared.includes(p.id);
    if (firstClear) s.cleared.push(p.id);
    const recruit = firstClear && def.recruit && !s.party.includes(def.recruit) ? ANIMALS[def.recruit] : null;
    if (recruit) {
      s.party.push(recruit.id);
      s.factsSeen.push(recruit.species!);
    }
    store(s);
    mount(h('div', { class: 'scene rewards' },
      h('h1', {}, '🏆 Victory!'),
      h('div', { class: 'reward-row' }, `💰 +${gold} gold`, h('small', {}, ` (${result.correct} power-ups × 5 bonus)`)),
      h('div', { class: 'reward-row' }, `🪵 +${loot.wood} wood   🌿 +${loot.herbs} herbs   ⛓️ +${loot.iron} iron`),
      h('p', { class: 'sub' }, `Questions answered right: ${result.correct} of ${result.asked}`),
      recruit ? h('div', { class: 'recruit' },
        h('div', { class: 'big-emoji' }, recruit.emoji),
        h('div', {}, `${recruit.name} the ${recruit.species} joined your team!`),
        h('div', { class: 'fact' }, `📜 Field Notes: ${recruit.facts![0]}`)) : null,
      h('p', { class: 'hint' }, 'Supplies will be used for crafting potions and upgrades soon!'),
      h('button', { class: 'primary big', onclick: () => worldMap(s) }, 'Back to map ▸'),
    ));
  } else {
    store(s);
    worldMap(s);
  }
}

function academy(s: Save): void {
  const m = s.progress.math, e = s.progress.english;
  const pct = (t: { correct: number; answered: number }) => t.answered ? Math.round((100 * t.correct) / t.answered) + '%' : '–';
  mount(h('div', { class: 'scene academy-bg' },
    hud(s),
    h('h2', {}, '🏫 Free Peoples Academy'),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' },
        h('h3', {}, 'Your team'),
        ...s.party.map((id) => {
          const a = ANIMALS[id];
          return h('div', { class: 'member' }, h('span', { class: 'big-emoji' }, a.emoji),
            h('div', {}, h('b', {}, `${a.name} the ${a.species}`), h('div', { class: 'sub' }, `${a.role} · ⚡ ${a.power.name}`)));
        })),
      h('div', { class: 'card' },
        h('h3', {}, 'Study record'),
        h('div', {}, `🔢 Math: level ${m.level} · ${m.correct}/${m.answered} right (${pct(m)})`),
        h('div', {}, `📖 English: level ${e.level} · ${e.correct}/${e.answered} right (${pct(e)})`),
        h('p', { class: 'sub' }, 'Levels go up after 3 right in a row, and down after 2 misses in a row.')),
    ),
    h('div', { class: 'card' },
      h('h3', {}, '📜 Field Notes: real animal facts'),
      ...s.party.flatMap((id) => ANIMALS[id].facts!.map((f) => h('div', { class: 'fact' }, `${ANIMALS[id].emoji} ${f}`)))),
    voicePicker(),
    h('div', { class: 'row' },
      h('button', { class: 'primary', onclick: () => worldMap(s) }, '◂ Back to map'),
      h('button', { onclick: () => gearScreen(s, () => academy(s)) }, '🎒 Gear & Crafting'),
      h('button', { class: 'danger small', onclick: () => {
        if (confirmReset()) { wipe(); titleScreen(); }
      } }, 'Start over')),
  ));
}

// Two-tap reset instead of a browser confirm() dialog.
let resetArmed = 0;
function confirmReset(): boolean {
  const now = Date.now();
  if (now - resetArmed < 3000) return true;
  resetArmed = now;
  const btn = document.querySelector('button.danger');
  if (btn) btn.textContent = 'Tap again to erase progress';
  return false;
}

/** Let a parent pick the voice that reads questions. */
function voicePicker(): HTMLElement | string {
  if (!canSpeak()) return '';
  const voices = englishVoices();
  const select = h('select', { class: 'voice-select', onchange: () => {
    setSetting('voiceName', select.value);
    speak(['Hi there. This is how I will read your questions.']);
  } },
    h('option', { value: '' }, 'Calmest voice (automatic)'),
    ...voices.map((v) => h('option', { value: v.name, ...(settings().voiceName === v.name ? { selected: true } : {}) }, `${v.name} (${v.lang})`)));
  return h('div', { class: 'card' },
    h('h3', {}, '🔊 Reading voice'),
    h('p', { class: 'sub' }, 'Pick the voice that reads questions aloud. Voices come from this device, so each device has different ones.'),
    h('div', { class: 'row' }, select,
      h('button', { class: 'small', onclick: () => speak(['Hi there. This is how I will read your questions.']) }, '▶ Try it')));
}
