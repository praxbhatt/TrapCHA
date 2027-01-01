import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TIMINGS } from '../../js/config.js';
import { createSensor } from '../../js/sensor.js';
import { fakeTime } from './helpers.js';

function setup(watch = true) {
  const time = fakeTime();
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const seen = [];
  const sensor = createSensor({ doc, timings: TIMINGS, now: time.now, timers: time.timers, onSignal: (signal, data) => seen.push({ signal, ...data }) });
  const fire = (type, props = {}) => doc.dispatchEvent(Object.assign(new Event(type), props));
  const hide = (hidden) => { doc.hidden = hidden; fire('visibilitychange'); };
  sensor.start();
  if (watch) sensor.stepReady(true);
  return { time, sensor, seen, fire, hide, names: () => seen.map((x) => x.signal) };
}

test('no action becomes a pause, again and again up to the limit', () => {
  const s = setup();
  s.time.advance(TIMINGS.pauseMs - 1);
  assert.deepEqual(s.names(), []);
  s.time.advance(1);
  assert.deepEqual(s.names(), ['pause']);
  s.time.advance(TIMINGS.pauseMs * 20);
  assert.equal(s.seen.length, TIMINGS.maxPauses);
});

test('a tap or a key press starts the wait again', () => {
  const s = setup();
  for (const type of ['pointerdown', 'keydown', 'pointerdown']) {
    s.time.advance(TIMINGS.pauseMs - 10);
    s.fire(type);
  }
  assert.deepEqual(s.names(), []);
});

test('waiting for the page itself is not a pause', () => {
  const s = setup();
  s.sensor.suspend();
  s.fire('pointerdown');
  s.time.advance(60_000);
  assert.deepEqual(s.names(), []);
  s.sensor.stepReady(true);
  s.time.advance(TIMINGS.pauseMs);
  assert.deepEqual(s.names(), ['pause']);
});

test('looking at the images is not a pause, and a quick tick is not a fast tap', () => {
  const s = setup(false);
  assert.equal(s.sensor.stepTaken(), null);
  s.sensor.stepReady(false);
  s.fire('pointerdown');
  s.time.advance(60_000);
  assert.deepEqual(s.names(), []);
});

test('a fast tap is noticed once, a slow one is not', () => {
  const s = setup();
  s.time.advance(TIMINGS.fastTapMs);
  assert.equal(s.sensor.stepTaken(), null);
  s.sensor.stepReady(true);
  s.time.advance(300);
  assert.equal(s.sensor.stepTaken(), 300);
  s.sensor.stepReady(true);
  assert.equal(s.sensor.stepTaken(), null);
});

test('leaving and coming back to the tab; a hidden tab is not a pause', () => {
  const s = setup();
  s.hide(true);
  s.time.advance(60_000);
  s.hide(false);
  assert.deepEqual(s.names(), ['leave', 'return']);
  s.time.advance(TIMINGS.pauseMs);
  assert.deepEqual(s.names(), ['leave', 'return', 'pause']);
});

test('mouse leaving: only from the top, and only up to the limit', () => {
  const s = setup();
  s.fire('mouseout', { relatedTarget: null, clientY: 300 });
  s.fire('mouseout', { relatedTarget: {}, clientY: -1 });
  assert.deepEqual(s.names(), []);
  for (let i = 0; i < 9; i += 1) s.fire('mouseout', { relatedTarget: null, clientY: -1 });
  assert.equal(s.seen.length, TIMINGS.maxLeaves);
});

test('after stop it hears nothing', () => {
  const s = setup();
  s.sensor.stop();
  s.hide(true);
  s.fire('pointerdown');
  s.time.advance(60_000);
  assert.deepEqual(s.seen, []);
  assert.equal(s.time.waiting, 0);
});

test('while the photo picker is open, nothing counts: no pause, no leaving', () => {
  const s = setup();
  s.sensor.setPicking(true);
  s.time.advance(60_000);
  s.hide(true);
  s.hide(false);
  assert.deepEqual(s.names(), []);
  s.sensor.setPicking(false);
  s.time.advance(TIMINGS.pauseMs);
  assert.deepEqual(s.names(), ['pause']);
  // A browser that never says "closed": the next touch on the page tells.
  s.sensor.setPicking(true);
  s.fire('pointerdown');
  s.hide(true);
  assert.deepEqual(s.names(), ['pause', 'leave']);
});
