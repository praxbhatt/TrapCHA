// Watches the player, only inside this page, and turns what it sees into signals.
// It never reads what was typed, pasted or held on the clipboard.

import { SIGNALS } from './config.js?v=f780d276fb';

export function createSensor({ doc, timings, now, timers, onSignal }) {
  let idleId = null;
  let readyAt = now();
  let running = false;
  let suspended = false;
  let watching = false; // pauses and fast taps count only while this is true
  const count = { pause: 0, fast: 0, leave: 0 };

  const disarm = () => {
    if (idleId !== null) timers.clear(idleId);
    idleId = null;
  };
  const arm = () => {
    disarm();
    if (!running || !watching || suspended || doc.hidden || count.pause >= timings.maxPauses) return;
    idleId = timers.set(() => {
      idleId = null;
      count.pause += 1;
      onSignal(SIGNALS.PAUSE, { ms: timings.pauseMs });
      arm();
    }, timings.pauseMs);
  };

  const leave = (how) => {
    if (count.leave >= timings.maxLeaves) return false;
    count.leave += 1;
    onSignal(SIGNALS.LEAVE, { how });
    return true;
  };

  let leftTab = false;
  const onVisibility = () => {
    if (doc.hidden) {
      disarm();
      leftTab = leave('tab');
    } else {
      if (leftTab) onSignal(SIGNALS.RETURN);
      leftTab = false;
      arm();
    }
  };
  const onMouseOut = (e) => {
    if (e.relatedTarget === null && e.clientY <= 0) leave('mouse');
  };

  const listeners = [
    ['pointerdown', arm, true],
    ['keydown', arm, true],
    ['visibilitychange', onVisibility, false],
    ['mouseout', onMouseOut, false],
  ];

  return {
    start() {
      if (running) return;
      running = true;
      readyAt = now();
      listeners.forEach(([type, fn, capture]) => doc.addEventListener(type, fn, capture));
      arm();
    },
    stop() {
      running = false;
      disarm();
      listeners.forEach(([type, fn, capture]) => doc.removeEventListener(type, fn, capture));
    },
    /** While the page itself is busy, waiting is not a pause. */
    suspend() {
      suspended = true;
      disarm();
    },
    /** A new step is on screen. watch: does hesitating on it mean anything? */
    stepReady(watch) {
      suspended = false;
      watching = watch;
      readyAt = now();
      arm();
    },
    /** Call when a step is taken. Returns the time if it was a fast tap, else null. */
    stepTaken() {
      const ms = Math.round(now() - readyAt);
      if (!watching || ms >= timings.fastTapMs || count.fast >= timings.maxFast) return null;
      count.fast += 1;
      return ms;
    },
  };
}
