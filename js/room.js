// The scammer's control room: the whole story again, seen from the other side.
// It opens once, after the last level, and replays every level in a row.
//
// rounds: [{ device, level, events, offset, size, gift, early }], in the order played.
//   early   the file that came with the right photos, also for those who got away later
//   offset  ms between the start of the story and the start of this round

import { LESSON, RULES } from './config.js?v=18ffa5afac';
import { h, icon } from './dom.js?v=18ffa5afac';
import { endingOf, HOOK } from './levels.js?v=18ffa5afac';
import { EVENT } from './recorder.js?v=18ffa5afac';
import { buildFacts, buildReplay, clock, createPlayer } from './replay.js?v=18ffa5afac';
import { initialState, isAsking, reduce } from './round.js?v=18ffa5afac';
import { createTrapView } from './trap.js?v=18ffa5afac';

const TRICK_CARDS = { timer: 'Timer', crowd: 'Crowd', last: 'Hold on', skip: 'Skip ahead' };

const MOOD = {
  [EVENT.START]: 'On my page',
  [EVENT.STEP]: 'Following',
  [EVENT.TIMER_END]: 'Still there',
  [EVENT.SCAM]: 'Saw through it',
};

const moodOf = (line, state) => {
  if (state.outcome === 'trapped') return 'Trapped';
  if (line.kind === EVENT.SIGNAL || line.kind === EVENT.TRICK) {
    const { signal } = line.events.at(-1);
    return { pause: 'Paused', fast: 'Quick tap', leave: 'Leaving', return: 'Back' }[signal] ?? 'On my page';
  }
  return MOOD[line.kind] ?? 'On my page';
};

/** What the result says about one round. */
function readRound({ device, level, events, offset, gift, early }, isLast) {
  const version = level.versions[device];
  const end = events.at(-1);
  const escaped = end?.type === EVENT.SCAM;
  const ending = escaped ? null : endingOf(version, end?.choice);
  const sawTheAsk = isAsking(events.slice(0, -1).reduce(reduce, initialState(version)));
  return {
    version, escaped, ending, gift,
    at: clock(offset + (end?.t ?? 0)),
    note: escaped ? (sawTheAsk ? version.giveaway : level.beforeNote) : ending.note,
    facts: [
      ...buildFacts(events, level),
      ...(early === 'sent' ? ['A file came the moment you had passed the photos. No real check sends you a file. This one is only a funny picture. Do not open files that you did not ask for.'] : []),
      ...(escaped ? [] : [version.giveaway]),
      ...(events.some((e) => e.type === EVENT.STEP && e.clipboard === 'written') ? ['Your clipboard now holds the harmless text TRAPPOLA-DEMO-TEXT.'] : []),
    ],
    isLast,
  };
}

export function createRoom({ rounds, timings, timers, onAgain }) {
  const read = rounds.map((r, i) => readRound(r, i === rounds.length - 1));
  const trapped = read.filter((r) => !r.escaped).length;

  // --- the monitor: shows one round at a time ---
  const glass = h('div', { class: 'monitor__glass' });
  const lost = h('div', { class: 'monitor__lost', hidden: true }, '');
  const mood = h('strong', { class: 'vitals__mood' }, 'On my page');
  const time = h('span', { class: 'vitals__time' }, '00:00');
  const pips = Array.from({ length: 5 }, () => h('i'));
  const trust = h('div', { class: 'trust', role: 'img' }, h('span', {}, 'Trust I have built'), h('span', { class: 'trust__bar' }, pips));
  const monitorCase = h('div', { class: 'monitor__case' }, glass, lost);
  const monitor = h('section', { class: 'monitor', 'aria-label': 'What the victim saw' }, monitorCase,
    h('div', { class: 'vitals' }, h('span', { class: 'vitals__who' }, 'Victim: you'), mood, time, trust));

  let current = null; // { view, size }
  let state = null;
  const fit = () => {
    if (!current) return;
    const { view, size } = current;
    const scale = Math.min(monitorCase.clientWidth / size.width, monitorCase.clientHeight / size.height);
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
  const known = new Set(read.flatMap((r) => r.version.tricks));
  const cards = new Map(RULES.filter((r) => known.has(r.trick)).map(({ trick }) => {
    const label = h('small', {}, 'Ready');
    return [trick, { el: h('li', { class: 'card' }, h('strong', {}, TRICK_CARDS[trick]), label), label, used: 0 }];
  }));
  const deck = h('section', { class: 'deck', 'aria-label': 'Scammer’s tricks' }, h('ul', {}, [...cards.values()].map((c) => c.el)));

  // --- what each last tap set off: a made-up console over the room ---
  const consoleTitle = h('h2', {}, '');
  const consoleLines = h('ol', { role: 'log' });
  const consoleNote = h('p', {}, '');
  const after = h('section', { class: 'after', hidden: true, 'aria-label': 'What happened behind the page (simulated)' }, consoleTitle, consoleLines, consoleNote);

  const level = h('p', { class: 'room__level' }, '');

  function load(i) {
    const { device, level: played, size } = rounds[i];
    const view = createTrapView({ device, level: played, timings, live: false });
    state = initialState(read[i].version);
    view.update(state);
    view.tick(state, 0);
    view.el.style.width = `${size.width}px`;
    view.el.style.height = `${size.height}px`;
    current = { view, size };
    glass.replaceChildren(view.el);
    monitor.classList.remove('monitor--phone', 'monitor--laptop', 'is-trapped', 'is-lost');
    monitor.classList.add(`monitor--${device}`);
    monitor.style.setProperty('--ratio', String(size.width / size.height));
    lost.hidden = true;
    after.hidden = true;
    pips.forEach((pip, n) => pip.classList.toggle('is-on', n < played.trust));
    trust.setAttribute('aria-label', `Trust I have built: ${played.trust} of 5`);
    level.textContent = `Level ${played.number}. The victim on the screen is you.`;
    cards.forEach((card) => {
      card.el.classList.remove('is-played');
      card.label.textContent = 'Ready';
    });
    log.append(h('li', { class: 'notes__level' }, `Level ${played.number}: ${played.name}`));
    log.scrollTop = log.scrollHeight;
    fit();
  }

  function showLine(line, i) {
    const { offset } = rounds[i];
    for (const event of line.events) {
      state = reduce(state, event);
      if (event.type === EVENT.TRICK && cards.has(event.trick)) {
        const card = cards.get(event.trick);
        card.used += 1;
        card.el.classList.add('is-played');
        card.label.textContent = `At ${clock(offset + event.t)}`;
      }
    }
    current.view.update(state);
    current.view.tick(state, line.t);
    const step = line.events.find((e) => e.type === EVENT.STEP);
    if (step) current.view.mark(step);

    const at = clock(offset + line.t);
    mood.textContent = moodOf(line, state);
    time.textContent = at;
    monitor.classList.toggle('is-trapped', state.outcome === 'trapped');
    monitor.classList.toggle('is-lost', state.outcome === 'escaped');
    lost.hidden = state.outcome !== 'escaped';
    lost.textContent = read[i].isLast ? 'Connection lost' : 'They saw through it';
    log.append(h('li', { class: `note note--${line.kind}` },
      h('time', {}, at), h('div', {}, h('strong', {}, line.text), line.why ? h('span', {}, line.why) : null)));
    log.scrollTop = log.scrollHeight;
  }

  function openConsole(i) {
    const { ending, gift } = read[i];
    consoleTitle.textContent = `Behind the page, level ${rounds[i].level.number}`;
    consoleLines.replaceChildren(...ending.console.map((item) => (typeof item === 'string'
      ? h('li', { hidden: true }, item)
      : h('li', { class: 'after__load', hidden: true }, h('span', {}, item.load), h('span', { class: 'after__bar' }, h('i'))))));
    consoleNote.textContent = gift === null ? 'Simulation. No file was sent.'
      : gift === 'already' ? 'Simulation. No new file this time.'
        : 'Simulation, except for one thing: your browser was really sent this file. It is only a picture, and safe to open.';
    after.hidden = false;
  }

  // --- one long script: every line, console row and change of level ---
  const script = rounds.flatMap((round, i) => {
    const { ending, isLast } = read[i];
    const lines = buildReplay(round.events, timings, round.level, { isLast });
    const rows = ending?.console ?? [];
    return [
      { gap: i === 0 ? 0 : timings.replayLevelGapMs, run: () => load(i) },
      ...lines.map((line, n) => ({ gap: n === 0 ? timings.replayMinGapMs : line.gap, run: () => showLine(line, i) })),
      ...rows.map((_, n) => ({
        gap: n === 0 ? timings.replayEndHoldMs : typeof rows[n - 1] === 'string' ? timings.consoleGapMs : timings.consoleLoadMs,
        run() {
          if (n === 0) openConsole(i);
          consoleLines.children[n].hidden = false;
        },
      })),
    ];
  });
  script.push({ gap: timings.consoleHoldMs, run: () => {} });

  // --- controls ---
  const speed = h('button', { type: 'button', class: 'btn btn--ghost', 'aria-pressed': 'false', onclick: () => {
    const fast = speed.getAttribute('aria-pressed') !== 'true';
    speed.setAttribute('aria-pressed', String(fast));
    speed.textContent = fast ? 'Normal speed' : 'Speed up';
    player.setSpeed(fast ? 2.5 : 1);
  } }, 'Speed up');
  const skip = h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => player.skip() }, 'Skip to result');
  const controls = h('div', { class: 'room__controls' }, speed, skip);

  // --- the result ---
  const title = trapped === 0 ? 'You got away.'
    : rounds.length === 1 || trapped === rounds.length ? 'You got trapped.'
      : `Trapped ${trapped} out of ${rounds.length}.`;
  const sum = rounds.length === 1 ? null
    : trapped === 0 ? 'You closed the page every time. The scammer came back with another story, and you still said no.'
      : trapped === rounds.length ? `${rounds.length === 2 ? 'Both' : `All ${rounds.length}`} levels worked on you. Each one was built on the one before.`
        : 'Some tricks worked and some did not. That is how real scams go on: they only need one.';
  const headline = h('h2', { class: 'result__title', tabindex: '-1' }, title);
  const report = ({ version, escaped, ending, at, note, facts, source = ending?.source ?? version.source }, { level: played }) =>
    h('article', { class: `report report--${escaped ? 'away' : 'trapped'}` },
      h('header', {}, h('h3', {}, `Level ${played.number}: ${played.name}`), h('strong', {}, escaped ? `You closed it at ${at}` : `Trapped at ${at}`)),
      h('p', { class: 'report__note' }, note),
      !ending?.gift ? null : h('figure', { class: 'gift' },
        h('a', { href: ending.gift.url, download: ending.gift.name, class: 'gift__picture' },
          h('img', { src: ending.gift.url, width: 1080, height: ending.gift.height, alt: ending.gift.alt })),
        h('figcaption', {}, 'The file from the scammer. No file on your device? Tap the picture to save it.')),
      h('ul', {}, facts.map((f) => h('li', {}, f))),
      played.lesson === LESSON ? null : h('p', { class: 'report__lesson' }, played.lesson),
      h('p', { class: 'report__source' }, h('b', {}, 'This is real. '), source.text, ' ',
        h('a', { href: source.href, target: '_blank', rel: 'noopener noreferrer' }, 'Read their report')),
      played.credits ? h('p', { class: 'result__credits' }, played.credits) : null);
  const result = h('section', { class: 'result', hidden: true },
    h('div', { class: 'result__main' },
      headline,
      sum ? h('p', { class: 'result__sum' }, sum) : null,
      h('p', { class: 'result__lesson' }, LESSON),
      h('p', { class: 'result__hook' }, HOOK.text, ' ', h('a', { href: HOOK.href, target: '_blank', rel: 'noopener noreferrer' }, 'Read the report')),
      h('div', { class: 'result__btns' }, h('button', { type: 'button', class: 'btn btn--main', onclick: onAgain }, icon('again', 22), 'Play again'))),
    h('div', { class: 'result__reports' }, read.map((r, i) => report(r, rounds[i]))));

  const roomTitle = h('h1', { class: 'room__title', tabindex: '-1' }, 'The scammer’s side');
  const el = h('main', { class: 'room' },
    h('header', { class: 'room__head' }, roomTitle, level),
    result,
    h('div', { class: 'room__floor' }, monitor, notes, deck, after),
    controls,
    h('p', { class: 'room__safe' }, 'Nothing was installed and nothing left this page.'));

  function finish() {
    after.hidden = true;
    for (const card of cards.values()) {
      card.el.classList.toggle('is-played', card.used > 0);
      card.label.textContent = card.used === 0 ? 'Not used' : card.used === 1 ? 'Used once' : `Used ${card.used} times`;
    }
    level.textContent = 'Everything I wrote down about you.';
    controls.hidden = true;
    result.hidden = false;
    el.classList.add('is-finished');
    log.scrollTop = 0;
    scrollTo(0, 0);
    headline.focus({ preventScroll: true });
  }

  const player = createPlayer({ lines: script, timers, onLine: (item) => item.run(), onDone: finish });

  return {
    el,
    play() {
      roomTitle.focus({ preventScroll: true });
      player.play();
    },
    /** Straight to the result, for those who come from the film. */
    skip: () => player.skip(),
    dispose() {
      player.stop();
      resize.disconnect();
    },
  };
}
