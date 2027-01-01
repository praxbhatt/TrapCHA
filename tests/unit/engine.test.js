import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RULES, SIGNALS } from '../../js/config.js';
import { createEngine } from '../../js/engine.js';

test('first pause starts the timer, second pause shows the crowd', () => {
  const engine = createEngine(RULES);
  assert.equal(engine.decide(SIGNALS.PAUSE).trick, 'timer');
  assert.equal(engine.decide(SIGNALS.PAUSE).trick, 'crowd');
});

test('a trick is never used twice in a round', () => {
  const engine = createEngine(RULES);
  const tricks = Array.from({ length: 50 }, () => engine.decide(SIGNALS.PAUSE)).filter(Boolean).map((d) => d.trick);
  assert.deepEqual(tricks, ['timer', 'crowd']);
});

test('two rules that share a trick still use it once', () => {
  const engine = createEngine([
    { id: 'a', signal: SIGNALS.PAUSE, nth: 1, trick: 'timer', reason: 'a' },
    { id: 'b', signal: SIGNALS.LEAVE, nth: 1, trick: 'timer', reason: 'b' },
  ]);
  assert.equal(engine.decide(SIGNALS.LEAVE).rule, 'b');
  assert.equal(engine.decide(SIGNALS.PAUSE), null);
});

test('every decision stores its signal and reason, and cannot be changed', () => {
  const engine = createEngine(RULES);
  const decision = engine.decide(SIGNALS.PAUSE);
  assert.equal(decision.signal, SIGNALS.PAUSE);
  assert.equal(decision.count, 1);
  assert.ok(decision.reason.length > 10);
  assert.throws(() => { decision.trick = 'other'; }, TypeError);
  assert.deepEqual(engine.decisions, [decision]);
});

test('signals without a rule give no trick', () => {
  assert.equal(createEngine(RULES).decide(SIGNALS.RETURN), null);
});

test('leaving brings "only one step left", a fast tap skips ahead', () => {
  const engine = createEngine(RULES);
  assert.equal(engine.decide(SIGNALS.LEAVE).trick, 'last');
  assert.equal(engine.decide(SIGNALS.FAST).trick, 'skip');
  assert.equal(engine.decide(SIGNALS.LEAVE), null);
});

test('a trick that makes no sense right now is kept for later', () => {
  const engine = createEngine(RULES);
  assert.equal(engine.decide(SIGNALS.FAST, () => false), null);
  assert.equal(engine.decide(SIGNALS.FAST).trick, 'skip');
});

test('each round starts fresh', () => {
  createEngine(RULES).decide(SIGNALS.PAUSE);
  assert.equal(createEngine(RULES).decide(SIGNALS.PAUSE).trick, 'timer');
});

test('bad signals and bad rules are refused loudly', () => {
  assert.throws(() => createEngine(RULES).decide('nonsense'), /unknown signal/);
  assert.throws(() => createEngine('no'), TypeError);
  const good = { id: 'a', signal: 'pause', nth: 1, trick: 't', reason: 'r' };
  for (const bad of [null, { ...good, id: '' }, { ...good, signal: 'x' }, { ...good, nth: 0 }, { ...good, nth: 1.5 }, { ...good, trick: '' }, { ...good, reason: '' }]) {
    assert.throws(() => createEngine([bad]));
  }
  assert.throws(() => createEngine([good, good]), /duplicate/);
});
