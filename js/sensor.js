// Watches the player, only inside this page, and turns what it sees into signals.
// It never reads what was typed, pasted or held on the clipboard.

import { SIGNALS } from './config.js?v=e21781532e';

export function createSensor({ doc, timings, now, timers, onSignal }) {
  let idleId = null;
  let readyAt = now();
  let running = false;
  let suspended = false;
  let picking = false; // the browser's own photo picker or camera is open
  let watching = false; // pauses and fast taps count only while this is true
  const count = { pause: 0, fast: 0, leave: 0 };

  const disarm = () => {
    if (idleId !== null) timers.clear(idleId);
    idleId = null;
  };
  const arm = () => {
    disarm();
    if (!running || !watching || suspended || picking || doc.hidden || count.pause >= timings.maxPauses) return;
    idleId = timers.set(() => {
      idleId = null;
      count.pause += 1;
      onSignal(SIGNALS.PAUSE, { ms: timings.pauseMs });
      arm();
    }, timings.pauseMs);
  };

  const leave = (how) => {
    if (picking || count.leave >= timings.maxLeaves) return false;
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

  // Touching the page again means that the picker is closed, also in browsers that do not say so.
  const back = () => {
    picking = false;
    arm();
  };

  const listeners = [
    ['pointerdown', back, true],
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
    /** The photo picker covers the page. Until it closes, nothing here means anything. */
    setPicking(open) {
      picking = open;
      arm();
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
