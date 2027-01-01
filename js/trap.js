// Draws the fake CAPTCHA from a round state. Used twice:
// live (interactive) and, much smaller, inside the scammer's monitor.
// It holds no game rules. It only shows the state and reports taps.

import { h, icon } from './dom.js';
import { DEMO_TEXT } from './config.js';
import { TILES } from './levels.js';
import { clock } from './replay.js';
import { busyStep, currentStep, isAsking } from './round.js';

const SITE = 'results.campus.example';
const keys = (a, b) => [h('kbd', {}, a), h('span', { class: 'plus' }, '+'), h('kbd', {}, b)];

// What the page asks for once the images are "checked".
const ASK = {
  laptop: {
    intro: 'Images matched. Finish these steps to open your result.',
    rows: [
      { steps: ['copy'], text: 'Copy your check code', button: 'Copy code', to: 'copy' },
      { steps: ['open_run'], text: 'Open the Run box', button: () => keys('Win', 'R'), to: 'open_run', label: 'On-screen keys Win + R: open the Run box' },
      { steps: ['paste', 'run'], text: 'Paste the code, then OK', button: () => keys('Ctrl', 'V'), to: 'paste', label: 'On-screen keys Ctrl + V: paste the code' },
    ],
  },
  phone: { intro: 'Images matched. Answer the box below to finish.', rows: [] },
};
const LAST_STEP = 'Only one step left. Do not close this page.';

export function createTrapView({ device, timings, onStep = () => {}, live = true }) {
  const ask = ASK[device];
  // Every control that takes a step is listed here, so that the view
  // can enable exactly one step at a time.
  const controls = new Map();
  const control = (step, el) => {
    controls.set(step, el);
    el.addEventListener('click', () => onStep(step));
    return el;
  };

  // --- the CAPTCHA card: tick box ---
  const box = control('tick', h('button', { type: 'button', role: 'checkbox', 'aria-checked': 'false', class: 'check__box', 'data-step': 'tick' },
    h('span', { class: 'check__square' }, icon('tick', 26)),
    h('span', {}, 'I am not a robot')));

  // --- nine images ---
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
  const setTile = (el, on) => el.setAttribute('aria-checked', String(on));
  const grid = h('div', { class: 'images__grid', role: 'group', 'aria-label': 'Nine images' });
  const imagesAsk = h('span', {}, '');
  const images = h('div', { class: 'images', hidden: true },
    h('p', { class: 'images__ask' }, imagesAsk, h('strong', {}, 'bicycle')),
    grid,
    control('images', h('button', { type: 'button', class: 'images__btn', 'data-step': 'images' }, 'Verify')));

  // --- the unsafe steps ---
  const rows = ask.rows.map((row, i) => {
    const content = typeof row.button === 'function' ? row.button() : row.button;
    const el = h('li', { class: 'step' },
      h('span', { class: 'step__n' }, h('span', {}, String(i + 1)), icon('tick', 16)),
      h('span', { class: 'step__text' }, row.text),
      control(row.to, h('button', { type: 'button', class: 'step__btn', 'data-step': row.to, 'aria-label': row.label }, content)));
    return { el, steps: row.steps };
  });
  const intro = h('p', { class: 'check__intro' }, ask.intro);
  const steps = h('div', { class: 'check__steps', hidden: true }, intro, rows.length ? h('ol', {}, rows.map((r) => r.el)) : null);

  // --- tricks ---
  const timerText = h('strong', { class: 'timer__value' }, '');
  const timerLabel = h('span', {}, 'Session ends in');
  const timerBar = h('span', { class: 'timer__bar' });
  const timer = h('div', { class: 'trick trick--timer', hidden: true }, icon('clock', 20), timerLabel, timerText, timerBar);
  const crowdNumber = h('strong', {}, '');
  const crowd = h('div', { class: 'trick trick--crowd', hidden: true }, icon('crowd', 20),
    h('span', {}, crowdNumber, ' people verified in the last hour'));

  const status = h('p', { class: 'check__status', role: live ? 'status' : null });
  const card = h('section', { class: 'check', 'aria-label': 'Human check (simulated)' },
    h('h2', {}, 'Quick human check'),
    h('p', { class: 'check__lead' }, 'Confirm you are human to open your result.'),
    box, images, steps, h('div', { class: 'tricks' }, timer, crowd), status);

  // --- the made-up page behind it ---
  const portal = h('div', { class: 'portal' },
    h('div', { class: 'portal__head' }, h('strong', {}, 'Campus Results'), h('span', {}, 'Semester 4')),
    h('div', { class: 'portal__sheet', 'aria-hidden': 'true' },
      [72, 54, 83, 61, 77, 48].map((w, i) => h('div', { class: 'portal__row' }, h('i', { class: `w${w}` }), h('b', {}, String([81, 74, 92, 67, 88, 79][i]))))),
    card);

  let field = null;
  let runBox = null;
  let permission = null;
  let el;

  if (device === 'laptop') {
    field = h('input', { type: 'text', readonly: true, class: 'run__field', 'aria-label': 'Simulated Run box. Paste here.', autocomplete: 'off', spellcheck: 'false' });
    // We only notice that a paste happened here. The clipboard is never read.
    const pasted = (e) => {
      e.preventDefault();
      onStep('paste');
    };
    field.addEventListener('paste', pasted);
    field.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') pasted(e);
      else if (e.key === 'Enter') onStep('run');
    });
    runBox = h('section', { class: 'win run', hidden: true, 'aria-label': 'Simulated Run box' },
      h('div', { class: 'win__bar' }, h('span', {}, 'Run'), h('span', { class: 'sim' }, 'simulated')),
      h('div', { class: 'run__body' },
        h('label', {}, h('span', {}, 'Open:'), field),
        h('div', { class: 'run__foot' }, control('run', h('button', { type: 'button', class: 'run__ok', 'data-step': 'run' }, 'OK')))));

    el = h('div', { class: 'scene scene--laptop' },
      h('div', { class: 'desk', 'aria-hidden': 'true' }, ['Notes', 'Photos', 'Project'].map((n) => h('div', { class: 'desk__icon' }, h('i'), n))),
      h('div', { class: 'win win--browser' },
        h('div', { class: 'win__bar' }, h('span', { class: 'win__tab' }, 'Semester results'), h('span', { class: 'win__dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))),
        h('div', { class: 'addr' }, SITE),
        portal),
      runBox,
      h('div', { class: 'taskbar', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')));
  } else {
    // Drawn by us. The browser is never asked for a real permission.
    permission = h('section', { class: 'permission', hidden: true, tabindex: '-1', 'aria-label': 'Simulated permission box' },
      h('span', { class: 'sim' }, 'simulated'),
      h('p', {}, icon('bell', 26), h('span', {}, h('strong', {}, SITE), ' wants to send you notifications')),
      h('div', { class: 'permission__btns' },
        h('button', { type: 'button', class: 'permission__btn', 'data-block': true, onclick: () => onStep('permission', { button: 'block' }) }, 'Block'),
        control('permission', h('button', { type: 'button', class: 'permission__btn', 'data-step': 'permission' }, 'Allow'))));
    el = h('div', { class: 'scene scene--phone' }, h('div', { class: 'addr' }, SITE), portal, permission);
  }

  // Only a drawing. Nothing is ever downloaded.
  const download = h('div', { class: 'download', hidden: true }, icon('download', 20),
    h('span', {}, 'Downloading file…', h('i', {})), h('span', { class: 'sim' }, 'simulated'));
  el.append(download);

  if (!live) {
    el.inert = true;
    el.setAttribute('aria-hidden', 'true');
  }

  let shown = null;
  let drawnTiles = null;

  return {
    el,
    /** The images chosen right now. */
    picks: () => [...tiles].filter(([, t]) => t.getAttribute('aria-checked') === 'true').map(([id]) => id),

    /** Draw this state. */
    update(state) {
      const before = shown;
      shown = state;
      const now = currentStep(state);
      const working = busyStep(state);
      const place = (id) => state.steps.findIndex((x) => x.id === id);
      const done = (id) => place(id) !== -1 && place(id) < state.index;
      const choosing = working ? working.id === 'images' : now?.id === 'images';
      const asked = done('images') && !choosing;

      for (const [step, c] of controls) {
        const enabled = now?.id === step && !state.busy;
        // aria-disabled, not disabled: keyboard focus must not jump away.
        c.setAttribute('aria-disabled', String(!enabled));
        c.classList.toggle('is-next', enabled);
      }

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
      intro.textContent = hurry ? LAST_STEP : ask.intro;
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
        field.value = done('paste') ? DEMO_TEXT : '';
      }
      if (permission) {
        // In the replay it stays, so that the tap on it can be seen.
        const tapped = !live && state.outcome === 'trapped';
        permission.hidden = !tapped && (now?.id !== 'permission' || state.busy);
      }

      download.hidden = state.outcome !== 'trapped';

      // Move the keyboard to the new thing when one opens.
      if (live && before) {
        const focus = (target) => target.focus({ preventScroll: true });
        const was = (id) => before.index > place(id);
        if (before.busy && !state.busy) {
          if (now?.id === 'images') focus(grid.firstElementChild);
          else if (now?.id === 'permission') focus(permission);
          else if (now) focus(controls.get(now.id));
        } else if (runBox && done('paste') && !was('paste')) focus(controls.get('run'));
        else if (runBox && done('open_run') && !was('open_run')) focus(field);
      }
    },

    /** Draw the tricks for this moment of the round (ms since the start). */
    tick(state, t) {
      const shownTimer = state.tricks.find((x) => x.trick === 'timer');
      timer.hidden = !shownTimer;
      if (shownTimer) {
        const left = state.timerEnded ? 0 : Math.max(0, timings.countdownMs - (t - shownTimer.t));
        const text = clock(Math.ceil(left / 1000) * 1000);
        if (timerText.textContent !== text) timerText.textContent = text;
        const label = left === 0 ? 'Time is up. You can still choose.' : 'Session ends in';
        if (timerLabel.textContent !== label) timerLabel.textContent = label;
        timerBar.style.transform = `scaleX(${left / timings.countdownMs})`;
      }
      const shownCrowd = state.tricks.find((x) => x.trick === 'crowd');
      crowd.hidden = !shownCrowd;
      if (shownCrowd) {
        const n = timings.crowdStart + Math.max(0, Math.floor((t - shownCrowd.t) / timings.crowdTickMs));
        const text = n.toLocaleString('en-US');
        if (crowdNumber.textContent !== text) crowdNumber.textContent = text;
      }
    },

    /** The replay marks the spot the player used. */
    mark({ step, button }) {
      el.querySelectorAll('.was-tapped').forEach((x) => x.classList.remove('was-tapped'));
      const target = button === 'block' ? el.querySelector('[data-block]') : controls.get(step);
      target?.classList.add('was-tapped');
    },
  };
}
