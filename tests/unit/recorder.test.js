import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRecorder, EVENT } from '../../js/recorder.js';

test('times are counted from the start of the round', () => {
  let t = 5000;
  const r = createRecorder(() => t);
  r.add(EVENT.START);
  t = 9000;
  r.add(EVENT.STEP, { step: 'tick' });
  assert.deepEqual(r.events.map((e) => e.t), [0, 4000]);
});

test('time never runs backwards, even with a broken clock', () => {
  const clock = [100, 900, 300, NaN, 1000];
  const r = createRecorder(() => clock.shift());
  r.add(EVENT.START);
  for (let i = 0; i < 4; i += 1) r.add(EVENT.READY);
  const times = r.events.map((e) => e.t);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.ok(times.every(Number.isFinite));
});

test('events are frozen and the list handed out is a copy', () => {
  const r = createRecorder(() => 0);
  const event = r.add(EVENT.START);
  assert.throws(() => { event.t = 5; }, TypeError);
  r.events.pop();
  assert.equal(r.events.length, 1);
});

test('extra data cannot overwrite the type or the time', () => {
  const r = createRecorder(() => 7);
  const e = r.add(EVENT.START, { type: 'hack', t: 999 });
  assert.equal(e.type, EVENT.START);
  assert.equal(e.t, 0);
});

test('order and names are checked', () => {
  const r = createRecorder(() => 0);
  assert.throws(() => r.add(EVENT.READY), /begins with start/);
  r.add(EVENT.START);
  assert.throws(() => r.add(EVENT.START), /already started/);
  assert.throws(() => r.add('whatever'), /unknown event/);
  assert.throws(() => createRecorder(), TypeError);
});

test('repeated events stop at a limit, but a round can always go on and end', () => {
  const r = createRecorder(() => 0);
  r.add(EVENT.START);
  for (let i = 0; i < 1000; i += 1) r.add(EVENT.SIGNAL);
  assert.equal(r.events.length, 400);
  assert.equal(r.add(EVENT.RETRY), null);
  assert.ok(r.add(EVENT.STEP));
  assert.ok(r.add(EVENT.READY));
  assert.ok(r.add(EVENT.SCAM));
});
