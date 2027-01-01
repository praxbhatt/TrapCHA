// Turns a finished timeline into the scammer's story. No DOM here.
//   buildReplay()   events -> lines with a pace
//   buildFacts()    events -> plain facts for the result
//   createPlayer()  plays the lines: speed, skip

import { EVENT } from './recorder.js';
import { SIGNALS } from './config.js';

export const clock = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

const seconds = (ms) => {
  const s = Math.max(1, Math.round(ms / 1000));
  return `${s} second${s === 1 ? '' : 's'}`;
};

// What the scammer writes down. "why" is the reasoning behind it.
const STEP_LINES = {
  tick: { text: 'Victim ticked my box.', why: 'The box checks nothing. It only makes the page feel familiar.' },
  copy: { text: 'Victim tapped, text was copied.', why: 'They never saw what was inside.' },
  open_run: { text: 'Victim opened the Run box.', why: 'Now we are outside the web page. That is what I need.' },
  paste: { text: 'Victim pasted my text.', why: 'One click left.' },
  run: { text: 'Victim pressed OK. Done.', why: 'In a real attack, my command would be running now.' },
  images: { text: 'Victim picked the right images.', why: 'Now they feel that the hard part is over. That is when I ask.' },
};

const TRICK_LINES = {
  timer: 'so I started the timer.',
  crowd: 'so I showed a crowd.',
  last: 'so I said “Only one step left”.',
  skip: 'so I jumped to the last step.',
};
const TRICK_EXTRA = {
  crowd: ' I made the number up.',
};

function describe(event, previous, tries) {
  switch (event.type) {
    case EVENT.START:
      return { text: 'Victim opened my page.', why: 'They want what is behind it. The check stands in the way.' };
    case EVENT.STEP:
      if (event.step === 'permission') {
        return event.button === 'block'
          ? { text: 'Victim tapped Block. Done.', why: 'I drew that box. Block was my button too.' }
          : { text: 'Victim tapped Allow. Done.', why: 'One tap is all my page was waiting for.' };
      }
      return STEP_LINES[event.step] ?? { text: 'Victim followed my next step.' };
    case EVENT.RETRY:
      return {
        text: tries > 1 ? `Victim got the images wrong ${tries} times.` : 'Victim got the images wrong.',
        why: 'I said “try again”. A strict check looks real.',
      };
    case EVENT.TRICK: {
      const cause = {
        [SIGNALS.PAUSE]: `Victim paused${event.count > 1 ? ' again' : ''}, `,
        [SIGNALS.LEAVE]: 'Victim was leaving, ',
        [SIGNALS.FAST]: `Victim tapped in ${((previous?.ms ?? 0) / 1000).toFixed(1)}\u00a0s, `,
      }[event.signal] ?? 'I saw my chance, ';
      return {
        text: cause + (TRICK_LINES[event.trick] ?? 'so I played a trick.'),
        why: event.reason + (TRICK_EXTRA[event.trick] ?? ''),
      };
    }
    case EVENT.SIGNAL:
      if (event.signal === SIGNALS.PAUSE) return { text: 'Victim paused again.', why: 'I had no tricks left for that.' };
      if (event.signal === SIGNALS.FAST) {
        return { text: `Victim tapped in ${(event.ms / 1000).toFixed(1)}\u00a0s.`, why: 'Quick taps are good for me.' };
      }
      if (event.signal === SIGNALS.RETURN) return { text: 'Victim came back.', why: 'My page was still waiting.' };
      return event.how === 'mouse'
        ? { text: 'Victim’s mouse left from the top.', why: 'Maybe going for the tab’s close button.' }
        : { text: 'Victim left my page.', why: 'Lost for now, unless they come back.' };
    case EVENT.TIMER_END:
      return { text: 'My timer hit zero. Nothing happened.', why: 'It was never connected to anything.' };
    case EVENT.SCAM:
      return { text: 'Victim called it a scam. I lost them.', why: 'Once they stop and name it, I have nothing.' };
    default:
      return null;
  }
}

/**
 * Lines for the log. Each line carries the events it stands for, so the
 * replay screen can apply them with the same reduce() as the live game.
 */
export function buildReplay(events, timings) {
  const lines = [];
  let waiting = []; // events that have no line of their own

  events.forEach((event, i) => {
    const following = events[i + 1];
    // A signal and the trick it caused are one thought, so they share a line.
    const joinsNext = event.type === EVENT.SIGNAL && following?.type === EVENT.TRICK;
    // Wrong tries in a row become one line.
    const nextReal = events.slice(i + 1).find((e) => e.type !== EVENT.READY);
    const triesAgain = event.type === EVENT.RETRY && nextReal?.type === EVENT.RETRY;
    waiting.push(event);
    const tries = waiting.filter((e) => e.type === EVENT.RETRY).length;
    const line = joinsNext || triesAgain || event.type === EVENT.READY ? null : describe(event, events[i - 1], tries);
    if (!line) return;
    lines.push({ t: event.t, clock: clock(event.t), kind: event.type, ...line, events: waiting });
    waiting = [];
  });
  if (waiting.length && lines.length) lines.at(-1).events.push(...waiting);

  let previous = 0;
  const gaps = lines.map((line, i) => {
    const real = line.t - previous;
    previous = line.t;
    return i === 0 ? 0 : Math.min(timings.replayMaxGapMs, Math.max(timings.replayMinGapMs, real));
  });
  const total = gaps.reduce((a, b) => a + b, 0);
  const squeeze = total > timings.replayMaxTotalMs ? timings.replayMaxTotalMs / total : 1;
  return lines.map((line, i) =>
    Object.freeze({
      ...line,
      events: Object.freeze(line.events),
      gap: i === 0 ? 0 : Math.max(timings.replayFloorGapMs, Math.round(gaps[i] * squeeze)),
    }),
  );
}

const TRICK_NAMES = { timer: 'the timer', crowd: 'the crowd message', last: '“Only one step left”' };

/** What happened, never what kind of person the player is. */
export function buildFacts(events) {
  const facts = [];
  const moves = events.filter((e) => e.type === EVENT.STEP || e.type === EVENT.SCAM);

  const wrongTries = events.filter((e) => e.type === EVENT.RETRY).length;
  if (wrongTries > 0) facts.push(`The page sent you back to the images ${wrongTries === 1 ? 'once' : `${wrongTries} times`}. A strict check can still be a fake one.`);

  let tricks = 0;
  for (const trick of events.filter((e) => e.type === EVENT.TRICK)) {
    tricks += 1;
    if (trick.trick === 'skip') {
      facts.push('You tapped quickly, and the page did the steps in between for you.');
      continue;
    }
    const move = moves.find((m) => events.indexOf(m) > events.indexOf(trick));
    if (!move) continue;
    const name = TRICK_NAMES[trick.trick] ?? 'the trick';
    const did = move.type === EVENT.SCAM ? 'You called it a scam' : 'You moved ahead';
    facts.push(`${did} ${seconds(move.t - trick.t)} after ${name} appeared.`);
  }
  if (tricks === 0) facts.push('No extra trick was used on you this time.');
  return facts;
}

/** Plays lines one by one. timers are passed in, so tests control time. */
export function createPlayer({ lines, timers, onLine, onDone }) {
  let next = 0;
  let id = null;
  let speed = 1;
  let done = false;

  const clear = () => {
    if (id !== null) timers.clear(id);
    id = null;
  };
  const show = () => {
    onLine(lines[next], next);
    next += 1;
  };
  const schedule = () => {
    clear();
    if (done) return;
    if (next >= lines.length) {
      done = true;
      onDone();
      return;
    }
    id = timers.set(() => {
      id = null;
      show();
      schedule();
    }, lines[next].gap / speed);
  };

  return {
    play: schedule,
    setSpeed(value) {
      if (!(value > 0) || done) return;
      speed = value;
      if (id !== null) schedule();
    },
    skip() {
      if (done) return;
      clear();
      while (next < lines.length) show();
      schedule();
    },
    stop() {
      done = true;
      clear();
    },
  };
}
