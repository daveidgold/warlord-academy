import {
  WEIGHT_LABELS, buildReport, exportLists, hasCustom, importLists, parentOf, parseHomework, parseSpelling, setGrade,
} from '../parent';
import { SUBJECTS } from '../questions/types';
import { Save, load, store } from '../state';
import { sfx } from '../sfx';
import { h, mount } from '../ui';

type Tab = 'report' | 'settings' | 'lists';

/** Parent corner: PIN gate, then report, settings and custom lists. */
export function parentCorner(back: () => void): void {
  const s = load();
  if (!s) {
    mount(h('div', { class: 'scene parent' },
      h('h2', {}, '👪 Parent corner'),
      h('p', {}, 'Start a game first. Then you can set subjects, see progress and add your own lists here.'),
      h('button', { class: 'primary', onclick: back }, '◂ Back')));
    return;
  }
  const p = parentOf(s);
  if (!p.pin) return setPin(s, back);
  pinGate(s, back);
}

function pinPad(title: string, sub: string, onDone: (pin: string) => void, back: () => void, extra?: HTMLElement): void {
  let typed = '';
  const dots = h('div', { class: 'pin-dots' });
  const draw = () => { dots.textContent = '●'.repeat(typed.length) + '○'.repeat(4 - typed.length); };
  draw();
  const press = (k: string) => {
    if (k === '⌫') typed = typed.slice(0, -1);
    else if (typed.length < 4) typed += k;
    draw();
    if (typed.length === 4) { const t = typed; typed = ''; setTimeout(() => { draw(); onDone(t); }, 150); }
  };
  mount(h('div', { class: 'scene parent pin-screen' },
    h('h2', {}, '👪 Parent corner'),
    h('h3', {}, title),
    h('p', { class: 'sub' }, sub),
    dots,
    h('div', { class: 'pad pin-pad' }, ...['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k) =>
      k ? h('button', { onclick: () => press(k) }, k) : h('span', {}))),
    extra ?? '',
    h('button', { class: 'small', onclick: back }, '◂ Back to the game')));
}

function setPin(s: Save, back: () => void, first?: string): void {
  pinPad(first ? 'Type the PIN again' : 'Make a 4-digit parent PIN',
    'The PIN keeps these settings for grown-ups only.',
    (pin) => {
      if (!first) return setPin(s, back, pin);
      if (pin !== first) return setPin(s, back);
      parentOf(s).pin = pin;
      store(s);
      panel(s, back, 'settings');
    }, back);
}

function pinGate(s: Save, back: () => void, msg = 'Type your parent PIN.'): void {
  const forgot = h('button', { class: 'small link', onclick: () => resetPin(s, back) }, 'Forgot the PIN?');
  pinPad('Grown-ups only', msg, (pin) => {
    if (pin === parentOf(s).pin) panel(s, back, 'report');
    else { sfx.wrong?.(); pinGate(s, back, 'That PIN did not match. Try again.'); }
  }, back, forgot);
}

/** A grown-up question resets the PIN. */
function resetPin(s: Save, back: () => void): void {
  const a = 13 + Math.floor(Math.random() * 7), b = 12 + Math.floor(Math.random() * 7);
  const input = h('input', { class: 'name', inputmode: 'numeric', placeholder: 'Answer' }) as HTMLInputElement;
  const note = h('p', { class: 'sub' }, '');
  mount(h('div', { class: 'scene parent' },
    h('h2', {}, '👪 Reset the parent PIN'),
    h('p', {}, `To prove you are a grown-up: what is ${a} × ${b}?`),
    input, note,
    h('div', { class: 'row' },
      h('button', { class: 'primary', onclick: () => {
        if (Number(input.value) === a * b) { parentOf(s).pin = undefined; store(s); setPin(s, back); }
        else note.textContent = 'Not quite. Try again.';
      } }, 'Check'),
      h('button', { onclick: back }, '◂ Back'))));
}

function panel(s: Save, back: () => void, tab: Tab): void {
  const go = (t: Tab) => panel(s, back, t);
  const tabs = h('div', { class: 'tabs' },
    ...([['report', '📈 Progress'], ['settings', '⚙️ Subjects & grade'], ['lists', '📝 My lists']] as [Tab, string][]).map(([id, label]) =>
      h('button', { class: id === tab ? 'primary' : '', onclick: () => go(id) }, label)));
  const body = tab === 'report' ? reportView(s) : tab === 'settings' ? settingsView(s, () => go('settings'), () => { parentOf(s).pin = undefined; store(s); setPin(s, back); }) : listsView(s, () => go('lists'));
  mount(h('div', { class: 'scene parent' },
    h('div', { class: 'row parent-head' }, h('h2', {}, `👪 Parent corner · ${s.name}`), h('button', { class: 'small', onclick: back }, '◂ Back to the game')),
    tabs, body));
}

const subjectName = (id: string) => { const x = SUBJECTS.find((y) => y.id === id); return x ? `${x.emoji} ${x.name}` : id; };

function reportView(s: Save): HTMLElement {
  const r = buildReport(s);
  if (!r.total) return h('div', { class: 'card' }, h('p', {}, 'No answers yet. Play a little, then come back to see progress here.'));
  const chip = (x: { subject: string; skill: string; pct: number; answered: number }) =>
    h('span', { class: 'chip' }, `${subjectName(x.subject).split(' ')[0]} ${x.skill} · ${x.pct}% of ${x.answered}`);
  return h('div', { class: 'report' },
    h('p', { class: 'sub' }, `${r.total} answers over ${r.days} day${r.days === 1 ? '' : 's'} of play.`),
    h('div', { class: 'grid2' },
      h('div', { class: 'card' }, h('h3', {}, '🌱 Needs practice'),
        r.needsPractice.length ? h('div', { class: 'chips' }, ...r.needsPractice.slice(0, 8).map(chip))
          : h('p', { class: 'sub' }, 'Nothing stands out yet. Skills show here after 4 or more answers below 60% right.')),
      h('div', { class: 'card' }, h('h3', {}, '⭐ Going great'),
        r.strong.length ? h('div', { class: 'chips' }, ...r.strong.slice(0, 8).map(chip))
          : h('p', { class: 'sub' }, 'Skills show here after 5 or more answers at 85% right or better.'))),
    h('div', { class: 'card' }, h('h3', {}, 'By subject (last 6 weeks)'),
      ...r.subjects.map((x) => h('div', { class: 'subj-row' },
        h('div', { class: 'subj-name' }, h('b', {}, subjectName(x.id)), h('div', { class: 'sub' }, `Level ${x.level} of 5 · ${x.pct}% right overall${x.recentPct !== null ? ` · ${x.recentPct}% this week` : ''}`)),
        h('div', { class: 'weeks', title: 'Percent right each week, oldest on the left' },
          ...x.weeks.map((w, i) => h('div', { class: 'wk' },
            h('div', { class: `bar${w === null ? ' empty' : w < 60 ? ' low' : w >= 85 ? ' high' : ''}`, style: `height:${w ?? 4}%` }),
            h('span', {}, i === 5 ? 'now' : `-${5 - i}w`))))))),
    h('div', { class: 'card' }, h('h3', {}, 'Every skill'),
      h('table', { class: 'skills' },
        h('tr', {}, h('th', {}, 'Subject'), h('th', {}, 'Skill'), h('th', {}, 'Answers'), h('th', {}, 'Right')),
        ...r.skills.map((x) => h('tr', {}, h('td', {}, subjectName(x.subject)), h('td', {}, x.skill), h('td', {}, String(x.answered)),
          h('td', { class: x.pct < 60 ? 'low' : x.pct >= 85 ? 'high' : '' }, `${x.pct}%`))))));
}

function settingsView(s: Save, rerender: () => void, changePin: () => void): HTMLElement {
  const p = parentOf(s);
  const rows = SUBJECTS.map((sub) => h('div', { class: 'weight-row' },
    h('span', { class: 'subj' }, `${sub.emoji} ${sub.name}`),
    h('div', { class: 'seg' }, ...WEIGHT_LABELS.map((label, w) => h('button', {
      class: p.weights[sub.id] === w ? 'primary' : '',
      onclick: () => { p.weights[sub.id] = w; store(s); rerender(); },
    }, label))),
    sub.id === 'custom' && !hasCustom(p) ? h('span', { class: 'sub' }, 'Add a list under My lists first.') : ''));
  return h('div', {},
    h('div', { class: 'card' }, h('h3', {}, 'Subjects'),
      h('p', { class: 'sub' }, 'Choose how often each subject comes up in battles and at Study Stones. "Normal" is the default. Local history questions in each land count as English.'),
      ...rows),
    h('div', { class: 'card' }, h('h3', {}, 'Grade'),
      h('p', { class: 'sub' }, 'Sets the starting level. Questions still move up after 3 right in a row and down after 2 misses.'),
      h('div', { class: 'seg' }, ...([2, 3] as const).map((g) => h('button', {
        class: p.grade === g ? 'primary' : '',
        onclick: () => { setGrade(s, g); store(s); rerender(); },
      }, `Grade ${g}`)))),
    h('div', { class: 'card' }, h('h3', {}, 'Tutor'),
      h('p', { class: 'sub' }, 'Wren the tutor gives tips before tricky questions, hints, honest feedback after each answer, and a recap after battles. It remembers which skills need practice.'),
      h('div', { class: 'seg' },
        h('button', { class: (p.tutor ?? 'pretend') === 'pretend' ? 'primary' : '', onclick: () => { p.tutor = 'pretend'; store(s); rerender(); } }, 'Pretend tutor (free, no AI)'),
        h('button', { disabled: true, title: 'Coming later' }, 'AI tutor (coming later)'))),
    h('div', { class: 'card' }, h('h3', {}, 'Hard mode'),
      h('p', { class: 'sub' }, 'Off: a knocked-out teammate who is not revived within 3 turns sits out the rest of that battle. On: they leave the team for good (the hero never does).'),
      h('div', { class: 'seg' }, ...([[false, 'Off'], [true, 'On: permanent loss']] as const).map(([v, label]) => h('button', {
        class: !!p.hardMode === v ? 'primary' : '',
        onclick: () => { p.hardMode = v; store(s); rerender(); },
      }, label)))),
    h('div', { class: 'card' }, h('h3', {}, 'PIN'),
      h('button', { class: 'small', onclick: changePin }, 'Change PIN')));
}

function listsView(s: Save, rerender: () => void): HTMLElement {
  const p = parentOf(s);
  const spell = h('textarea', { rows: 4, placeholder: 'Paste this week\'s spelling words, one per line or with commas.' }) as HTMLTextAreaElement;
  const hw = h('textarea', { rows: 4, placeholder: 'One per line:  question | answer | wrong | wrong | wrong\nExample:  What is the capital of France? | Paris | Rome | London | Madrid' }) as HTMLTextAreaElement;
  const note = h('p', { class: 'sub lists-note' }, '');
  const fileIn = h('input', { type: 'file', accept: '.json,application/json', hidden: true }) as HTMLInputElement;
  fileIn.onchange = async () => {
    const f = fileIn.files?.[0];
    if (!f) return;
    try {
      const n = importLists(p, await f.text());
      store(s);
      rerender();
      alertNote(`Added ${n.spelling} words and ${n.items} questions.`);
    } catch (e) { note.textContent = String((e as Error).message ?? e); }
  };
  const exportBox = h('textarea', { rows: 4, readonly: true, hidden: true }) as HTMLTextAreaElement;
  return h('div', {},
    h('div', { class: 'card' }, h('h3', {}, `🔤 Spelling words (${p.spelling.length})`),
      p.spelling.length ? h('div', { class: 'chips' }, ...p.spelling.map((w) => h('button', {
        class: 'chip removable', title: 'Remove', onclick: () => { p.spelling = p.spelling.filter((x) => x !== w); store(s); rerender(); },
      }, `${w} ✕`))) : h('p', { class: 'sub' }, 'No words yet.'),
      spell,
      h('div', { class: 'row' },
        h('button', { class: 'primary', onclick: () => {
          const words = parseSpelling(spell.value);
          p.spelling = [...new Set([...p.spelling, ...words])];
          if (words.length && !p.weights.custom) p.weights.custom = 2;
          store(s); rerender();
        } }, 'Add words'),
        p.spelling.length ? h('button', { class: 'small', onclick: () => { p.spelling = []; store(s); rerender(); } }, 'Clear all') : '')),
    h('div', { class: 'card' }, h('h3', {}, `📝 Homework questions (${p.items.length})`),
      ...p.items.map((it, i) => h('div', { class: 'hw-row' },
        h('span', {}, `${it.q} → `, h('b', {}, it.a)),
        h('button', { class: 'small', onclick: () => { p.items.splice(i, 1); store(s); rerender(); } }, '✕'))),
      hw,
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: () => {
        const items = parseHomework(hw.value);
        p.items.push(...items);
        if (items.length && !p.weights.custom) p.weights.custom = 2;
        store(s); rerender();
      } }, 'Add questions'))),
    h('div', { class: 'card' }, h('h3', {}, '💾 Save or load lists'),
      h('p', { class: 'sub' }, 'Save your lists as a file to use on another device, or load a list file.'),
      h('div', { class: 'row' },
        h('button', { onclick: () => {
          const text = exportLists(p);
          try {
            const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: `warlord-academy-lists-${s.name}.json` });
            document.body.append(a); a.click(); a.remove();
          } catch { /* downloads may be blocked; the text box below still works */ }
          exportBox.hidden = false; exportBox.value = text; exportBox.select();
        } }, '⬇️ Save to file'),
        h('button', { onclick: () => fileIn.click() }, '⬆️ Load a file'), fileIn),
      exportBox, note));

  function alertNote(t: string) { setTimeout(() => { const n = document.querySelector('.parent .lists-note'); if (n) n.textContent = t; }, 0); }
}
