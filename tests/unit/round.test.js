import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RULES, SIGNALS, TIMINGS } from '../../js/config.js';
import { answerLines, endingOf, LEVELS, shuffleTiles, TILES } from '../../js/levels.js';
import { createRound, initialState, reduce } from '../../js/round.js';
import { fakeTime } from './helpers.js';

const BIKES = TILES.filter((x) => x.match).map((x) => x.id);
const { laptop, phone } = LEVELS[0].versions;
const { phone: keyPhone, laptop: keyLaptop } = LEVELS[1].versions;
const { phone: activate } = LEVELS[2].versions;
const { phone: prove } = LEVELS[3].versions;
const { phone: ai } = LEVELS[4].versions;
const begin = (version) => {
  const time = fakeTime();
  const round = createRound({ version, shuffle: () => shuffleTiles(Math.random), rules: RULES, timings: TIMINGS, now: time.now, timers: time.timers });
  return { time, round };
};
// Go on to the first step that asks for something unsafe.
const reachTrap = (game, version) => version.steps.filter((s) => !s.trap).forEach((s) => take(game, s));
const take = ({ round, time }, step) => {
  time.advance(200);
  const ok = round.step(step.id, step.id === 'images' ? { picked: BIKES } : step.choices ? { choice: Object.keys(step.choices)[0] } : {});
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
      take(game, version.steps[n]);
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

test('phone: share, copy, paste; the menu can be closed, and nothing can be jumped over', () => {
  const game = begin(phone);
  reachTrap(game, phone);
  const at = () => game.round.state.steps[game.round.state.index]?.id;
  assert.equal(game.round.step('pastelink'), false, 'nothing was copied yet');
  assert.equal(game.round.step('share'), true);
  assert.equal(game.round.step('copylink', { choice: 'back' }), true);
  assert.equal(at(), 'share');
  game.round.step('share');
  game.round.step('copylink', { choice: 'copy' });
  assert.deepEqual([at(), game.round.state.outcome], ['pastelink', null]);
  assert.equal(game.round.step('pastelink'), true);
  assert.equal(game.round.state.outcome, 'trapped');
  assert.ok(endingOf(phone, game.round.state.choice).gift, 'the funny picture comes in the background');
});

test('level 2: both roads end in the trap, and Go back leads to the line again', () => {
  const play = (...taps) => {
    const game = begin(keyPhone);
    take(game, keyPhone.steps[0]);
    for (const [id, choice] of taps) {
      assert.equal(game.round.step(id, { choice }), true, `${id}:${choice}`);
      game.time.advance(keyPhone.steps[1].busyMs);
    }
    return game.round.state;
  };
  assert.equal(play(['queue', 'now']).choice, 'now');
  assert.equal(play(['queue', 'now']).outcome, 'trapped');
  assert.equal(play(['queue', 'wait']).outcome, null);
  assert.equal(play(['queue', 'wait'], ['login', 'signin']).choice, 'signin');
  const circle = play(['queue', 'wait'], ['login', 'back'], ['queue', 'wait'], ['login', 'back']);
  assert.equal(circle.outcome, null);
  assert.equal(circle.steps[circle.index].id, 'queue');
});

test('level 2: while the line is moving, no button works but the scam button does', () => {
  const game = begin(keyPhone);
  take(game, keyPhone.steps[0]);
  game.time.advance(700);
  game.round.step('queue', { choice: 'wait' });
  assert.equal(game.round.state.busy, true);
  assert.equal(game.round.state.since, game.round.events.at(-1).t);
  assert.equal(game.round.step('queue', { choice: 'now' }), false);
  assert.equal(game.round.step('login', { choice: 'signin' }), false);
  assert.equal(game.round.callScam(), true);
});

test('level 3: two roads, a code on each, and the trap has closed; there is a way back from every step', () => {
  const roads = {
    sendLink: [['contact', 'phone'], ['open', 'back'], ['contact', 'mail'], ['code', 'back'], ['contact', 'phone'], ['open', 'open'], ['link', 'back'], ['open', 'open'], ['link', 'sendLink']],
    sendMail: [['contact', 'phone'], ['open', 'open'], ['link', 'back'], ['open', 'back'], ['contact', 'mail'], ['code', 'sendMail']],
  };
  for (const [end, taps] of Object.entries(roads)) {
    const game = begin(activate);
    for (const [id, choice] of taps) {
      assert.equal(game.round.step(id, { choice }), true, `${id}:${choice}`);
      game.time.advance(2000);
    }
    assert.deepEqual([game.round.state.outcome, game.round.state.choice], ['trapped', end]);
  }
});

test('levels 3 and 4 never tell the player what was taken', () => {
  // The player would run away. It is said once, at the very end.
  for (const level of [LEVELS[2], LEVELS[3]]) {
    for (const ending of Object.values(level.versions.phone.endings)) assert.equal(ending.chip ?? ending.gift ?? ending.scene, undefined);
  }
});

test('level 4: one photo ends in the trap, and so does the number of the card', () => {
  const play = (...taps) => {
    const game = begin(prove);
    for (const [id, choice] of taps) assert.equal(game.round.step(id, { choice }), true, `${id}:${choice}`);
    return game.round.state;
  };
  for (const choice of ['sendId', 'sendSelfie']) {
    const end = play(['prove', choice]);
    assert.deepEqual([end.outcome, end.choice], ['trapped', choice], 'one step is enough');
  }
  assert.equal(play(['prove', 'type'], ['typed', 'sendNumber']).choice, 'sendNumber');
  const circle = play(['prove', 'type'], ['typed', 'back']);
  assert.equal(circle.steps[circle.index].id, 'prove');
});

test('level 4 never says that one photo or one number is enough for a loan', () => {
  for (const ending of Object.values(prove.endings)) {
    assert.match(ending.note, /not enough for a loan/);
    assert.doesNotMatch(ending.gave, /loan/);
  }
});

test('level 5: any question is the trap, and the answer names only what was really given', () => {
  for (const choice of Object.keys(ai.steps[0].choices)) {
    const game = begin(ai);
    assert.equal(game.round.step('ask', { choice }), true);
    assert.equal(game.round.state.outcome, 'trapped');
  }
  const texts = (state) => answerLines(state).map((l) => l.text);
  const given = ['You gave me your login.', 'You gave me your face.'];
  const lines = texts({ choice: 'send', given, after: 'trapped' });
  assert.deepEqual(lines.slice(3, 5), given);
  assert.equal(lines.at(-2), 'And now you talk to me.');
  assert.equal(texts({ choice: 'safe', given, after: 'trapped' })[0], 'No.');
  assert.match(texts({ choice: 'send', given: [], after: 'escaped' }).at(-2), /You said no to me every time/);
  assert.match(texts({ choice: 'send', given: [], after: null }).at(-2), /only just arrived/);
});

test('what the levels before have taken is part of the timeline', () => {
  const time = fakeTime();
  const round = createRound({ version: ai, given: ['a', 'b'], rules: RULES, timings: TIMINGS, now: time.now, timers: time.timers });
  assert.deepEqual(round.state.given, ['a', 'b']);
  assert.deepEqual(round.events.reduce(reduce, initialState(ai)).given, ['a', 'b']);
});

test('the real Windows key is remembered', () => {
  const game = begin(laptop);
  reachTrap(game, laptop);
  game.round.step('copy');
  game.round.step('open_run', { key: true });
  game.round.step('paste');
  assert.equal(game.round.state.usedKey, true);
});

test('a button that does not exist is refused', () => {
  const game = begin(keyPhone);
  assert.equal(game.round.step('open', { choice: 'x' }), false);
  take(game, keyPhone.steps[0]);
  for (const choice of ['signin', 'toString', '__proto__', '', null, undefined]) assert.equal(game.round.step('queue', { choice }), false);
  assert.equal(game.round.state.index, 1);
});

test('every choice of every level leads somewhere, and every trap has an ending', () => {
  for (const level of LEVELS) {
    for (const version of Object.values(level.versions)) {
      const ids = version.steps.map((s) => s.id);
      const last = version.steps.at(-1);
      const ends = version.steps.flatMap((s) => Object.entries(s.choices ?? {}).filter(([, to]) => {
        assert.ok(to === 'end' || ids.includes(to), to);
        return to === 'end';
      }).map(([choice]) => choice));
      if (!last.choices) ends.push(null);
      assert.ok(ends.length > 0);
      for (const choice of ends) {
        const ending = endingOf(version, choice);
        assert.ok(ending?.note && ending.gave && ending.console.length > 2, `${level.id} ${choice}`);
      }
    }
  }
});

test('the round remembers how the level before ended', () => {
  const time = fakeTime();
  const round = createRound({ version: keyPhone, after: 'trapped', about: 'Your phone', rules: RULES, timings: TIMINGS, now: time.now, timers: time.timers });
  assert.equal(round.state.after, 'trapped');
  assert.equal(round.state.about, 'Your phone');
});

test('10,000 random rounds: no crash, no repeated trick, and a replay gives the same end', () => {
  let seed = 42;
  const random = (n) => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return (seed >>> 8) % n;
  };
  for (let i = 0; i < 10_000; i += 1) {
    const version = [laptop, phone, keyPhone, keyLaptop, activate, prove, ai][random(7)];
    const { round, time } = begin(version);
    const names = [...version.steps.map((s) => s.id), 'nonsense'];
    for (let k = 0; k < 30; k += 1) {
      const action = random(12);
      const here = round.state.steps[round.state.index];
      const choices = here?.choices ? [...Object.keys(here.choices), 'nonsense', undefined] : [undefined];
      const data = { picked: random(3) ? BIKES : ['bus'], choice: choices[random(choices.length)] };
      if (action < 6) round.step(here?.id, data);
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

test('only the first two levels have a timer', () => {
  for (const level of LEVELS) {
    for (const version of Object.values(level.versions)) assert.equal(version.tricks.includes('timer'), level.number <= 2, level.id);
  }
});

test('without a timer, the first pause brings the crowd, and the next one nothing', () => {
  const time = fakeTime();
  const round = createRound({ version: LEVELS[2].versions.phone, rules: RULES, timings: TIMINGS, now: time.now, timers: time.timers });
  const decision = round.signal(SIGNALS.PAUSE);
  assert.deepEqual([decision.trick, decision.rule], ['crowd', 'pause-1-crowd']);
  assert.equal(round.signal(SIGNALS.PAUSE), null);
});
