import { Question, SUBJECTS } from '../questions/types';
import { settings, setSetting } from '../settings';
import { sfx } from '../sfx';
import { canSpeakAny, speak, stopSpeaking } from '../speech';
import { h, modal } from '../ui';
import type { AskTutor } from '../tutor';

export interface Answer {
  right: boolean;
  hinted: boolean;
}

/** Math from level 3 up is typed on a number pad so kids really calculate. */
export const usesNumberPad = (q: Question) =>
  q.subject === 'math' && q.level >= 3 && /^\d+$/.test(q.choices[q.answer]);

/** Feedback lines for questions that don't power up a double-damage move. */
export interface AskWords { right: string; hinted: string; wrong: string; hintNote: string; go?: string }

/** Ask a question in a modal. */
/** `who` is optional SVG markup of the character powering up, shown in the card's header. */
export function ask(q: Question, moveName: string, tutor?: AskTutor, who = '', words?: AskWords): Promise<Answer> {
  return new Promise((resolve) => {
    let hinted = false;
    let finished = false;
    const right = q.choices[q.answer];
    const sub = SUBJECTS.find((x) => x.id === q.subject);
    const tag = q.skill === 'history' ? '📜 History' : `${sub?.emoji ?? '📖'} ${sub?.name ?? 'English'}`;
    const feedback = h('div', { class: 'feedback' });
    const hintBox = h('div', { class: 'hint-box', hidden: true });
    const tutorBox = h('div', { class: 'tutor-say', hidden: true });
    const tutorSay = (line: string | null) => {
      if (!line) return;
      tutorBox.replaceChildren(h('span', { class: 'tutor-face' }, '🪶'), h('span', {}, h('b', {}, `${tutor?.name ?? 'Wren'}: `), line));
      tutorBox.hidden = false;
    };
    const readAloud = () =>
      speak([q.prompt, ...(usesNumberPad(q) ? [] : q.choices.map((c, i) => `${'ABCD'[i]}: ${c}`))]);

    const speakBtn = canSpeakAny()
      ? h('button', { class: 'small', title: 'Read it to me', 'aria-label': 'Read question aloud', onclick: readAloud }, '🔊')
      : null;
    const autoBox = canSpeakAny()
      ? h('label', { class: 'auto-read' },
          h('input', {
            type: 'checkbox',
            ...(settings().autoRead ? { checked: true } : {}),
            onchange: (e: Event) => setSetting('autoRead', (e.target as HTMLInputElement).checked),
          }),
          ' always read aloud')
      : null;

    // ----- answer area: number pad or multiple choice -----
    let answerArea: HTMLElement;
    let choiceButtons: HTMLButtonElement[] = [];
    let onKey: ((e: KeyboardEvent) => void) | null = null;

    if (usesNumberPad(q)) {
      let typed = '';
      const display = h('div', { class: 'pad-display', 'aria-live': 'polite' }, '?');
      const update = () => { display.textContent = typed || '?'; };
      const press = (k: string) => {
        if (finished) return;
        sfx.click();
        if (k === '⌫') typed = typed.slice(0, -1);
        else if (k === '✓') { if (typed) submit(typed); return; }
        else if (typed.length < 5) typed += k;
        update();
      };
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'];
      const pad = h('div', { class: 'pad' }, ...keys.map((k) =>
        h('button', { class: k === '✓' ? 'primary' : '', onclick: () => press(k) }, k)));
      onKey = (e: KeyboardEvent) => {
        if (/^\d$/.test(e.key)) press(e.key);
        else if (e.key === 'Backspace') press('⌫');
        else if (e.key === 'Enter') press('✓');
      };
      document.addEventListener('keydown', onKey);
      answerArea = h('div', { class: 'pad-wrap' }, display, pad);
      var submit = (value: string) => finish(value === right, value, () => {
        display.textContent = value === right ? `${value} ✓` : `${value} ✗  →  ${right}`;
        display.classList.add(value === right ? 'right' : 'wrong');
      });
    } else {
      choiceButtons = q.choices.map((c, i) =>
        h('button', { class: 'choice', onclick: () => chooseIndex(i) }, c));
      answerArea = h('div', { class: 'choices' }, ...choiceButtons);
      var chooseIndex = (i: number) => finish(i === q.answer, q.choices[i], () => {
        choiceButtons.forEach((b, j) => {
          b.disabled = true;
          if (j === q.answer) b.classList.add('right');
          else if (j === i) b.classList.add('wrong');
        });
      });
    }

    const hintBtn = h('button', { class: 'small hint-btn', onclick: showHint }, '💡 Hint');
    function showHint() {
      if (hinted || finished) return;
      hinted = true;
      hintBtn.disabled = true;
      if (tutor) {
        hintBox.textContent = '💡 …';
        void tutor.hint().then((tip) => { hintBox.firstChild!.textContent = `💡 ${tip}`; if (settings().autoRead) speak([tip]); });
        if (!q.hint) choiceButtons.filter((_, j) => j !== q.answer).slice(0, 2).forEach((b) => { b.disabled = true; b.classList.add('struck'); });
      } else if (q.hint) {
        hintBox.textContent = `💡 ${q.hint}`;
      } else {
        // No written tip: take away two wrong answers instead.
        const wrong = choiceButtons.filter((_, j) => j !== q.answer).slice(0, 2);
        wrong.forEach((b) => { b.disabled = true; b.classList.add('struck'); });
        hintBox.textContent = '💡 Two wrong answers are gone. Which one is right?';
      }
      hintBox.hidden = false;
      hintBox.append(h('div', { class: 'sub' }, words?.hintNote ?? 'Using a hint still powers up, at 1.5× instead of 2×.'));
      if (settings().autoRead && q.hint) speak([q.hint]);
    }

    const { el, close } = modal(
      h('div', { class: 'q-head' },
        h('span', { class: `tag ${q.subject}` }, tag),
        h('span', { class: 'q-move' }, who ? h('span', { class: 'q-who', html: who }) : '', `Power up: ${moveName}`),
        speakBtn),
      h('div', { class: 'q-prompt' }, q.prompt),
      answerArea,
      h('div', { class: 'q-tools' }, hintBtn, autoBox),
      hintBox,
      tutorBox,
      feedback,
    );
    if (tutor) void tutor.before().then((line) => { if (!finished) tutorSay(line); });
    el.classList.add('question');
    (el.querySelector('.choice, .pad button') as HTMLButtonElement | null)?.focus();
    if (settings().autoRead) readAloud();

    function finish(isRight: boolean, chosen: string, mark: () => void) {
      if (finished) return;
      finished = true;
      if (onKey) document.removeEventListener('keydown', onKey);
      stopSpeaking();
      mark();
      hintBtn.disabled = true;
      el.querySelectorAll<HTMLButtonElement>('.pad button').forEach((b) => (b.disabled = true));
      (isRight ? sfx.correct : sfx.wrong)();
      const msg = isRight
        ? hinted ? words?.hinted ?? '⚡ Powered up! 1.5× damage!' : words?.right ?? '⚡ POWERED UP! Double damage!'
        : words?.wrong ?? 'Not quite. Your move still lands, just weaker.';
      const go = h('button', { class: 'primary', onclick: () => { stopSpeaking(); close(); resolve({ right: isRight, hinted }); } }, words?.go ?? 'Strike! ▸');
      feedback.replaceChildren(
        h('div', { class: isRight ? 'result good' : 'result bad' }, msg),
        h('div', { class: 'explain' }, q.explain),
        go,
      );
      if (settings().autoRead && !isRight) speak([q.explain]);
      go.focus();
      if (tutor) {
        tutorBox.hidden = true;
        void tutor.after(isRight, hinted, chosen).then((line) => { tutorSay(line); if (line && settings().autoRead && isRight) speak([line]); });
      }
    }
  });
}
