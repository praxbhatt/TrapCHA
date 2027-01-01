// Draws the trap from a round state. Used twice:
// live (interactive) and, much smaller, inside the scammer's monitor.
// It holds no game rules. It only shows the state and reports taps.
//
// This file draws what all levels share: the made-up page, the desktop, the
// tricks and the download. What the page asks for is in js/parts/.

import { h, icon } from './dom.js?v=a408878255';
import { endingOf } from './levels.js?v=a408878255';
import { alertPart } from './parts/alert.js?v=a408878255';
import { checkPart } from './parts/check.js?v=a408878255';
import { clock } from './replay.js?v=a408878255';
import { currentStep } from './round.js?v=a408878255';

const SITE = 'results.campus.example';
const PARTS = { check: checkPart, alert: alertPart };

export function createTrapView({ device, level, timings, onStep = () => {}, live = true }) {
  const version = level.versions[device];

  // Every control that takes a step is listed here, so that the view can
  // enable exactly one step at a time.
  const controls = [];
  const control = (step, el, choice = null) => {
    const first = version.steps.find((s) => s.id === step)?.choices;
    const main = choice === null || Object.keys(first)[0] === choice;
    controls.push({ step, choice, el, main });
    el.dataset[main ? 'step' : 'other'] = step;
    el.addEventListener('click', () => onStep(step, choice === null ? {} : { choice }));
    return el;
  };

  // --- tricks: the part decides where they are shown ---
  const timerText = h('strong', { class: 'timer__value' }, '');
  const timerLabel = h('span', {}, level.words.timer);
  const timerBar = h('span', { class: 'timer__bar' });
  const timer = h('div', { class: 'trick trick--timer', hidden: true }, icon('clock', 20), timerLabel, timerText, timerBar);
  const crowdNumber = h('strong', {}, '');
  const crowd = h('div', { class: 'trick trick--crowd', hidden: true }, icon('crowd', 20), h('span', {}, crowdNumber, level.words.crowd));
  const tricks = h('div', { class: 'tricks' }, timer, crowd);

  const part = PARTS[level.look]({ device, level, site: SITE, control, tricks, onStep, live });

  // --- the made-up page ---
  const portal = h('div', { class: 'portal' },
    h('div', { class: 'portal__head' }, h('strong', {}, 'Campus Results'), h('span', {}, 'Semester 4')),
    h('div', { class: 'portal__sheet', 'aria-hidden': 'true' },
      [72, 54, 83, 61, 77, 48].map((w, i) => h('div', { class: 'portal__row' }, h('i', { class: `w${w}` }), h('b', {}, String([81, 74, 92, 67, 88, 79][i]))))),
    part.card);

  const el = device === 'laptop'
    ? h('div', { class: 'scene scene--laptop' },
      h('div', { class: 'desk', 'aria-hidden': 'true' }, ['Notes', 'Photos', 'Project'].map((n) => h('div', { class: 'desk__icon' }, h('i'), n))),
      h('div', { class: 'win win--browser' },
        h('div', { class: 'win__bar' }, h('span', { class: 'win__tab' }, 'Semester results'), h('span', { class: 'win__dots', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))),
        h('div', { class: 'addr' }, SITE),
        portal),
      part.overlays,
      h('div', { class: 'taskbar', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')))
    : h('div', { class: 'scene scene--phone' }, h('div', { class: 'addr' }, SITE), portal, part.overlays);

  // Only a drawing. The one real file is sent by js/gift.js.
  const downloadText = h('span', {}, '');
  const download = h('div', { class: 'download', hidden: true }, icon('arrow', 20), h('span', { class: 'download__text' }, downloadText, h('i', {})));
  el.append(download);

  if (!live) {
    el.inert = true;
    el.setAttribute('aria-hidden', 'true');
  }

  let shown = null;

  return {
    el,
    /** The part's own answer to a step, such as the chosen images. */
    answer: (step) => part.answer?.(step) ?? {},

    /** Draw this state. */
    update(state) {
      const now = currentStep(state);
      for (const c of controls) {
        const enabled = now?.id === c.step && !state.busy;
        // aria-disabled, not disabled: keyboard focus must not jump away.
        c.el.setAttribute('aria-disabled', String(!enabled));
        c.el.classList.toggle('is-next', enabled && c.main);
      }
      const before = shown;
      shown = state;
      const target = part.update(state, before);

      download.hidden = state.outcome !== 'trapped';
      if (!download.hidden) downloadText.textContent = endingOf(version, state.choice).chip;

      // Move the keyboard to the new thing when one opens.
      if (live && before && target) target.focus({ preventScroll: true });
    },

    /** Draw the tricks for this moment of the round (ms since the start). */
    tick(state, t) {
      const shownTimer = state.tricks.find((x) => x.trick === 'timer');
      timer.hidden = !shownTimer;
      if (shownTimer) {
        const left = state.timerEnded ? 0 : Math.max(0, timings.countdownMs - (t - shownTimer.t));
        const text = clock(Math.ceil(left / 1000) * 1000);
        if (timerText.textContent !== text) timerText.textContent = text;
        const label = left === 0 ? 'Time is up. You can still choose.' : level.words.timer;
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
    mark({ step, choice = null }) {
      el.querySelectorAll('.was-tapped').forEach((x) => x.classList.remove('was-tapped'));
      controls.find((c) => c.step === step && c.choice === choice)?.el.classList.add('was-tapped');
    },
  };
}
