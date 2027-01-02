// Draws the trap from a round state. Used twice:
// live (interactive) and, much smaller, inside the scammer's monitor.
// It holds no game rules. It only shows the state and reports taps.
//
// This file draws what all levels share: the made-up page, the tricks and the
// download. What the page asks for is in js/parts/.

import { h, icon } from './dom.js?v=face2b09ea';
import { endingOf } from './levels.js?v=face2b09ea';
import { activatePart } from './parts/activate.js?v=face2b09ea';
import { rails } from './parts/rails.js?v=face2b09ea';
import { provePart } from './parts/prove.js?v=face2b09ea';
import { queuePart } from './parts/queue.js?v=face2b09ea';
import { aiPart } from './parts/ai.js?v=face2b09ea';
import { createInfo, LINKS } from './parts/info.js?v=face2b09ea';
import { aiCards, signRow } from './parts/ais.js?v=face2b09ea';
import { checkPart } from './parts/check.js?v=face2b09ea';
import { clock } from './replay.js?v=face2b09ea';
import { currentStep } from './round.js?v=face2b09ea';

const SITE = 'ai-student-pass.example';
const PARTS = { check: checkPart, queue: queuePart, activate: activatePart, prove: provePart, ai: aiPart };

export function createTrapView({ device, level, timings, onStep = () => {}, onPick = () => {}, loot = [], live = true }) {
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
  const timerBar = h('span', { class: 'timer__bar' });
  const timer = h('div', { class: 'trick trick--timer', hidden: true }, icon('clock', 20), h('span', {}, level.words.timer), timerText, timerBar);
  const crowdNumber = h('strong', {}, '');
  const crowd = h('div', { class: 'trick trick--crowd', hidden: true }, icon('crowd', 20), h('span', {}, crowdNumber, level.words.crowd));
  const tricks = h('div', { class: 'tricks' }, timer, crowd);

  const info = createInfo({ number: level.number, onOpen: onPick });
  const link = (id, name, look) => h('button', { type: 'button', class: look, onclick: () => info.open(id) }, name);
  const part = PARTS[level.look]({ device, level, site: SITE, timings, control, tricks, onStep, onPick, onInfo: info.open, loot, live });

  // --- the made-up page: a free AI offer for students. It fills the screen, as any website does. ---
  const portal = h('div', { class: 'portal' }, rails(),
    h('div', { class: 'portal__head' }, h('strong', {}, h('button', { type: 'button', class: 'portal__home', onclick: () => info.open('home') }, h('img', { class: 'portal__logo', src: 'img/mark.svg', alt: '', width: 26, height: 26 }), 'AI Student Pass')),
      device === 'laptop' ? h('span', { class: 'portal__nav' }, LINKS.map(([id, name]) => link(id, name, 'portal__link')))
        : h('button', { type: 'button', class: 'portal__menu', 'aria-label': 'Menu', onclick: () => info.open('menu') }, icon('menu', 24)),
      device === 'laptop' ? link('offer', 'Student offer', 'portal__tag') : null),
    part.page ?? [h('div', { class: 'offer' },
      h('h2', {}, 'Premium AI, free for 12 months'),
      h('p', {}, 'Six premium AIs in one pass, unlocked for students. No card needed.'),
      signRow(44),
      h('p', { class: 'offer__price' }, h('s', {}, '₹1,999 a month'), ' ', h('b', {}, '₹0')),
      h('ul', {}, ['Unlimited answers, in Hindi and English', 'Notes and quizzes from any PDF', 'Images and video from a few words', 'Help with code and projects'].map((x) => h('li', {}, icon('tick', 18), x)))),
    part.card, aiCards('offer__cards', () => 'Free for 12 months').el]);
  const el = h('div', { class: `scene scene--${device}`, 'data-look': level.look }, portal, part.overlays, info.el);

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

    /** ✕ closes an open sheet first. True when there was one. */
    closeInfo: () => info.close(),

    /** What the player filled in on the road just taken: the fields themselves, never read. */
    loot: (choice) => part.loot?.(choice) ?? [],

    /** True when a field on the page is not filled in right, so the step does not count. */
    refuses: (step, choice) => part.refuses?.(step, choice) ?? false,

    /** Draw this state. */
    update(state) {
      const now = currentStep(state);
      for (const c of controls) {
        const enabled = now?.id === c.step && !state.busy;
        // aria-disabled, not disabled: keyboard focus must not jump away.
        c.el.setAttribute('aria-disabled', String(!enabled));
        c.el.classList.toggle('is-next', enabled && c.main);
      }
      if (state.outcome) info.close();
      const before = shown;
      shown = state;
      const target = part.update(state, before);

      const chip = state.outcome === 'trapped' ? endingOf(version, state.choice).chip : null;
      download.hidden = !chip;
      if (chip) downloadText.textContent = chip;

      // Move the keyboard to the new thing when one opens.
      if (live && before && target) target.focus({ preventScroll: true });
    },

    /** Draw the tricks for this moment of the round (ms since the start). */
    tick(state, t) {
      part.tick?.(state, t);
      const shownTimer = state.tricks.find((x) => x.trick === 'timer');
      // At zero it simply goes. Nothing happens, because it was never connected to anything.
      timer.hidden = !shownTimer || state.timerEnded;
      if (shownTimer) {
        const left = state.timerEnded ? 0 : Math.max(0, timings.countdownMs - (t - shownTimer.t));
        const text = clock(Math.ceil(left / 1000) * 1000);
        if (timerText.textContent !== text) timerText.textContent = text;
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

    /** What the part still shows after the trap has closed. null when there is nothing. */
    playEnding: (choice, options) => part.playEnding?.(choice, options) ?? null,

    /** The replay marks the spot the player used. */
    mark({ step, choice = null }) {
      el.querySelectorAll('.was-tapped').forEach((x) => x.classList.remove('was-tapped'));
      controls.find((c) => c.step === step && c.choice === choice)?.el.classList.add('was-tapped');
    },
  };
}
