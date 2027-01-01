// One round of the game, with no DOM.
//   reduce()       (state, event) -> next state. Used live and in the replay.
//   createRound()  joins the engine, the recorder and the reducer.

import { createEngine } from './engine.js';
import { createRecorder, EVENT } from './recorder.js';

export function initialState(version) {
  return Object.freeze({
    steps: version.steps,
    index: 0, // the step the page is asking for now
    busy: false,
    tiles: Object.freeze([]), // order of the nine images
    picked: Object.freeze([]), // images the player chose
    tricks: Object.freeze([]), // [{trick, t}]
    timerEnded: false,
    outcome: null, // null | 'trapped' | 'escaped'
  });
}

/** Pure and total: an event that makes no sense now returns the same state. */
export function reduce(state, event) {
  if (state.outcome) return state;
  const next = (patch) => Object.freeze({ ...state, ...patch });

  switch (event.type) {
    case EVENT.START:
      return next({ tiles: Object.freeze([...(event.tiles ?? [])]) });
    case EVENT.STEP: {
      const step = state.steps[state.index];
      if (state.busy || !step || step.id !== event.step) return state;
      const index = state.index + 1;
      if (index === state.steps.length) return next({ index, outcome: 'trapped' });
      const picked = event.picked ? Object.freeze([...event.picked]) : state.picked;
      return next({ index, picked, busy: step.busyMs > 0 });
    }
    case EVENT.READY:
      return state.busy ? next({ busy: false }) : state;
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

/**
 * timers: { set(fn, ms) -> id, clear(id) }, passed in so that tests control time.
 * onChange(state, event) runs after every event that was recorded.
 */
export function createRound({ version, tiles = [], rules, timings, now, timers, onChange = () => {} }) {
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

  commit(EVENT.START, { tiles: Object.freeze([...tiles]) });

  return {
    /** The player did what the page asked. Returns false when it is not that step's turn. */
    step(id, data = {}) {
      const step = currentStep(state);
      if (!step || state.busy || step.id !== id) return false;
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
    /** how: the scam button, or Block on the fake permission box. */
    callScam(how = 'button') {
      return state.outcome ? false : commit(EVENT.SCAM, { how });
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
