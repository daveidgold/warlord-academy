import { ANIMALS } from '../data/units';
import { FAV_BONUS, JOB_MAX, JP_TO_REACH, Job, WeaponKind, isMagicWeapon, jobById, jobsFor } from '../data/jobs';
import { Ability, STATUS, TALENT_SLOTS, abilitiesOf } from '../data/skills';
import {
  MAX_LEVEL, VARIANTS, battleSkills, canLearn, hasFavWeapon, hasLearned, heroEmoji, learn, learnable, learnedIds, pointsLeft, secondJobOf, secondJobs, setSecondJob, toggleTalent, wornTalents, jobLevelFor, jobOf, jobUnlocked, jpOf, levelFor, masteredJobs, setJob, unitDefFor, variantOf, xpOf, xpToReach,
} from '../growth';
import { ITEMS } from '../gear/items';
import { ensureGear } from '../gear/gear';
import { TEAM_MAX, activeTeam, mpMax, toggleTeam } from '../mp';
import { hasSprite, spriteSvg } from '../art/sprites';
import { heroPortrait } from '../art/portraits';
import { settings } from '../settings';
import { sfx } from '../sfx';
import { Save, store } from '../state';
import { confetti, h, mount } from '../ui';

let selected = 'hero';
let note = '';
/** Job whose skill book is open, per screen visit. */
let viewing = '';
/** Open the Team menu on this teammate next time. */
export const showTeammate = (id: string) => { selected = id; viewing = ''; };

const WEAPON_NAME: Record<WeaponKind, string> = { sword: '⚔️ swords', bow: '🏹 bows', staff: '🪄 staffs', dagger: '🗡️ daggers', claw: '🐾 claw guards', bell: '🔔 magic bells' };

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
  const icon: Record<string, string> = { hp: '❤️', atk: '⚔️', def: '🛡️', move: '👣', range: '🎯', speed: '💨', mag: '🔮' };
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
    return h('button', { class: `roster-chip${id === selected ? ' chosen' : ''}${inTeam ? ' fighting' : ''}`, onclick: () => { selected = id; viewing = ''; sfx.click(); rerender(); } },
      portrait(s, id),
      h('b', {}, nameOf(s, id)),
      h('span', { class: 'sub' }, `Lv ${levelFor(s, id)} · ${j.emoji} ${j.name}`),
      learnable(s, id).length ? h('span', { class: 'pts' }, '📖 New skill!') : '',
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
          stat('👣', 'Move', d.move), stat('🎯', 'Range', d.range), stat('💨', 'Speed', d.speed), ...(d.mag ? [stat('🔮', 'Magic', d.mag)] : []), stat('🔷', 'MP', mpMax(s, id))),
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
    loadout(s, id, rerender),
    skillBook(s, id, rerender),
    h('div', { class: 'card' },
      h('h3', {}, '🎓 Jobs'),
      h('p', { class: 'sub' }, `Tap a job to open its skill book. Battles earn job points (JP) for the job you are using. Master a job (${JOB_MAX} stars) to keep its bonus forever. ✨ marks magic jobs.`),
      h('div', { class: 'jobs' }, ...jobsFor(kind(id)).map((j) => {
        const open = jobUnlocked(s, id, j);
        const known = abilitiesOf(j.id).filter((a) => hasLearned(s, id, a.id)).length;
        return h('button', {
          class: `job${j.id === job.id ? ' chosen' : ''}${j.id === (viewing || job.id) ? ' viewing' : ''}${j.magic ? ' magic' : ''}${open ? '' : ' locked'}`,
          onclick: () => { viewing = j.id; sfx.click(); rerender(); document.querySelector('.book')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
        },
          h('span', { class: 'job-emoji' }, open ? j.emoji : '🔒'),
          h('b', {}, `${jobLabel(id, j)}${j.magic ? ' ✨' : ''}`),
          h('span', { class: 'stars' }, open ? stars(jobLevelFor(s, id, j.id)) : ''),
          h('span', { class: 'sub' }, j.desc),
          open ? h('span', { class: 'sub' }, modsText(j)) : h('span', { class: 'sub' }, `🔒 ${j.unlock.text}`),
          open ? h('span', { class: 'sub' }, `📖 ${known} of ${abilitiesOf(j.id).length} learned`) : '',
          j.id === job.id ? h('span', { class: 'pts' }, 'Using now') : '',
          open && abilitiesOf(j.id).some((a) => canLearn(s, id, a)) ? h('span', { class: 'pts' }, '📖 New skill!') : '',
          open ? h('span', { class: 'sub mastery' }, `🏅 ${j.mastery.text}`) : '');
      }))));
}

const jobLabel = (id: string, j: Job) => (j.id === 'native' && id !== 'hero' ? ANIMALS[id].role : j.name);

/** One line of numbers for a skill or talent. */
function abilityInfo(a: Ability): string {
  if (a.kind === 'talent') return '🌟 Talent: always on while you wear it';
  const parts = [`${a.mp} MP`];
  if (a.aim !== 'self') parts.push(a.range ? `reach ${a.range}` : 'your attack reach');
  if (a.dmg) parts.push(`${a.dmg}× damage`);
  if (a.status) parts.push(`${STATUS[a.status].emoji} ${STATUS[a.status].name}`);
  return parts.join(' · ');
}

/** The open job's skills and talent, with Learn buttons. Locked jobs can be browsed too. */
function skillBook(s: Save, id: string, rerender: (msg?: string) => void): HTMLElement {
  const cur = jobOf(s, id);
  const j = jobById(viewing) && jobById(viewing)!.for === kind(id) ? jobById(viewing)! : cur;
  const open = jobUnlocked(s, id, j);
  const left = pointsLeft(s, id, j.id);
  const label = jobLabel(id, j);
  const power = j.power ?? (id !== 'hero' ? ANIMALS[id].power : undefined);
  return h('div', { class: 'card book' },
    h('div', { class: 'book-head' },
      h('h3', {}, `📖 ${j.emoji} ${label} skill book`),
      open ? h('span', { class: 'pts' }, `${left} JP to spend`) : h('span', { class: 'sub' }, `🔒 ${j.unlock.text}`),
      open && j.id !== cur.id ? h('button', { class: 'primary', onclick: () => {
        if (setJob(s, id, j.id)) { sfx.heal(); rerender(`${nameOf(s, id)} is now a ${label}!`); }
      } }, `Become a ${label}`) : ''),
    power ? h('p', { class: 'sub' }, `⚡ Power Move: ${power.name}. ${power.desc || 'A strong hit.'}`) : '',
    h('p', { class: 'sub' }, `💛 Best with ${WEAPON_NAME[j.fav]}: +${isMagicWeapon(j.fav) ? `${FAV_BONUS.mag} magic` : `${FAV_BONUS.atk} attack`}${j.id === cur.id ? (hasFavWeapon(s, id) ? ' ✅ You have it on!' : '. Change weapons in Gear.') : '.'}`),
    h('div', { class: 'skills-list' }, ...abilitiesOf(j.id).map((a) => {
      const known = hasLearned(s, id, a.id);
      const can = canLearn(s, id, a);
      return h('div', { class: `skill ${a.kind}${known ? ' known' : ''}` },
        h('span', { class: 'ic' }, a.emoji),
        h('b', {}, a.name),
        h('div', { class: 'sub' }, a.desc),
        h('div', { class: 'sub' }, abilityInfo(a)),
        h('span', {}),
        known ? h('span', { class: 'sub mastery' }, '✅ Learned')
          : h('button', { class: `small${can ? ' primary' : ''}`, disabled: !can, onclick: () => {
            if (learn(s, id, a.id)) { sfx.victory(); confetti(20); rerender(`${a.emoji} ${nameOf(s, id)} learned ${a.name}!`); }
          } }, can ? `Learn for ${a.jp} JP` : !open ? `${a.jp} JP` : `Needs ${a.jp} JP (${a.jp - left} more)`));
    })));
}

/** What this teammate takes into battle: a second job's skills and two talents. */
function loadout(s: Save, id: string, rerender: (msg?: string) => void): HTMLElement | string {
  if (!learnedIds(s, id).length) return '';
  const seconds = secondJobs(s, id), second = secondJobOf(s, id);
  const known = jobsFor(kind(id)).flatMap((j) => abilitiesOf(j.id)).filter((a) => a.kind === 'talent' && hasLearned(s, id, a.id));
  const worn = wornTalents(s, id).map((t) => t.id);
  const ready = battleSkills(s, id);
  return h('div', { class: 'card' },
    h('h3', {}, '🎒 Ready for battle'),
    h('p', { class: 'sub' }, ready.length ? `Skills: ${ready.map((k) => `${k.emoji} ${k.name}`).join(', ')}` : 'No skills for this job yet.'),
    seconds.length ? h('b', {}, 'Bring skills from a second job') : '',
    seconds.length ? h('div', { class: 'loadout' },
      h('button', { class: `small${second ? '' : ' on'}`, onclick: () => { setSecondJob(s, id, undefined); sfx.click(); rerender(); } }, 'None'),
      ...seconds.map((j) => h('button', { class: `small${second?.id === j.id ? ' on' : ''}`, onclick: () => {
        setSecondJob(s, id, j.id); sfx.click(); rerender(`${nameOf(s, id)} brings ${jobLabel(id, j)} skills along.`);
      } }, `${j.emoji} ${jobLabel(id, j)}`))) : '',
    known.length ? h('b', {}, `Talents (wear up to ${TALENT_SLOTS})`) : '',
    known.length ? h('div', { class: 'loadout' }, ...known.map((t) => h('button', { class: `small${worn.includes(t.id) ? ' on' : ''}`, title: t.desc, onclick: () => {
      if (!toggleTalent(s, id, t.id)) return rerender(`You can wear ${TALENT_SLOTS} talents. Take one off first.`);
      sfx.click(); rerender();
    } }, `${t.emoji} ${t.name}: ${t.desc}`))) : '');
}
