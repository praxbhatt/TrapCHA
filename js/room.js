// The scammer's control room: the player's own round, seen from the other side.

import { h, icon } from './dom.js';
import { LESSON, RULES } from './config.js';
import { GIFT_NAME, GIFT_URL } from './gift.js';
import { TILES } from './levels.js';
import { EVENT } from './recorder.js';
import { buildFacts, buildReplay, clock, createPlayer } from './replay.js';
import { initialState, isAsking, reduce } from './round.js';
import { createTrapView } from './trap.js';

const TRICK_CARDS = { timer: 'Timer', crowd: 'Crowd', last: 'Last step', skip: 'Skip ahead' };

const MOOD = {
  [EVENT.START]: 'On my page',
  [EVENT.STEP]: 'Following',
  [EVENT.TIMER_END]: 'Still there',
  [EVENT.SCAM]: 'Gone',
};

const moodOf = (line, state) => {
  if (state.outcome === 'trapped') return 'Trapped';
  if (line.kind === EVENT.SIGNAL || line.kind === EVENT.TRICK) {
    const { signal } = line.events.at(-1);
    return { pause: 'Paused', fast: 'Quick tap', leave: 'Leaving', return: 'Back' }[signal] ?? 'On my page';
  }
  return MOOD[line.kind] ?? 'On my page';
};

export function createRoom({ device, level, events, size, gift, timings, timers, onAgain }) {
  const version = level.versions[device];
  const lines = buildReplay(events, timings);
  const escaped = events.at(-1)?.type === EVENT.SCAM;
  const blocked = events.at(-1)?.button === 'block';
  const wroteClipboard = events.some((e) => e.type === EVENT.STEP && e.clipboard === 'written');

  let state = initialState(version);
  const view = createTrapView({ device, timings, live: false });
  view.update(state);
  view.tick(state, 0);

  // --- the monitor ---
  const glass = h('div', { class: 'monitor__glass' }, view.el);
  const lost = h('div', { class: 'monitor__lost', hidden: true }, 'Connection lost');
  const mood = h('strong', { class: 'vitals__mood' }, 'On my page');
  const time = h('span', { class: 'vitals__time' }, '00:00');
  const monitor = h('section', { class: `monitor monitor--${device}`, 'aria-label': 'What the victim saw' },
    h('div', { class: 'monitor__case' }, glass, lost),
    h('div', { class: 'vitals' }, h('span', { class: 'vitals__who' }, 'Victim: you'), mood, time));

  monitor.style.setProperty('--ratio', String(size.width / size.height));
  view.el.style.width = `${size.width}px`;
  view.el.style.height = `${size.height}px`;
  const fit = () => {
    const box = monitor.querySelector('.monitor__case');
    const scale = Math.min(box.clientWidth / size.width, box.clientHeight / size.height);
    if (!(scale > 0)) return;
    glass.style.width = `${Math.floor(size.width * scale)}px`;
    glass.style.height = `${Math.floor(size.height * scale)}px`;
    view.el.style.transform = `scale(${scale})`;
  };
  const resize = new ResizeObserver(fit);
  resize.observe(monitor);

  // --- the notes and the trick cards ---
  const log = h('ol', { class: 'notes__log', tabindex: '0', 'aria-label': 'Scammer’s notes' });
  const notes = h('section', { class: 'notes' }, h('h2', {}, 'My notes'), log);
  const cards = new Map(RULES.filter((r) => version.tricks.includes(r.trick)).map(({ trick }) => {
    const label = h('small', {}, 'Ready');
    const el = h('li', { class: 'card' }, h('strong', {}, TRICK_CARDS[trick]), label);
    return [trick, { el, label }];
  }));
  const deck = h('section', { class: 'deck', 'aria-label': 'Scammer’s tricks' }, h('ul', {}, [...cards.values()].map((c) => c.el)));

  // --- controls ---
  let pace = 1;
  let afterId = null; // set while the scene after the last line is playing
  const speed = h('button', { type: 'button', class: 'btn btn--ghost', 'aria-pressed': 'false', onclick: () => {
    const fast = speed.getAttribute('aria-pressed') !== 'true';
    speed.setAttribute('aria-pressed', String(fast));
    speed.textContent = fast ? 'Normal speed' : 'Speed up';
    pace = fast ? 2.5 : 1;
    player.setSpeed(pace);
  } }, 'Speed up');
  const skip = h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => {
    player.skip(); // shows every line that is left
    finish();
  } }, 'Skip to result');
  const controls = h('div', { class: 'room__controls' }, speed, skip);

  // --- the result ---
  const total = clock(events.at(-1).t);
  const sawTheAsk = isAsking(events.slice(0, -1).reduce(reduce, initialState(version)));
  const escapedNote = sawTheAsk
    ? version.giveaway
    : 'That was before the page asked for anything unusual. A tick box and images look the same on a real CAPTCHA.';
  const headline = h('h2', { class: 'result__title', tabindex: '-1' }, escaped ? 'You got away.' : 'You got trapped.');
  const result = h('section', { class: 'result', hidden: true },
    h('div', { class: 'result__main' },
      headline,
      h('p', { class: 'result__time' }, escaped ? `You called it at ${total}. ${escapedNote}` : `It took ${total}. ${blocked ? version.blockedNote : version.trappedNote}`),
      h('p', { class: 'result__lesson' }, LESSON),
      h('button', { type: 'button', class: 'btn btn--main', onclick: onAgain }, icon('again', 22), 'Play again')),
    h('div', { class: 'result__side' },
      escaped ? null : h('figure', { class: 'gift' },
        h('a', { href: GIFT_URL, download: GIFT_NAME, class: 'gift__picture' },
          h('img', { src: GIFT_URL, width: 1080, height: 1777, alt: 'The surprise picture: a cat, a dog, a sheep and an owl. “Thanks for using our website. You got something to learn today.”' })),
        h('figcaption', {}, 'The file from the scammer. No file on your device? Tap the picture to save it.')),
      h('h3', {}, 'In your round'),
      h('ul', {}, buildFacts(events).map((f) => h('li', {}, f)),
        escaped ? null : h('li', {}, version.giveaway),
        wroteClipboard ? h('li', {}, 'Your clipboard now holds the harmless text TRAPCHA-DEMO-TEXT.') : null),
      h('h3', {}, 'These tricks are real'),
      h('p', {}, version.source.text, ' ',
        h('a', { href: version.source.href, target: '_blank', rel: 'noopener noreferrer' }, 'Read their report')),
      h('p', { class: 'result__credits' }, `Photos, cropped, CC BY 2.0: ${TILES.map((t) => t.by).join(', ')}.`)));

  // --- what the last tap set off: a made-up console, line by line ---
  const lineFor = (item) => (typeof item === 'string'
    ? h('li', { hidden: true }, item.replace('{button}', blocked ? 'Block' : 'Allow'))
    : h('li', { class: 'after__load', hidden: true }, h('span', {}, item.file), h('span', { class: 'after__bar' }, h('i'))));
  const steps = escaped ? [] : version.aftermath.map((item) => ({ el: lineFor(item), ms: typeof item === 'string' ? timings.aftermathGapMs : timings.aftermathLoadMs }));
  const after = escaped ? null : h('section', { class: 'after', hidden: true, 'aria-label': 'What happened behind the page (simulated)' },
    h('h2', {}, 'Behind the page'), h('ol', { role: 'log' }, steps.map((x) => x.el)),
    h('p', {}, gift === 'already'
      ? 'Simulation. No new file this time.'
      : 'Simulation, except for one thing: your browser was really sent this file. It is only a picture, and safe to open.'));

  const title = h('h1', { class: 'room__title', tabindex: '-1' }, 'The scammer’s side');
  const el = h('main', { class: `room room--${device}` },
    h('header', { class: 'room__head' }, title, h('p', {}, 'Your round again. The victim on the screen is you.')),
    result,
    h('div', { class: 'room__floor' }, monitor, notes, deck, after),
    controls,
    h('p', { class: 'room__safe' }, 'Safe simulation. Nothing was installed and nothing left this page.'));

  const player = createPlayer({
    lines,
    timers,
    onLine(line) {
      for (const event of line.events) {
        state = reduce(state, event);
        if (event.type === EVENT.TRICK && cards.has(event.trick)) {
          const card = cards.get(event.trick);
          card.el.classList.add('is-played');
          card.label.textContent = `At ${clock(event.t)}`;
        }
      }
      view.update(state);
      view.tick(state, line.t);
      const step = line.events.find((e) => e.type === EVENT.STEP);
      if (step) view.mark(step);

      mood.textContent = moodOf(line, state);
      time.textContent = line.clock;
      monitor.classList.toggle('is-trapped', state.outcome === 'trapped');
      monitor.classList.toggle('is-lost', state.outcome === 'escaped');
      lost.hidden = state.outcome !== 'escaped';

      log.append(h('li', { class: `note note--${line.kind}` },
        h('time', {}, line.clock), h('div', {}, h('strong', {}, line.text), line.why ? h('span', {}, line.why) : null)));
      log.scrollTop = log.scrollHeight;
    },
    onDone: () => playAfter(0),
  });

  function playAfter(i) {
    // Wait for the line before this one, then show it.
    const wait = i === 0 ? timings.replayEndHoldMs : i < steps.length ? steps[i - 1].ms : timings.aftermathHoldMs;
    afterId = timers.set(() => {
      if (i >= steps.length) {
        finish();
        return;
      }
      after.hidden = false;
      steps[i].el.hidden = false;
      playAfter(i + 1);
    }, wait / pace);
  }

  const finish = () => {
    if (afterId !== null) timers.clear(afterId);
    afterId = null;
    if (after) {
      // The console stays on the result, next to the explanation.
      steps.forEach((x) => { x.el.hidden = false; });
      after.hidden = false;
      result.querySelector('.result__side').prepend(after);
    }
    for (const { el: card, label } of cards.values()) {
      if (!card.classList.contains('is-played')) label.textContent = 'Not used';
    }
    controls.hidden = true;
    result.hidden = false;
    el.classList.add('is-finished');
    log.scrollTop = 0;
    scrollTo(0, 0);
    headline.focus({ preventScroll: true });
  };

  return {
    el,
    play() {
      fit();
      title.focus({ preventScroll: true });
      player.play();
    },
    dispose() {
      player.stop();
      if (afterId !== null) timers.clear(afterId);
      resize.disconnect();
    },
  };
}
