import { ANIMALS } from '../data/units';
import { JOB_MAX, JP_TO_REACH, Job, jobsFor } from '../data/jobs';
import {
  MAX_LEVEL, VARIANTS, heroEmoji, jobLevelFor, jobOf, jobUnlocked, jpOf, levelFor, masteredJobs, setJob, unitDefFor, variantOf, xpOf, xpToReach,
} from '../growth';
import { ITEMS } from '../gear/items';
import { ensureGear } from '../gear/gear';
import { TEAM_MAX, activeTeam, mpMax, toggleTeam } from '../mp';
import { hasSprite, spriteSvg } from '../art/sprites';
import { heroPortrait } from '../art/portraits';
import { settings } from '../settings';
import { sfx } from '../sfx';
import { Save, store } from '../state';
import { h, mount } from '../ui';

let selected = 'hero';
let note = '';

const nameOf = (s: Save, id: string) => (id === 'hero' ? s.name : ANIMALS[id].name);
const kind = (id: string) => (id === 'hero' ? 'hero' : 'animal');

/** Picture of a teammate: the cartoon sprite when graphics allow, else the emoji. */
function portrait(s: Save, id: string, big = false): HTMLElement {
  const v = id !== 'hero' ? variantOf(s, id) : undefined;
  const emoji = id === 'hero' ? heroEmoji(s) : ANIMALS[id].emoji;
  const fancy = settings().graphics !== 'simple' && hasSprite(id);
  return fancy
    ? h('span', { class: `portrait${big ? ' big' : ''}`, style: v?.filter ? `filter:${v.filter}` : '',
      html: big && id === 'hero' ? heroPortrait(jobOf(s, id).id, !!s.flags?.grownUp)
        : spriteSvg(id, { role: jobOf(s, id).id, job: jobOf(s, id).id, grown: !!s.flags?.grownUp }) })
    : h('span', { class: `portrait emoji${big ? ' big' : ''}`, style: v?.filter ? `filter:${v.filter}` : '' }, emoji);
}

const bar = (pct: number, cls = '') => h('div', { class: `xp-bar ${cls}` }, h('span', { style: `width:${Math.max(0, Math.min(100, pct))}%` }));
const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(JOB_MAX - n);

function modsText(j: Job): string {
  const icon: Record<string, string> = { hp: '❤️', atk: '⚔️', def: '🛡️', move: '👣', range: '🎯', speed: '💨' };
  return Object.entries(j.mods).map(([k, v]) => `${v! > 0 ? '+' : ''}${v} ${icon[k]}`).join('  ') || 'No changes';
}

export function teamScreen(s: Save, back: () => void): void {
  ensureGear(s);
  const ids = ['hero', ...s.party.filter((id) => ANIMALS[id])];
  if (!ids.includes(selected)) selected = 'hero';
  const rerender = (msg = '') => { note = msg; store(s); teamScreen(s, back); };
  const team = activeTeam(s);

  const roster = h('div', { class: 'roster' }, ...ids.map((id) => {
    const j = jobOf(s, id);
    const inTeam = id === 'hero' || team.includes(id);
    return h('button', { class: `roster-chip${id === selected ? ' chosen' : ''}${inTeam ? ' fighting' : ''}`, onclick: () => { selected = id; sfx.click(); rerender(); } },
      portrait(s, id),
      h('b', {}, nameOf(s, id)),
      h('span', { class: 'sub' }, `Lv ${levelFor(s, id)} · ${j.emoji} ${j.name}`),
      inTeam ? h('span', { class: 'badge' }, '⚔️') : '');
  }));

  mount(h('div', { class: 'scene academy-bg team-scene' },
    h('div', { class: 'row space' }, h('h2', {}, '🧑‍🤝‍🧑 Team'), h('button', { class: 'primary', onclick: back }, '◂ Back')),
    h('p', { class: 'sub' }, `Tap a teammate to see them. The hero always fights, plus up to ${TEAM_MAX} animals.`),
    roster,
    note ? h('p', { class: 'note' }, note) : '',
    detail(s, selected, team, rerender),
  ));
}

function detail(s: Save, id: string, team: string[], rerender: (msg?: string) => void): HTMLElement {
  const d = unitDefFor(s, id);
  const v = id !== 'hero' ? variantOf(s, id) : undefined;
  const lv = levelFor(s, id);
  const xpHave = xpOf(s, id) - xpToReach(lv), xpNeed = xpToReach(lv + 1) - xpToReach(lv);
  const job = jobOf(s, id);
  const jlv = jobLevelFor(s, id, job.id);
  const jp = jpOf(s, id, job.id);
  const jpPct = jlv >= JOB_MAX ? 100 : (100 * (jp - JP_TO_REACH[jlv])) / (JP_TO_REACH[jlv + 1] - JP_TO_REACH[jlv]);
  const inTeam = team.includes(id);
  const nextForm = id !== 'hero' ? VARIANTS[id]?.find((x) => x.level > lv) : undefined;
  const mastered = masteredJobs(s, id);
  const eq = s.equipment?.[id] ?? {};

  const stat = (icon: string, label: string, val: number | string) => h('div', { class: 'stat' }, h('span', {}, icon), h('b', {}, String(val)), h('small', {}, label));

  return h('div', { class: 'team-detail' },
    h('div', { class: 'card hero-card' },
      portrait(s, id, true),
      h('div', { class: 'who' },
        h('h3', {}, nameOf(s, id), id !== 'hero' ? h('span', { class: 'sub' }, `  the ${v?.name ?? ANIMALS[id].species}`) : ''),
        h('div', { class: 'lvl-row' }, h('b', {}, `Level ${lv}`), h('small', {}, lv >= MAX_LEVEL ? '  max level' : `  ${xpHave}/${xpNeed} XP`)),
        bar(lv >= MAX_LEVEL ? 100 : (100 * xpHave) / xpNeed),
        h('div', { class: 'lvl-row' }, h('b', {}, `${job.emoji} ${job.name}`), h('span', { class: 'stars' }, `  ${stars(jlv)}`), h('small', {}, jlv >= JOB_MAX ? '  mastered!' : `  job level ${jlv}`)),
        bar(jpPct, 'jp'),
        h('div', { class: 'stats' },
          stat('❤️', 'HP', d.hp), stat('⚔️', 'Attack', d.atk), stat('🛡️', 'Defense', d.def),
          stat('👣', 'Move', d.move), stat('🎯', 'Range', d.range), stat('💨', 'Speed', d.speed), stat('🔷', 'MP', mpMax(s, id))),
        h('div', { class: 'sub' }, `⚡ ${d.power.name}: ${d.power.desc || 'A strong hit.'}`),
        v?.special ? h('div', { class: 'sub' }, `🌟 ${v.special.name}: ${v.special.desc}`) : '',
        nextForm ? h('div', { class: 'sub' }, `✨ At level ${nextForm.level}: becomes a ${nextForm.tier} ${nextForm.name}`) : '',
        mastered.length ? h('div', { class: 'sub' }, `🏅 Mastered: ${mastered.map((m) => `${m.emoji} ${m.name} (${m.mastery.text})`).join(', ')}`) : '',
        h('div', { class: 'sub' }, `🎒 ${(['weapon', 'armor', 'charm'] as const).map((k) => eq[k] ? ITEMS[eq[k]!]?.name ?? eq[k] : 'none').join(' · ')}`),
        id === 'hero'
          ? h('p', { class: 'sub' }, '⚔️ The hero always goes into battle.')
          : h('button', {
            class: inTeam ? 'primary' : '',
            onclick: () => {
              if (!toggleTeam(s, id)) return rerender(`The battle team is full (${TEAM_MAX} animals). Take one out first.`);
              sfx.click();
              rerender(activeTeam(s).includes(id) ? `${nameOf(s, id)} joins the battle team!` : `${nameOf(s, id)} will rest at the Academy.`);
            },
          }, inTeam ? '⚔️ In battle team (tap to rest)' : '💤 Resting (tap to bring into battle)'))),
    h('div', { class: 'card' },
      h('h3', {}, '🎓 Jobs'),
      h('p', { class: 'sub' }, `Win battles to earn job points for the current job. Each job has ${JOB_MAX} job levels. Master a job to keep its bonus in every job. ✨ marks magic jobs.`),
      h('div', { class: 'jobs' }, ...jobsFor(kind(id)).map((j) => {
        const open = jobUnlocked(s, id, j);
        const lvJ = jobLevelFor(s, id, j.id);
        const power = j.power ?? (id !== 'hero' ? ANIMALS[id].power : undefined);
        const label = j.id === 'native' && id !== 'hero' ? `${ANIMALS[id].role}` : j.name;
        return h('button', {
          class: `job${j.id === job.id ? ' chosen' : ''}${j.magic ? ' magic' : ''}`, disabled: !open,
          onclick: () => {
            if (j.id === job.id) return;
            if (setJob(s, id, j.id)) { sfx.heal(); rerender(`${nameOf(s, id)} is now a ${label}!`); }
          },
        },
          h('span', { class: 'job-emoji' }, open ? j.emoji : '🔒'),
          h('b', {}, `${label}${j.magic ? ' ✨' : ''}`),
          h('span', { class: 'stars' }, open ? stars(lvJ) : ''),
          h('span', { class: 'sub' }, open ? j.desc : j.unlock.text),
          open ? h('span', { class: 'sub' }, modsText(j)) : '',
          open && power ? h('span', { class: 'sub' }, `⚡ ${power.name}`) : '',
          open ? h('span', { class: 'sub mastery' }, `🏅 ${j.mastery.text}`) : '');
      }))));
}
