import { ANIMALS, STARTERS } from '../data/units';
import { ACADEMY_INTRO, ENDING, FINAL_BATTLE, Place, VILLAGE_TALK } from '../data/world';
import { TEAM_MAX, activeTeam, joinTeam, loseFriends, toggleTeam } from '../mp';
import { Save, load, newSave, store, wipe } from '../state';
import { settings, setSetting } from '../settings';
import { sfx } from '../sfx';
import { confetti, dialogue, h, mount, setHeroLook, setHeroName } from '../ui';
import { canSpeak, canSpeakAny, englishVoices, speak } from '../speech';
import { runBattle } from './battle';
import { gearScreen } from './gear';
import { overworld } from './overworld';
import { parentCorner } from './parent';
import { showTeammate, teamScreen } from './team';
import { jobById } from '../data/jobs';
import { Recap, recapFor } from '../tutor';
import { parentOf } from '../parent';
import { LANDS, landOf } from '../data/countries';
import {
  JobUp, LevelUp, MAX_LEVEL, XP, grantJp, heroEmoji, VARIANTS, grantXp, jobOf, learnable, levelFor, setJob, unitDefFor, variantOf, xpOf, xpToReach,
} from '../growth';

export function titleScreen(): void {
  const existing = load();
  mount(h('div', { class: 'title' },
    h('div', { class: 'logo' }, '🦊⚔️🐻'),
    h('h1', {}, 'Warlord Academy'),
    h('p', { class: 'tag' }, 'Answer well. Strike hard. Free the lands.'),
    existing ? h('button', { class: 'primary big', onclick: () => worldMap(existing) }, `▶ Continue as ${existing.name}`) : null,
    h('button', { class: existing ? 'big' : 'primary big', onclick: () => newGame() }, '✨ New Game'),
    existing ? h('button', { class: 'small parent-link', onclick: () => parentCorner(titleScreen) }, '👪 Parent corner') : null,
  ));
}

async function newGame(): Promise<void> {
  const screen = h('div', { class: 'scene academy-bg' });
  mount(screen);
  setHeroName('You');
  setHeroLook('squire');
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
    // First job: fight up close or cast spells. Both can be changed any time.
    screen.replaceChildren(
      h('h2', {}, `What will you be, ${s.name}?`),
      h('p', { class: 'sub' }, 'You can change your job any time, and there are more to discover.'),
      h('div', { class: 'path-pick' }, ...(['squire', 'mage'] as const).map((jid) => {
        const j = jobById(jid)!;
        return h('button', { class: 'starter', onclick: () => { setJob(s, 'hero', jid); s.flags = { ...s.flags, magicGift: true }; setHeroLook(jid); store(s); worldMap(s); } },
          h('div', { class: 'big-emoji' }, j.emoji),
          h('div', { class: 'nm' }, j.name),
          h('div', { class: 'sub' }, j.desc),
          h('div', { class: 'sub' }, `⚡ ${j.power!.name}: ${j.power!.desc}`),
          h('div', { class: 'fact' }, jid === 'mage' ? '🪄 Starts with a magic staff and robe' : '⚔️ Starts with a sword and padded vest'));
      })));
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
  if (land.id === 'isles') return 'The Hidden Isles are free! Take the ship ⛵ to Aurelia.';
  if (land.id === 'aurelia') return 'Aurelia is free! Take the ship ⛵ to Olympos.';
  return 'Every land is free! Level up your animals and find their rare colour forms.';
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
  const lost = parentOf(s).hardMode ? loseFriends(s, result.fallen) : [];
  for (const id of lost) delete result.xp[id];
  // Friends resting at the Academy train too, at half speed.
  const resting = s.party.filter((id) => !activeTeam(s).includes(id));
  const ups = grantXp(s, { ...result.xp, ...Object.fromEntries(resting.map((id) => [id, Math.floor((result.won ? XP.win : XP.loss) / 2)])) });
  const recap = await recapFor(s, { place: 'battle', land: s.country });
  const jp = Object.fromEntries(Object.entries(result.xp).map(([id, x]) => [id, Math.round(x / 3)]));
  const jobUps = grantJp(s, jp);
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
      // New friends catch up a bit so they are useful right away.
      const team = activeTeam(s);
      const low = team.length ? Math.min(...team.map((id) => xpOf(s, id))) : 0;
      s.xp = { ...s.xp, [recruit.id]: Math.max(xpOf(s, recruit.id), Math.round(low * 0.7)) };
    }
    const benched = recruit ? !joinTeam(s, recruit.id) : false;
    if (recruit) s.factsSeen.push(recruit.species!);
    const finale = firstClear && p.id === FINAL_BATTLE;
    if (finale) { s.flags = { ...s.flags, grownUp: true }; }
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
        h('div', { class: 'fact' }, `📜 Field Notes: ${recruit.facts![0]}`),
        benched ? h('p', { class: 'hint' }, `Your battle team is full, so ${recruit.name} will wait at the Academy. You can swap teammates there.`) : null) : null,
      lostNote(lost),
      recapCard(recap),
      xpPanel(s, result.xp, ups, jobUps, jp, () => (finale ? void ending(s) : worldMap(s))),
      h('p', { class: 'hint' }, 'Spend supplies at the 🎒 Gear & Crafting bench or the market stall.'),
      finale
        ? h('button', { class: 'primary big', onclick: () => ending(s) }, 'Continue ▸')
        : h('button', { class: 'primary big', onclick: () => worldMap(s) }, 'Back to map ▸'),
    ));
  } else {
    store(s);
    mount(h('div', { class: 'scene rewards lost' },
      h('h1', {}, '💪 Good try!'),
      h('p', {}, 'Your team still learned something. Everyone keeps the XP they earned.'),
      lostNote(lost),
      recapCard(recap),
      xpPanel(s, result.xp, ups, jobUps, jp),
      h('button', { class: 'primary big', onclick: () => worldMap(s) }, 'Back to map ▸'),
    ));
  }
}

const lostNote = (lost: string[]) => (lost.length ? h('div', { class: 'card lost-note' },
  h('h3', {}, '🕊️ Gone for good'),
  h('p', { class: 'sub' }, `${lost.map((id) => `${ANIMALS[id].emoji} ${ANIMALS[id].name}`).join(' and ')} ${lost.length > 1 ? 'were' : 'was'} not revived in time and left your team (Hard mode). Their gear is back in your bag.`)) : null);

const recapCard = (r: Recap | null) => (r ? h('div', { class: 'card tutor-recap' },
  h('div', { class: 'tutor-say' }, h('span', { class: 'tutor-face' }, '🪶'), h('span', {}, h('b', {}, 'Wren: '), r.headline)),
  r.strong ? h('div', { class: 'sub' }, `💪 Strong today: ${r.strong}`) : '',
  r.practice ? h('div', { class: 'sub' }, `🎯 Practice next: ${r.practice}${r.tip ? '. Tip: ' + r.tip : ''}`) : '',
  r.curiosity ? h('div', { class: 'fact' }, `🤔 Did you know? ${r.curiosity}`) : '') : null);

let heroFace = '🧒';
const emojiOf = (id: string) => (id === 'hero' ? heroFace : ANIMALS[id].emoji);

function teamButton(s: Save, id: string, rerender: () => void): HTMLElement {
  const inTeam = activeTeam(s).includes(id);
  return h('button', {
    class: `small team-btn${inTeam ? ' primary' : ''}`,
    onclick: (e: Event) => {
      if (!toggleTeam(s, id)) { (e.currentTarget as HTMLElement).textContent = 'Team full! Take one out first'; return; }
      store(s); sfx.click(); rerender();
    },
  }, inTeam ? '⚔️ In team' : '💤 Resting');
}

/** The story ending after Vexmar. */
async function ending(s: Save): Promise<void> {
  const screen = h('div', { class: 'scene academy-bg ending' }, h('h1', {}, '🌅 Peace returns'));
  mount(screen);
  setHeroLook(jobOf(s, 'hero').id, true);
  await dialogue(ENDING, screen);
  confetti();
  mount(h('div', { class: 'scene rewards ending' },
    h('div', { class: 'grow' }, h('span', { class: 'small-you' }, '🧒'), h('span', { class: 'arrow' }, '➜'), h('span', { class: 'big-you' }, '🧑')),
    h('h1', {}, `${s.name}, Academy Hero`),
    h('p', {}, 'You freed Ironhold, the Hidden Isles, Aurelia and Olympos.'),
    h('p', {}, `Hero level ${levelFor(s, 'hero')}   ·   ${s.party.length} animal friends: ${s.party.map((id) => ANIMALS[id].emoji).join(' ')}`),
    h('div', { class: 'card' }, h('h3', {}, '📖 Chapter 2 is coming'), h('p', { class: 'sub' }, 'Keep exploring, level up your animals and find their rare colour forms. New adventures are on the way!')),
    h('button', { class: 'primary big', onclick: () => worldMap(s) }, 'Keep exploring ▸'),
  ));
}
const nameOf = (s: Save, id: string) => (id === 'hero' ? s.name : ANIMALS[id].name);

/** XP bars for each teammate, plus level-up, new colour form and new role news. */
function xpPanel(s: Save, gains: Record<string, number>, ups: LevelUp[], jobUps: JobUp[] = [], jp: Record<string, number> = {}, next = () => worldMap(s)): HTMLElement {
  heroFace = heroEmoji(s);
  if (ups.length || jobUps.length) sfx.victory();
  return h('div', { class: 'xp-panel' },
    ...Object.entries(gains).map(([id, g]) => {
      const lv = levelFor(s, id);
      const have = xpOf(s, id) - xpToReach(lv);
      const need = lv >= MAX_LEVEL ? 1 : xpToReach(lv + 1) - xpToReach(lv);
      const up = ups.find((u) => u.id === id);
      const jup = jobUps.find((u) => u.id === id);
      const newJobs = [...(up?.newRoles ?? []), ...(jup?.newJobs ?? [])].filter((j, i, a) => a.findIndex((k) => k.id === j.id) === i);
      const v = id !== 'hero' ? variantOf(s, id) : undefined;
      return h('div', { class: `xp-row${up ? ' up' : ''}` },
        h('span', { class: 'xp-emoji', style: v?.filter ? `filter:${v.filter}` : '' }, emojiOf(id)),
        h('div', { class: 'xp-main' },
          h('div', {}, h('b', {}, nameOf(s, id)), ` Lv ${lv}`, up ? h('span', { class: 'lvup' }, ' ⬆ LEVEL UP!') : '', h('small', {}, `  +${g} XP${jp[id] ? ` · +${jp[id]} JP (${jobOf(s, id).name})` : ''}`)),
          h('div', { class: 'xp-bar' }, h('span', { style: `width:${lv >= MAX_LEVEL ? 100 : Math.round((100 * have) / need)}%` })),
          up?.newForm ? h('div', { class: 'form-news' }, `✨ ${nameOf(s, id)} became a ${up.newForm.tier} ${up.newForm.name}! ${up.newForm.special ? '🌟 ' + up.newForm.special.name + ': ' + up.newForm.special.desc : ''}`) : '',
          up?.newForm ? h('div', { class: 'fact' }, `📜 ${up.newForm.fact}`) : '',
          jup ? h('div', { class: 'form-news' }, `${jup.job.emoji} ${jup.job.name} job level ${jup.to}!${jup.to >= 5 ? ' 🏅 Mastered: ' + jup.job.mastery.text : ''}`) : '',
          ...newJobs.map((r) => h('div', { class: 'form-news' }, `${r.emoji} New job: ${r.name}${r.magic ? ' ✨' : ''}! Change jobs in the 🧑‍🤝‍🧑 Team menu.`)),
          learnable(s, id).length ? h('button', { class: 'small', onclick: () => { showTeammate(id); teamScreen(s, next); } }, `📖 ${nameOf(s, id)} can learn a new skill ▸`) : ''));
    }));
}

function settingsCard(rerender: () => void): HTMLElement {
  const smart = settings().aiLevel !== 'easy';
  return h('div', { class: 'card' },
    h('h3', {}, '🧠 Enemy smarts'),
    h('p', { class: 'sub' }, smart ? 'Smart: enemies gang up on weak heroes, use hills and bamboo, and run when hurt.' : 'Easy: enemies just walk up and attack.'),
    h('div', { class: 'row' },
      h('button', { class: smart ? 'primary' : '', onclick: () => { setSetting('aiLevel', 'smart'); rerender(); } }, 'Smart'),
      h('button', { class: !smart ? 'primary' : '', onclick: () => { setSetting('aiLevel', 'easy'); rerender(); } }, 'Easy')),
    h('h3', {}, '🎨 Battle graphics'),
    h('p', { class: 'sub' }, settings().graphics === 'simple' ? 'Simple: flat board, best for older devices.' : settings().graphics === 'classic' ? 'Classic: the tilted board with drawn cartoon animals.' : '3D: a 3D world map and battlefield with 3D characters. Drag to turn the battle camera.'),
    h('div', { class: 'row' },
      h('button', { class: settings().graphics === 'fancy' ? 'primary' : '', onclick: () => { setSetting('graphics', 'fancy'); rerender(); } }, '3D'),
      h('button', { class: settings().graphics === 'classic' ? 'primary' : '', onclick: () => { setSetting('graphics', 'classic'); rerender(); } }, 'Classic'),
      h('button', { class: settings().graphics === 'simple' ? 'primary' : '', onclick: () => { setSetting('graphics', 'simple'); rerender(); } }, 'Simple')),
    settings().graphics !== 'simple' ? h('label', { class: 'auto-read' },
      h('input', { type: 'checkbox', ...(settings().camera !== false ? { checked: true } : {}), onchange: (e: Event) => setSetting('camera', (e.target as HTMLInputElement).checked) }),
      ' Camera follows the action (scroll or pinch to zoom, drag to turn in 3D)') : '');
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
        s.party.length > TEAM_MAX ? h('p', { class: 'sub' }, `Up to ${TEAM_MAX} animals can join a battle. Tap to swap.`) : '',
        h('div', { class: 'member' }, h('span', { class: 'big-emoji' }, heroEmoji(s)),
          h('div', {}, h('b', {}, `${s.name} · Lv ${levelFor(s, 'hero')}`), h('div', { class: 'sub' }, `${jobOf(s, 'hero').emoji} ${jobOf(s, 'hero').name} · ⚡ ${unitDefFor(s, 'hero').power.name}`))),
        ...s.party.map((id) => {
          const a = ANIMALS[id];
          const v = variantOf(s, id);
          return h('div', { class: 'member' }, h('span', { class: `big-emoji tier-${v?.tier ?? 'common'}`, style: v?.filter ? `filter:${v.filter}` : '' }, a.emoji),
            h('div', {}, h('b', {}, `${a.name} the ${v?.name ?? a.species} · Lv ${levelFor(s, id)}`),
              h('div', { class: 'sub' }, `${jobOf(s, id).id === 'native' ? a.role : jobOf(s, id).emoji + ' ' + jobOf(s, id).name} · ⚡ ${unitDefFor(s, id).power.name}${v?.special ? ' · 🌟 ' + v.special.name : ''}`),
              nextForm(s, id)),
            s.party.length > TEAM_MAX ? teamButton(s, id, () => academy(s, title, icon)) : '');
        })),
      h('div', { class: 'card' },
        h('h3', {}, 'Study record'),
        h('div', {}, `🔢 Math: level ${m.level} · ${m.correct}/${m.answered} right (${pct(m)})`),
        h('div', {}, `📖 English: level ${e.level} · ${e.correct}/${e.answered} right (${pct(e)})`),
        h('p', { class: 'sub' }, 'Levels go up after 3 right in a row, and down after 2 misses in a row.')),
    ),
    h('div', { class: 'card' }, h('h3', {}, '🧑‍🤝‍🧑 Team and jobs'),
      h('p', { class: 'sub' }, 'See every teammate, pick who fights, change jobs, and spend job points on new skills.'),
      h('button', { class: 'primary big', onclick: () => teamScreen(s, () => academy(s, title, icon)) }, 'Open the Team menu')),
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

/** Let a parent pick recorded voices or a device voice for reading questions. */
function voicePicker(): HTMLElement | string {
  if (!canSpeakAny()) return '';
  const preview = () => speak(['Hi there. This is how I will read your questions.']);
  const recorded = settings().voiceMode !== 'device';
  const voices = canSpeak() ? englishVoices() : [];
  const select = h('select', { class: 'voice-select', onchange: () => {
    setSetting('voiceName', select.value);
    preview();
  } },
    h('option', { value: '' }, 'Calmest voice (automatic)'),
    ...voices.map((v) => h('option', { value: v.name, ...(settings().voiceName === v.name ? { selected: true } : {}) }, `${v.name} (${v.lang})`)));
  const card: HTMLElement = h('div', { class: 'card' },
    h('h3', {}, '🔊 Reading voice'),
    h('p', { class: 'sub' }, recorded
      ? 'Recorded voices: every character has a natural voice recorded for the game. A few lines with changing words use this device\'s voice.'
      : 'Device voice: uses the voices on this device, so each device sounds different.'),
    h('div', { class: 'row' },
      h('button', { class: `small${recorded ? ' on' : ''}`, onclick: () => { setSetting('voiceMode', 'recorded'); card.replaceWith(voicePicker()); preview(); } }, '🎙️ Recorded voices'),
      ...(canSpeak() ? [h('button', { class: `small${recorded ? '' : ' on'}`, onclick: () => { setSetting('voiceMode', 'device'); card.replaceWith(voicePicker()); preview(); } }, '📱 Device voice')] : []),
      h('button', { class: 'small', onclick: preview }, '▶ Try it')),
    recorded || !voices.length ? '' : h('div', { class: 'row' }, select));
  return card;
}

/** Hint about the next colour form, so kids have something to chase. */
function nextForm(s: Save, id: string): HTMLElement | string {
  const lv = levelFor(s, id);
  const next = VARIANTS[id]?.find((v) => v.level > lv);
  return next ? h('div', { class: 'sub' }, `✨ At level ${next.level}: becomes a ${next.tier} ${next.name}`) : '';
}
