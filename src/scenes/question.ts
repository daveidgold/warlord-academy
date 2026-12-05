import { Question } from '../questions/types';
import { h, modal } from '../ui';

/** Ask a question in a modal. Resolves true if answered correctly. */
export function ask(q: Question, moveName: string): Promise<boolean> {
  return new Promise((resolve) => {
    const tag = q.subject === 'math' ? '🔢 Math' : '📖 English';
    const feedback = h('div', { class: 'feedback' });
    const buttons = q.choices.map((c, i) =>
      h('button', { class: 'choice', onclick: () => choose(i) }, c),
    );
    const { el, close } = modal(
      h('div', { class: 'q-head' }, h('span', { class: `tag ${q.subject}` }, tag),
        h('span', { class: 'q-move' }, `Power up: ${moveName}`)),
      h('div', { class: 'q-prompt' }, q.prompt),
      h('div', { class: 'choices' }, ...buttons),
      feedback,
    );
    el.classList.add('question');
    buttons[0]?.focus();

    function choose(i: number) {
      const right = i === q.answer;
      buttons.forEach((b, j) => {
        b.disabled = true;
        if (j === q.answer) b.classList.add('right');
        else if (j === i) b.classList.add('wrong');
      });
      feedback.replaceChildren(
        h('div', { class: right ? 'result good' : 'result bad' },
          right ? '⚡ POWERED UP! Double damage!' : 'Not quite. Your move still lands, just weaker.'),
        h('div', { class: 'explain' }, q.explain),
        h('button', { class: 'primary', onclick: () => { close(); resolve(right); } }, 'Strike! ▸'),
      );
      (feedback.querySelector('button.primary') as HTMLButtonElement).focus();
    }
  });
}
