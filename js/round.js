// One round of the game, with no DOM.
//   reduce()       (state, event) -> next state. Used live and in the replay.
//   createRound()  joins the engine, the recorder and the reducer.

import { createEngine } from './engine.js?v=05f5e81411';
import { gradeImages } from './levels.js?v=05f5e81411';
import { createRecorder, EVENT } from './recorder.js?v=05f5e81411';

export function initialState(version) {
  return Object.freeze({
    steps: version.steps,
    after: null, // how the level before ended: null | 'trapped' | 'escaped'
    about: '', // what the page can see about this device
    road: null, // the last button of the level before
    code: '', // the made-up code of this round
    given: Object.freeze([]), // what the levels before have taken, in our own words
    choice: null, // the last button, where a step has several
    since: 0, // when the last step was taken, for anything that counts while the page is busy
    usedKey: false, // the real Windows key was pressed for the Run box
    index: 0, // the step the page is asking for now
    busy: false,
    tiles: Object.freeze([]), // order of the nine images
    picked: Object.freeze([]), // images the player chose
    retry: null, // wrong images are being "checked": {tiles} for the next try
    tries: 0, // how many times the images were wrong
    tricks: Object.freeze([]), // [{trick, t}]
    timerEnded: false,
    outcome: null, // null | 'trapped' | 'escaped'
  });
}

// A step with choices needs one of them. A step without choices takes none.
const isChoice = (step, choice) => (step.choices ? Object.hasOwn(step.choices, choice ?? '') : choice === undefined);
// 'end' and unknown places are both behind the last step, so a typo cannot lock a round.
const placeOf = (steps, id) => {
  const i = steps.findIndex((s) => s.id === id);
  return i === -1 ? steps.length : i;
};

/** Pure and total: an event that makes no sense now returns the same state. */
export function reduce(state, event) {
  if (state.outcome) return state;
  const next = (patch) => Object.freeze({ ...state, ...patch });

  switch (event.type) {
    case EVENT.START:
      return next({
        tiles: Object.freeze([...(event.tiles ?? [])]),
        after: event.after ?? null,
        about: event.about ?? '',
        given: Object.freeze([...(event.given ?? [])]),
        road: event.road ?? null,
        code: event.code ?? '',
      });
    case EVENT.STEP: {
      const step = state.steps[state.index];
      if (state.busy || !step || step.id !== event.step || !isChoice(step, event.choice)) return state;
      const choice = event.choice ?? null;
      const index = step.choices ? placeOf(state.steps, step.choices[choice]) : state.index + 1;
      const usedKey = state.usedKey || event.key === true;
      if (index === state.steps.length) return next({ index, choice, usedKey, outcome: 'trapped' });
      const picked = event.picked ? Object.freeze([...event.picked]) : state.picked;
      return next({ index, choice, usedKey, since: event.t, picked, busy: step.busyMs > 0 });
    }
    case EVENT.RETRY:
      if (state.busy || state.steps[state.index]?.id !== 'images') return state;
      return next({
        busy: true,
        picked: Object.freeze([...event.picked]),
        retry: Object.freeze({ tiles: Object.freeze([...event.tiles]) }),
      });
    case EVENT.READY:
      if (!state.busy) return state;
      if (!state.retry) return next({ busy: false });
      return next({ busy: false, retry: null, tries: state.tries + 1, tiles: state.retry.tiles, picked: Object.freeze([]) });
    case EVENT.TRICK:
      if (state.tricks.some((x) => x.trick === event.trick)) return state;
      return next({
        tricks: Object.freeze([...state.tricks, Object.freeze({ trick: event.trick, t: event.t })]),
        // "skip" does the steps in between, so that only the last one is left.
        index: event.trick === 'skip' ? Math.max(state.index, state.steps.length - 1) : state.index,
      });
    case EVENT.TIMER_END:
      return state.timerEnded || !state.tricks.some((x) => x.trick === 'timer') ? state : next({ timerEnded: true });
    case EVENT.SCAM:
      return next({ outcome: 'escaped' });
    default:
      return state;
  }
}

export const currentStep = (state) => (state.outcome ? null : (state.steps[state.index] ?? null));
/** True while the page is asking for the unsafe thing. */
export const isAsking = (state) => !state.busy && currentStep(state)?.trap === true;
export const lastStep = (state) => state.steps[state.index - 1] ?? null;
/** The step the page is pretending to work on. */
export const busyStep = (state) => (!state.busy ? null : state.retry ? state.steps[state.index] : lastStep(state));

/**
 * timers: { set(fn, ms) -> id, clear(id) }, passed in so that tests control time.
 * shuffle() gives a new order for the nine images. after and about: see initialState.
 * onChange(state, event) runs after every event that was recorded.
 */
export function createRound({ version, shuffle = () => [], after = null, about = '', given = [], road = null, code = '', rules, timings, now, timers, onChange = () => {} }) {
  const engine = createEngine(rules);
  const recorder = createRecorder(now);
  const pending = new Set();
  let state = initialState(version);

  const later = (fn, ms) => {
    const id = timers.set(() => {
      pending.delete(id);
      fn();
    }, ms);
    pending.add(id);
  };
  const stopTimers = () => {
    pending.forEach((id) => timers.clear(id));
    pending.clear();
  };

  const commit = (type, data) => {
    const event = recorder.add(type, data);
    if (!event) return false;
    state = reduce(state, event);
    if (state.outcome) stopTimers();
    onChange(state, event);
    return true;
  };

  const canUse = (trick) =>
    version.tricks.includes(trick) && (trick !== 'skip' || state.index < state.steps.length - 1);

  commit(EVENT.START, { tiles: Object.freeze(shuffle()), after, about, given: Object.freeze([...given]), road, code });

  return {
    /** The player did what the page asked. Returns false when it was not accepted. */
    step(id, data = {}) {
      const step = currentStep(state);
      if (!step || state.busy || step.id !== id || !isChoice(step, data.choice)) return false;
      if (id === 'images') {
        // The images are really checked: all bicycles, and nothing else.
        const grade = gradeImages(data.picked ?? []);
        if (grade.wrong + grade.missed > 0) {
          if (commit(EVENT.RETRY, { ...grade, tiles: Object.freeze(shuffle()) })) later(() => commit(EVENT.READY), step.busyMs);
          return false;
        }
        data = { picked: grade.picked };
      }
      const done = commit(EVENT.STEP, { ...data, step: id });
      if (done && state.busy) later(() => commit(EVENT.READY), step.busyMs);
      return done;
    },
    /** The sensor noticed something. The engine may answer with a trick. */
    signal(signal, data = {}) {
      if (state.outcome) return null;
      // Before the unsafe step, signals are only written down.
      const decision = isAsking(state) ? engine.decide(signal, canUse) : null;
      commit(EVENT.SIGNAL, { ...data, signal });
      if (!decision) return null;
      commit(EVENT.TRICK, decision);
      if (decision.trick === 'timer') later(() => commit(EVENT.TIMER_END), timings.countdownMs);
      return decision;
    },
    callScam() {
      return state.outcome ? false : commit(EVENT.SCAM);
    },
    /** Stop everything, for example when the player leaves the screen. */
    dispose: stopTimers,
    get state() {
      return state;
    },
    get events() {
      return recorder.events;
    },
  };
}
