import { ANIMALS, STARTERS } from '../data/units';
import { ACADEMY_INTRO, Place, VILLAGE_TALK } from '../data/world';
import { Save, load, newSave, store, wipe } from '../state';
import { settings, setSetting } from '../settings';
import { sfx } from '../sfx';
import { confetti, dialogue, h, mount, setHeroName } from '../ui';
import { canSpeak, englishVoices, speak } from '../speech';
import { runBattle } from './battle';
import { gearScreen } from './gear';
import { overworld } from './overworld';
import { LANDS, landOf } from '../data/countries';
import {
  LevelUp, MAX_LEVEL, ROLES, VARIANTS, grantXp, levelFor, roleOf, roleUnlocked, variantOf, xpOf, xpToReach,
} from '../growth';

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

export const isOpen = (s: Save, p: Place) => !p.requires || s.cleared.includes(p.requires);

/** The world map is now a walk-around overworld. */
export function worldMap(s: Save): void {
  setHeroName(s.name);
  overworld(s);
}
export const worldMapReturn = worldMap;

export function nextHint(s: Save): string {
  const land = landOf(s.country);
  const next = land.country?.places.find((p) => p.hint && !s.cleared.includes(p.id));
  if (next) return next.hint!;
  if (land.id === 'ironhold') return 'Ironhold is free! Sail east from the river dock ⛵ to the Hidden Isles.';
  return `${land.name} is free! More lands are coming soon.`;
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

export async function visit(s: Save, p: Place): Promise<void> {
  if (p.kind === 'home') return academy(s, p.name, p.icon);
  if (p.kind === 'town') {
    const screen = h('div', { class: 'scene village-bg' }, h('h2', {}, p.name));
    mount(screen);
    await dialogue(p.talk ?? VILLAGE_TALK, screen);
    if (!s.cleared.includes(p.id)) s.cleared.push(p.id);
    store(s);
    return worldMap(s);
  }
  const def = p.battle!;
  const result = await runBattle(s, def);
  const ups = grantXp(s, result.xp);
  store(s);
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
    confetti();
    mount(h('div', { class: 'scene rewards' },
      h('h1', {}, '🏆 Victory!'),
      h('div', { class: 'reward-row' }, `💰 +${gold} gold`, h('small', {}, ` (${result.correct} power-ups × 5 bonus)`)),
      h('div', { class: 'reward-row' }, `🪵 +${loot.wood} wood   🌿 +${loot.herbs} herbs   ⛓️ +${loot.iron} iron`),
      h('p', { class: 'sub' }, `Questions answered right: ${result.correct} of ${result.asked}`),
      recruit ? h('div', { class: 'recruit' },
        h('div', { class: 'big-emoji' }, recruit.emoji),
        h('div', {}, `${recruit.name} the ${recruit.species} joined your team!`),
        h('div', { class: 'fact' }, `📜 Field Notes: ${recruit.facts![0]}`)) : null,
      xpPanel(s, result.xp, ups),
      h('p', { class: 'hint' }, 'Spend supplies at the 🎒 Gear & Crafting bench or the market stall.'),
      h('button', { class: 'primary big', onclick: () => worldMap(s) }, 'Back to map ▸'),
    ));
  } else {
    store(s);
    mount(h('div', { class: 'scene rewards lost' },
      h('h1', {}, '💪 Good try!'),
      h('p', {}, 'Your team still learned something. Everyone keeps the XP they earned.'),
      xpPanel(s, result.xp, ups),
      h('button', { class: 'primary big', onclick: () => worldMap(s) }, 'Back to map ▸'),
    ));
  }
}

const emojiOf = (id: string) => (id === 'hero' ? '🧒' : ANIMALS[id].emoji);
const nameOf = (s: Save, id: string) => (id === 'hero' ? s.name : ANIMALS[id].name);

/** XP bars for each teammate, plus level-up, new colour form and new role news. */
function xpPanel(s: Save, gains: Record<string, number>, ups: LevelUp[]): HTMLElement {
  if (ups.length) sfx.victory();
  return h('div', { class: 'xp-panel' },
    ...Object.entries(gains).map(([id, g]) => {
      const lv = levelFor(s, id);
      const have = xpOf(s, id) - xpToReach(lv);
      const need = lv >= MAX_LEVEL ? 1 : xpToReach(lv + 1) - xpToReach(lv);
      const up = ups.find((u) => u.id === id);
      const v = id !== 'hero' ? variantOf(s, id) : undefined;
      return h('div', { class: `xp-row${up ? ' up' : ''}` },
        h('span', { class: 'xp-emoji', style: v?.filter ? `filter:${v.filter}` : '' }, emojiOf(id)),
        h('div', { class: 'xp-main' },
          h('div', {}, h('b', {}, nameOf(s, id)), ` Lv ${lv}`, up ? h('span', { class: 'lvup' }, ' ⬆ LEVEL UP!') : '', h('small', {}, `  +${g} XP`)),
          h('div', { class: 'xp-bar' }, h('span', { style: `width:${lv >= MAX_LEVEL ? 100 : Math.round((100 * have) / need)}%` })),
          up?.newForm ? h('div', { class: 'form-news' }, `✨ ${nameOf(s, id)} became a ${up.newForm.tier} ${up.newForm.name}! ${up.newForm.special ? '🌟 ' + up.newForm.special.name + ': ' + up.newForm.special.desc : ''}`) : '',
          up?.newForm ? h('div', { class: 'fact' }, `📜 ${up.newForm.fact}`) : '',
          ...(up?.newRoles ?? []).map((r) => h('div', { class: 'form-news' }, `${r.emoji} New hero role unlocked: ${r.name}! Choose it at the Academy or Shrine.`))));
    }));
}

/** Pick the hero's role. */
function rolePicker(s: Save, rerender: () => void): HTMLElement {
  const current = roleOf(s);
  return h('div', { class: 'card' },
    h('h3', {}, '⚔️ Hero role'),
    h('div', { class: 'roles' }, ...ROLES.map((r) => {
      const open = roleUnlocked(s, r);
      return h('button', {
        class: `role${r.id === current.id ? ' chosen' : ''}`, disabled: !open,
        onclick: () => { s.heroRole = r.id; store(s); sfx.click(); rerender(); },
      },
        h('span', { class: 'role-emoji' }, open ? r.emoji : '🔒'),
        h('b', {}, r.name),
        h('span', { class: 'sub' }, open ? r.desc : r.unlock.text),
        open ? h('span', { class: 'sub' }, `⚡ ${r.power.name}`) : '');
    })));
}

function settingsCard(rerender: () => void): HTMLElement {
  const smart = settings().aiLevel !== 'easy';
  return h('div', { class: 'card' },
    h('h3', {}, '🧠 Enemy smarts'),
    h('p', { class: 'sub' }, smart ? 'Smart: enemies gang up on weak heroes, use hills and bamboo, and run when hurt.' : 'Easy: enemies just walk up and attack.'),
    h('div', { class: 'row' },
      h('button', { class: smart ? 'primary' : '', onclick: () => { setSetting('aiLevel', 'smart'); rerender(); } }, 'Smart'),
      h('button', { class: !smart ? 'primary' : '', onclick: () => { setSetting('aiLevel', 'easy'); rerender(); } }, 'Easy')));
}

function academy(s: Save, title = 'Free Peoples Academy', icon = '🏫'): void {
  const m = s.progress.math, e = s.progress.english;
  const pct = (t: { correct: number; answered: number }) => t.answered ? Math.round((100 * t.correct) / t.answered) + '%' : '–';
  mount(h('div', { class: 'scene academy-bg' },
    hud(s),
    h('h2', {}, `${icon} ${title}`),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' },
        h('h3', {}, 'Your team'),
        h('div', { class: 'member' }, h('span', { class: 'big-emoji' }, '🧒'),
          h('div', {}, h('b', {}, `${s.name} · Lv ${levelFor(s, 'hero')}`), h('div', { class: 'sub' }, `${roleOf(s).emoji} ${roleOf(s).name} · ⚡ ${roleOf(s).power.name}`))),
        ...s.party.map((id) => {
          const a = ANIMALS[id];
          const v = variantOf(s, id);
          return h('div', { class: 'member' }, h('span', { class: `big-emoji tier-${v?.tier ?? 'common'}`, style: v?.filter ? `filter:${v.filter}` : '' }, a.emoji),
            h('div', {}, h('b', {}, `${a.name} the ${v?.name ?? a.species} · Lv ${levelFor(s, id)}`),
              h('div', { class: 'sub' }, `${a.role} · ⚡ ${a.power.name}${v?.special ? ' · 🌟 ' + v.special.name : ''}`),
              nextForm(s, id)));
        })),
      h('div', { class: 'card' },
        h('h3', {}, 'Study record'),
        h('div', {}, `🔢 Math: level ${m.level} · ${m.correct}/${m.answered} right (${pct(m)})`),
        h('div', {}, `📖 English: level ${e.level} · ${e.correct}/${e.answered} right (${pct(e)})`),
        h('p', { class: 'sub' }, 'Levels go up after 3 right in a row, and down after 2 misses in a row.')),
    ),
    rolePicker(s, () => academy(s, title, icon)),
    settingsCard(() => academy(s, title, icon)),
    h('div', { class: 'card' },
      h('h3', {}, '📜 Field Notes: real animal facts'),
      ...s.party.flatMap((id) => ANIMALS[id].facts!.map((f) => h('div', { class: 'fact' }, `${ANIMALS[id].emoji} ${f}`)))),
    ...LANDS.filter((l) => l.notes && s.flags?.[`visited-${l.id}`]).map((l) => h('div', { class: 'card' },
      h('h3', {}, l.notes!.title),
      ...l.notes!.items.map((f) => h('div', { class: 'fact' }, `📜 ${f}`)))),
    voicePicker(),
    h('div', { class: 'row' },
      h('button', { class: 'primary', onclick: () => worldMap(s) }, '◂ Back to map'),
      h('button', { onclick: () => gearScreen(s, () => academy(s, title, icon)) }, '🎒 Gear & Crafting'),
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

/** Hint about the next colour form, so kids have something to chase. */
function nextForm(s: Save, id: string): HTMLElement | string {
  const lv = levelFor(s, id);
  const next = VARIANTS[id]?.find((v) => v.level > lv);
  return next ? h('div', { class: 'sub' }, `✨ At level ${next.level}: becomes a ${next.tier} ${next.name}`) : '';
}
