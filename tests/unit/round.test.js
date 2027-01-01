import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RULES, SIGNALS, TIMINGS } from '../../js/config.js';
import { LEVELS, shuffleTiles, TILES } from '../../js/levels.js';
import { createRound, initialState, reduce } from '../../js/round.js';
import { fakeTime } from './helpers.js';

const BIKES = TILES.filter((x) => x.match).map((x) => x.id);
const { laptop, phone } = LEVELS[0].versions;
const begin = (version) => {
  const time = fakeTime();
  const round = createRound({ version, shuffle: () => shuffleTiles(Math.random), rules: RULES, timings: TIMINGS, now: time.now, timers: time.timers });
  return { time, round };
};
// Go on to the first step that asks for something unsafe.
const reachTrap = (game, version) => version.steps.filter((s) => !s.trap).forEach((s) => take(game, s));
const take = ({ round, time }, step) => {
  time.advance(200);
  const ok = round.step(step.id, step.id === 'images' ? { picked: BIKES } : {});
  time.advance(step.busyMs);
  return ok;
};

for (const [name, version] of Object.entries({ laptop, phone })) {
  test(`${name}: following every step ends trapped`, () => {
    const game = begin(version);
    version.steps.forEach((s) => assert.equal(take(game, s), true, s.id));
    assert.equal(game.round.state.outcome, 'trapped');
    assert.equal(game.time.waiting, 0, 'no timers left running');
  });

  test(`${name}: the scam button works at every step, also while busy`, () => {
    for (let n = 0; n < version.steps.length; n += 1) {
      const game = begin(version);
      version.steps.slice(0, n).forEach((s) => take(game, s));
      game.round.step(version.steps[n].id, { picked: BIKES });
      if (n === version.steps.length - 1) continue; // that step already ended the round
      assert.equal(game.round.callScam(), true);
      assert.equal(game.round.state.outcome, 'escaped');
    }
  });
}

test('steps cannot be skipped, repeated, or taken while the page is busy', () => {
  const { round, time } = begin(laptop);
  assert.equal(round.step('run'), false);
  assert.equal(round.step('tick'), true);
  assert.equal(round.step('images'), false, 'still checking');
  time.advance(2000);
  assert.equal(round.step('tick'), false);
  assert.equal(round.step('images', { picked: BIKES }), true);
});

test('the timer ends, and the player can still choose both ways', () => {
  for (const choice of ['stay', 'leave']) {
    const game = begin(laptop);
    reachTrap(game, laptop);
    game.round.signal(SIGNALS.PAUSE);
    game.time.advance(TIMINGS.countdownMs + 60_000);
    assert.equal(game.round.state.timerEnded, true);
    assert.equal(game.round.state.outcome, null, 'the timer decides nothing');
    if (choice === 'leave') game.round.callScam();
    else laptop.steps.filter((s) => s.trap).forEach((s) => take(game, s));
    assert.equal(game.round.state.outcome, choice === 'leave' ? 'escaped' : 'trapped');
  }
});

test('after the end nothing changes any more', () => {
  const game = begin(laptop);
  const { round, time } = game;
  reachTrap(game, laptop);
  round.signal(SIGNALS.PAUSE);
  round.callScam();
  const before = round.events.length;
  assert.equal(round.callScam(), false);
  assert.equal(round.step('tick'), false);
  assert.equal(round.signal(SIGNALS.PAUSE), null);
  time.advance(100_000);
  assert.equal(round.events.length, before);
});

test('no trick before the unsafe step, whatever the player does', () => {
  const game = begin(laptop);
  for (const step of laptop.steps.filter((s) => !s.trap)) {
    Object.values(SIGNALS).forEach((signal) => assert.equal(game.round.signal(signal), null));
    take(game, step);
  }
  assert.deepEqual(game.round.state.tricks, []);
  assert.equal(game.round.signal(SIGNALS.PAUSE).trick, 'timer', 'the count starts at the unsafe step');
});

test('a fast tap jumps to the last step, but only when steps are left in between', () => {
  const game = begin(laptop);
  reachTrap(game, laptop);
  game.round.step('copy');
  assert.equal(game.round.signal(SIGNALS.FAST, { ms: 300 }).trick, 'skip');
  assert.equal(game.round.step('open_run'), false);
  assert.equal(game.round.step('run'), true);
  assert.equal(game.round.state.outcome, 'trapped');

  const late = begin(laptop);
  reachTrap(late, laptop);
  ['copy', 'open_run', 'paste'].forEach((id) => late.round.step(id));
  assert.equal(late.round.signal(SIGNALS.FAST, { ms: 300 }), null);

  const small = begin(phone);
  reachTrap(small, phone);
  assert.equal(small.round.signal(SIGNALS.FAST, { ms: 300 }), null);
});

test('wrong images never pass: too few, too many, none, or nonsense', () => {
  const game = begin(laptop);
  take(game, laptop.steps[0]);
  const wrong = [[], ['car'], BIKES.slice(1), [...BIKES, 'car'], ['<b>'], undefined];
  wrong.forEach((picked, i) => {
    assert.equal(game.round.step('images', { picked }), false);
    assert.equal(game.round.state.busy, true, 'the page pretends to check');
    assert.equal(game.round.step('images', { picked: BIKES }), false, 'not while it is checking');
    game.time.advance(1000);
    assert.equal(game.round.state.tries, i + 1);
    assert.deepEqual(game.round.state.picked, []);
    assert.equal(game.round.state.tiles.length, 9);
  });
  assert.equal(game.round.step('copy'), false);
  assert.equal(game.round.step('images', { picked: [...BIKES].reverse() }), true);
});

test('hundreds of wrong tries do not lock the round', () => {
  const game = begin(phone);
  take(game, phone.steps[0]);
  for (let i = 0; i < 500; i += 1) {
    game.round.step('images', { picked: ['car'] });
    game.time.advance(1000);
  }
  assert.equal(game.round.state.busy, false);
  assert.equal(game.round.step('images', { picked: BIKES }), true);
  game.time.advance(1000);
  assert.equal(game.round.callScam(), true);
});

test('Allow and Block both end in the trap, and the timeline says which', () => {
  for (const button of ['allow', 'block']) {
    const game = begin(phone);
    reachTrap(game, phone);
    assert.equal(game.round.step('permission', { button }), true);
    assert.equal(game.round.state.outcome, 'trapped');
    assert.equal(game.round.events.at(-1).button, button);
  }
});

test('10,000 random rounds: no crash, no repeated trick, and a replay gives the same end', () => {
  let seed = 42;
  const random = (n) => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return (seed >>> 8) % n;
  };
  for (let i = 0; i < 10_000; i += 1) {
    const version = random(2) ? laptop : phone;
    const { round, time } = begin(version);
    const names = [...version.steps.map((s) => s.id), 'nonsense'];
    for (let k = 0; k < 30; k += 1) {
      const action = random(12);
      if (action < 6) round.step(round.state.steps[round.state.index]?.id, { picked: random(3) ? BIKES : ['bus'] });
      else if (action < 8) round.step(names[random(names.length)]);
      else if (action < 11) round.signal(Object.values(SIGNALS)[random(4)], { ms: random(900) });
      else if (random(4) === 0) round.callScam();
      time.advance(random(6000));
    }
    const tricks = round.state.tricks.map((x) => x.trick);
    assert.equal(new Set(tricks).size, tricks.length);
    assert.deepEqual(round.events.reduce(reduce, initialState(version)), round.state);
  }
});
