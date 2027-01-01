// The timeline. Everything that happens in a round becomes one event here.
// The live screen and the replay are both built from this list, so the
// scammer's side can only ever show what really happened.

export const EVENT = Object.freeze({
  START: 'start', // {tiles, after, about, given, road, code}
  STEP: 'step', // the player did what the page asked   {step, choice?, clipboard?, picked?, key?}
  RETRY: 'retry', // wrong images, so the page asks again  {picked, wrong, missed, tiles}
  READY: 'ready', // the page finished its "checking" animation
  SIGNAL: 'signal', // something the sensor noticed       {signal, ms?, how?}
  TRICK: 'trick', // the engine reacted                  {trick, signal, count, rule, reason}
  TIMER_END: 'timer_end',
  SCAM: 'scam', // the player pressed "This is a scam"
});

const TYPES = new Set(Object.values(EVENT));
const MAX_EVENTS = 400;
// These can repeat for ever, so only they stop at the limit. A round can always go on and end.
const REPEATABLE = new Set([EVENT.SIGNAL, EVENT.TRICK, EVENT.RETRY]);

export function createRecorder(now) {
  if (typeof now !== 'function') throw new TypeError('recorder needs a clock');
  const events = [];
  let origin = null;

  return {
    add(type, data = {}) {
      if (!TYPES.has(type)) throw new Error(`unknown event: ${type}`);
      if (events.length === 0 && type !== EVENT.START) throw new Error('a round begins with start');
      if (events.length > 0 && type === EVENT.START) throw new Error('round already started');
      if (events.length >= MAX_EVENTS && REPEATABLE.has(type)) return null;

      const clock = now();
      if (origin === null) origin = clock;
      const previous = events.at(-1)?.t ?? 0;
      // Never let time run backwards, even if the clock misbehaves.
      const t = Math.max(previous, Math.round(clock - origin) || 0);

      const event = Object.freeze({ ...data, type, t });
      events.push(event);
      return event;
    },
    get events() {
      return [...events];
    },
  };
}
