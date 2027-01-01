// Level 1: tick box, nine images, then the unsafe step.

import { DEMO_TEXT } from '../config.js?v=05f5e81411';
import { h, icon } from '../dom.js?v=05f5e81411';
import { TILES } from '../levels.js?v=05f5e81411';
import { busyStep, currentStep, isAsking } from '../round.js?v=05f5e81411';

// What the page asks for once the images are right.
const ASK = {
  laptop: {
    intro: 'Images matched. Finish these steps to unlock your free year.',
    rows: [
      { steps: ['copy'], text: 'Copy your check code', button: 'Copy code', to: 'copy' },
      { steps: ['open_run'], text: 'Open the Run box', button: 'Open it', to: 'open_run', label: 'Open the Run box on this page' },
      { steps: ['paste', 'run'], text: 'Paste the code, then OK', button: 'Paste', to: 'paste', label: 'Paste the code into the Run box' },
    ],
  },
  phone: { intro: 'Images matched. Last check to unlock your free year:', rows: [] },
};

export function checkPart({ device, level, site, timings, control, tricks, onStep, onPage, live }) {
  const ask = ASK[device];
  let shown = null;
  let drawnTiles = null;

  const box = control('tick', h('button', { type: 'button', role: 'checkbox', 'aria-checked': 'false', class: 'check__box' },
    h('span', { class: 'check__square' }, icon('tick', 26)),
    h('span', {}, 'I am not a robot')));

  // --- nine images ---
  const setTile = (el, on) => el.setAttribute('aria-checked', String(on));
  const tiles = new Map(TILES.map((tile) => {
    const el = h('button', {
      type: 'button', role: 'checkbox', 'aria-checked': 'false', 'aria-label': tile.label,
      class: `tile tile--${tile.cell}`, 'data-tile': tile.id,
    }, h('span', { class: 'tile__tick' }, icon('tick', 20)));
    el.addEventListener('click', () => {
      if (shown && currentStep(shown)?.id === 'images' && !shown.busy) setTile(el, el.getAttribute('aria-checked') !== 'true');
    });
    return [tile.id, el];
  }));
  const grid = h('div', { class: 'images__grid', role: 'group', 'aria-label': 'Nine images' });
  const imagesAsk = h('span', {}, '');
  const images = h('div', { class: 'images', hidden: true },
    h('p', { class: 'images__ask' }, imagesAsk, h('strong', {}, 'bicycle')),
    grid,
    control('images', h('button', { type: 'button', class: 'images__btn' }, 'Verify')));

  // --- the unsafe steps ---
  const buttons = new Map();
  const rows = ask.rows.map((row, i) => {
    const button = control(row.to, h('button', { type: 'button', class: 'step__btn', 'aria-label': row.label }, row.button));
    buttons.set(row.to, button);
    const el = h('li', { class: 'step' },
      h('span', { class: 'step__n' }, h('span', {}, String(i + 1)), icon('tick', 16)),
      h('span', { class: 'step__text' }, row.text), button);
    return { el, steps: row.steps };
  });
  const intro = h('p', { class: 'check__intro' }, ask.intro);

  // --- phones: a double tap. The Allow button takes exactly the place of the first one.
  // It is drawn by us. The browser is never asked for a real permission.
  let double = null;
  if (device === 'phone') {
    const first = control('tap', h('button', { type: 'button', class: 'double__btn' }, icon('tap', 26), 'Double tap here'));
    const second = control('allow', h('button', { type: 'button', class: 'double__btn' }, 'Allow'), 'allow');
    const swap = h('div', { class: 'double__swap', role: 'group', 'aria-label': 'Simulated permission box', hidden: true },
      h('span', { class: 'sim' }, 'simulated'),
      h('p', {}, h('strong', {}, site), ' wants to save files on your phone'), second);
    const hint = h('p', { class: 'typed__hint', role: live ? 'alert' : null });
    double = { first, second, swap, hint, slips: 0, el: h('div', { class: 'double' }, h('div', { class: 'double__spot' }, first, swap), hint) };
  }
  const steps = h('div', { class: 'check__steps', hidden: true }, intro, rows.length ? h('ol', {}, rows.map((r) => r.el)) : null, double?.el);

  const status = h('p', { class: 'check__status', role: live ? 'status' : null });
  const card = h('section', { class: 'check', 'aria-label': 'Human check (simulated)' },
    h('h2', {}, 'Quick human check'),
    h('p', { class: 'check__lead' }, 'Confirm you are human to claim your free year.'),
    box, images, steps, tricks, status);

  let field = null;
  let runBox = null;
  let keyNote = null;

  if (device === 'laptop') {
    field = h('input', { type: 'text', readonly: true, class: 'run__field', 'aria-label': 'Simulated Run box. Paste here.', autocomplete: 'off', spellcheck: 'false' });
    // We only notice that a paste happened here. The clipboard is never read.
    const pasted = (e) => {
      e.preventDefault();
      onStep('paste', {});
    };
    field.addEventListener('paste', pasted);
    field.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key?.toLowerCase() === 'v') pasted(e);
      else if (e.key === 'Enter') onStep('run', {});
    });
    const ok = control('run', h('button', { type: 'button', class: 'run__ok' }, 'OK'));
    buttons.set('run', ok);
    keyNote = h('p', { class: 'run__note', hidden: true }, 'Use this box. If the real Run box opened too, close it with Esc.');
    runBox = h('section', { class: 'win run', hidden: true, 'aria-label': 'Simulated Run box' },
      h('div', { class: 'win__bar' }, h('span', {}, 'Run'), h('span', { class: 'sim' }, 'simulated')),
      h('div', { class: 'run__body' },
        h('label', {}, h('span', {}, 'Open:'), field),
        keyNote,
        h('div', { class: 'run__foot' }, ok)));
  }

  return {
    card,
    overlays: [runBox].filter(Boolean),
    answer: (step) => (step === 'images'
      ? { picked: [...tiles].filter(([, t]) => t.getAttribute('aria-checked') === 'true').map(([id]) => id) }
      : {}),

    /** Returns the element that should get the keyboard, if something new opened. */
    update(state, before) {
      shown = state;
      const now = currentStep(state);
      const working = busyStep(state);
      const place = (id) => state.steps.findIndex((x) => x.id === id);
      const done = (id) => place(id) !== -1 && place(id) < state.index;
      const choosing = working ? working.id === 'images' : now?.id === 'images';
      const asked = done('images') && !choosing;

      box.setAttribute('aria-checked', String(asked));
      box.classList.toggle('is-checking', working?.id === 'tick');

      if (state.tiles !== drawnTiles) {
        // A new order, at the start and after every wrong try.
        drawnTiles = state.tiles;
        tiles.forEach((t) => setTile(t, false));
        grid.replaceChildren(...state.tiles.map((id) => tiles.get(id)).filter(Boolean));
      }
      imagesAsk.textContent = state.tries > 0 ? 'Try again. All images with a' : 'Select all images with a';
      images.classList.toggle('is-retry', state.tries > 0);
      images.hidden = !choosing;
      if (!live) tiles.forEach((t, id) => setTile(t, state.picked.includes(id)));

      steps.hidden = !asked;
      card.classList.toggle('is-choosing', choosing);
      card.classList.toggle('is-long', asked);
      rows.forEach((row) => {
        const finished = row.steps.every(done);
        row.el.classList.toggle('is-done', finished);
        row.el.classList.toggle('is-now', !finished && !state.busy && row.steps.includes(now?.id));
      });

      const hurry = state.tricks.some((x) => x.trick === 'last');
      intro.textContent = hurry ? level.words.last : ask.intro;
      intro.classList.toggle('is-trick', hurry);

      const again = choosing && !working && state.tries > 0;
      const message = state.outcome === 'trapped' ? 'Thank you. You are verified.'
        : working ? working.busyText
          : again ? 'Try again. Select every image with a bicycle, and nothing else.'
            : isAsking(state) ? intro.textContent : '';
      if (status.textContent !== message) status.textContent = message;
      // The intro already shows this on screen, so the copy is for screen readers.
      status.classList.toggle('sr-only', again || message === intro.textContent);

      if (runBox) {
        runBox.hidden = !done('open_run');
        keyNote.hidden = !state.usedKey;
        card.classList.toggle('is-beside', !runBox.hidden);
        field.value = done('paste') ? DEMO_TEXT : '';
      }
      if (double) {
        // In the replay the box stays, so that the second tap can be seen.
        const hit = state.outcome === 'trapped';
        double.swap.hidden = hit ? live : now?.id !== 'allow';
        double.el.hidden = hit && live;
        if (before && !state.outcome && before.index > state.index) {
          double.slips += 1;
          double.hint.textContent = 'Too slow. Tap twice, quickly.';
        }
      }

      if (!before || state.outcome) return null;
      const was = (id) => before.index > place(id);
      if (before.busy && !state.busy) {
        if (now?.id === 'images') return grid.firstElementChild;
        return double && now?.id === 'tap' ? double.first : buttons.get(now?.id);
      }
      if (double && before.index !== state.index && asked) return now.id === 'allow' ? double.second : double.first;
      if (runBox && done('paste') && !was('paste')) return buttons.get('run');
      if (runBox && done('open_run') && !was('open_run')) return field;
      return null;
    },

    /** Live only: when no second tap comes, the page puts the first button back. */
    tick(state, t) {
      if (!live || !double || state.outcome || currentStep(state)?.id !== 'allow') return;
      if (t - state.since < (double.slips > 0 ? timings.secondTapSlowMs : timings.secondTapMs)) return;
      // Not from here: this can run while another event is still being handled.
      setTimeout(() => onPage('allow', { choice: 'late' }));
    },
  };
}
