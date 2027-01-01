import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TIMINGS } from '../../js/config.js';
import { gradeImages, LEVELS, shuffleTiles, TILES } from '../../js/levels.js';
import { buildFacts, buildReplay, clock, createPlayer } from '../../js/replay.js';
import { initialState, reduce } from '../../js/round.js';
import { STORY } from '../../js/story.js';
import { fakeTime } from './helpers.js';

const trick = (name, count, t) => [
  { type: 'signal', signal: 'pause', ms: 4000, t },
  { type: 'trick', trick: name, signal: 'pause', count, reason: 'Because.', t },
];
const TRAPPED = [
  { type: 'start', tiles: [], t: 0 },
  { type: 'step', step: 'tick', t: 1000 },
  { type: 'ready', t: 2000 },
  { type: 'retry', picked: ['car'], wrong: 1, missed: 3, tiles: [], t: 3000 },
  { type: 'ready', t: 3900 },
  { type: 'retry', picked: [], wrong: 0, missed: 3, tiles: [], t: 5000 },
  { type: 'ready', t: 5900 },
  { type: 'step', step: 'images', picked: ['bike-orange', 'bike-teal', 'bike-street'], t: 6500 },
  { type: 'ready', t: 7400 },
  ...trick('timer', 1, 11_000),
  { type: 'step', step: 'copy', t: 16_000 },
  { type: 'signal', signal: 'fast', ms: 400, t: 16_000 },
  { type: 'trick', trick: 'skip', signal: 'fast', count: 1, reason: 'Because.', t: 16_000 },
  { type: 'step', step: 'run', t: 18_000 },
];

test('clock text', () => {
  assert.equal(clock(0), '00:00');
  assert.equal(clock(9999), '00:09');
  assert.equal(clock(61_000), '01:01');
});

test('a pause and its trick share one line, with the reason', () => {
  const line = buildReplay(TRAPPED, TIMINGS, LEVELS[0])[4];
  assert.equal(line.clock, '00:11');
  assert.equal(line.text, 'Victim paused, so I started the timer.');
  assert.match(line.why, /Because\./);
});

test('the lines carry every event exactly once, so the replay ends like the round', () => {
  const lines = buildReplay(TRAPPED, TIMINGS, LEVELS[0]);
  assert.deepEqual(lines.flatMap((l) => l.events), TRAPPED);
  const end = lines.flatMap((l) => l.events).reduce(reduce, initialState(LEVELS[0].versions.laptop));
  assert.equal(end.outcome, 'trapped');
});

test('each signal has its own words', () => {
  const texts = buildReplay([...TRAPPED.slice(0, -1),
    { type: 'signal', signal: 'leave', how: 'tab', t: 17_000 },
    { type: 'trick', trick: 'last', signal: 'leave', count: 1, reason: 'Because.', t: 17_000 },
    { type: 'scam', t: 18_000 }], TIMINGS, LEVELS[0]).map((l) => l.text);
  assert.ok(texts.includes('Victim tapped in 0.4\u00a0s, so I jumped to the last step.'));
  assert.ok(texts.includes('Victim was leaving, so I said “Only one step left”.'));
});

test('wrong tries in a row become one line', () => {
  const texts = buildReplay(TRAPPED, TIMINGS, LEVELS[0]).map((l) => l.text);
  assert.deepEqual(texts.slice(0, 4), ['Victim opened my page.', 'Victim ticked my box.', 'Victim got the images wrong 2 times.', 'Victim picked the right images.']);
  const once = buildReplay([...TRAPPED.slice(0, 5), { type: 'scam', t: 9000 }], TIMINGS, LEVELS[0]).map((l) => l.text);
  assert.equal(once[2], 'Victim got the images wrong.');
});

test('the double tap is told tap by tap, and a late second tap is no move of the player', () => {
  const events = [{ type: 'start', t: 0 }, ...trick('timer', 1, 1000), { type: 'step', step: 'tap', t: 2000 }, { type: 'step', step: 'allow', choice: 'late', t: 2800 }, { type: 'step', step: 'tap', t: 4000 }, { type: 'step', step: 'allow', choice: 'allow', t: 4200 }];
  assert.deepEqual(buildReplay(events, TIMINGS, LEVELS[0]).slice(-4).map((l) => l.text), ['Victim tapped once.', 'No second tap came.', 'Victim tapped once.', 'The second tap hit Allow. Done.']);
  const late = [events[0], events[3], ...trick('timer', 1, 2500), events[4], { type: 'scam', t: 9500 }];
  assert.ok(buildFacts(late, LEVELS[0]).some((f) => /You called it a scam 7 seconds after the timer/.test(f)));
});

test('level 2: the story depends on how level 1 ended, and tells each move', () => {
  const tell = (after) => buildReplay([
    { type: 'start', tiles: [], after, t: 0 },
    { type: 'step', step: 'open', t: 1000 },
    { type: 'signal', signal: 'leave', how: 'tab', t: 1500 },
    { type: 'ready', t: 2500 },
    { type: 'step', step: 'queue', choice: 'wait', t: 5000 },
    { type: 'ready', t: 10_000 },
    { type: 'step', step: 'login', choice: 'signin', t: 12_000 },
  ], TIMINGS, LEVELS[1]).map((l) => l.text);
  assert.deepEqual(tell('trapped'), [
    'Victim is still on my page.', 'Victim asked for the API key.', 'Victim left my page.', 'I put them in a line.',
    'Victim chose to wait.', 'I moved them to my second site.', 'Victim signed in. Done.',
  ]);
  assert.equal(tell('escaped')[0], 'I took the check away and said sorry.');
  assert.equal(tell(null)[0], 'Victim opened my page.');
});

test('level 3 is told in a few short lines, by the road the player took', () => {
  const tell = (after, way = 'phone') => buildReplay([
    { type: 'start', after, t: 0 },
    { type: 'step', step: 'contact', choice: way, t: 1000 },
    { type: 'ready', t: 2500 },
    ...(way === 'phone' ? [{ type: 'step', step: 'open', choice: 'open', t: 6000 }, { type: 'step', step: 'link', choice: 'sendLink', t: 9000 }] : [{ type: 'step', step: 'code', choice: 'sendMail', t: 9000 }]),
  ], TIMINGS, LEVELS[2]).map((l) => l.text);
  assert.deepEqual(tell('trapped'), ['Victim has my key, but no AI.', 'Victim gave me their number.', 'I gave them a code.', 'Victim opened the message.', 'Victim linked my computer. Done.']);
  assert.deepEqual(tell('trapped', 'mail').slice(1), ['Victim gave me their email instead.', 'Their photo app sent them a code.', 'Victim gave me the code. Done.']);
  assert.equal(tell('escaped')[0], 'I took the queue away and said sorry.');
});

test('calling it a scam ends the story only in the last level', () => {
  const end = (isLast) => buildReplay([{ type: 'start', t: 0 }, { type: 'scam', t: 9 }], TIMINGS, LEVELS[0], { isLast }).at(-1);
  assert.equal(end(true).text, 'Victim called it a scam. I lost them.');
  assert.equal(end(false).text, 'Victim called it a scam.');
  assert.match(end(false).why, /still open/);
});

test('every step and choice of every level has its own line', () => {
  for (const level of LEVELS) {
    for (const { steps } of Object.values(level.versions)) {
      for (const s of steps) {
        for (const key of s.choices ? Object.keys(s.choices).map((c) => `${s.id}:${c}`) : [s.id]) assert.ok(STORY[level.id].steps[key], key);
      }
    }
  }
});

test('images: nine, three right, always shuffled completely, unknown picks ignored', () => {
  assert.equal(TILES.length, 9);
  assert.equal(TILES.filter((x) => x.match).length, 3);
  for (let i = 0; i < 200; i += 1) assert.deepEqual(shuffleTiles(Math.random).sort(), TILES.map((x) => x.id).sort());
  assert.deepEqual(gradeImages(['nope', '<b>', 'car']), { picked: ['car'], wrong: 1, missed: 3 });
});

test('the crowd line admits that the number is made up', () => {
  const lines = buildReplay([{ type: 'start', t: 0 }, ...trick('timer', 1, 4000), ...trick('crowd', 2, 8000), { type: 'scam', t: 9000 }], TIMINGS, LEVELS[0]);
  assert.equal(lines[2].text, 'Victim paused again, so I showed a crowd.');
  assert.match(lines[2].why, /made the number up/);
});

test('a very long round still gives a short replay', () => {
  const events = [{ type: 'start', t: 0 }];
  for (let i = 1; i <= 30; i += 1) events.push({ type: 'signal', signal: 'leave', how: 'tab', t: i * 600_000 });
  const lines = buildReplay(events, TIMINGS, LEVELS[0]);
  const total = lines.reduce((sum, l) => sum + l.gap, 0);
  assert.ok(total <= Math.max(TIMINGS.replayMaxTotalMs + 500, 30 * TIMINGS.replayFloorGapMs), String(total));
});

test('facts say what happened, not what the player is like', () => {
  assert.deepEqual(buildFacts(TRAPPED, LEVELS[0]), [
    'The page sent you back to the images 2 times. A strict check can still be a fake one.',
    'You moved ahead 5 seconds after the timer appeared.',
    'You tapped quickly, and the page did the steps in between for you.',
  ]);
  assert.deepEqual(
    buildFacts([{ type: 'start', t: 0 }, ...trick('timer', 1, 4000), { type: 'scam', t: 5000 }], LEVELS[0]),
    ['You called it a scam 1 second after the timer appeared.'],
  );
  assert.match(buildFacts([{ type: 'start', t: 0 }, { type: 'scam', t: 900 }], LEVELS[0])[0], /No extra trick/);
  for (const fact of buildFacts(TRAPPED, LEVELS[0])) assert.doesNotMatch(fact, /weak|careless|easy target/i);
});

test('player: plays in order, speeds up, and finishes once', () => {
  const time = fakeTime();
  const shown = [];
  let ends = 0;
  const lines = [0, 1000, 1000, 1000].map((gap, i) => ({ gap, i }));
  const player = createPlayer({ lines, timers: time.timers, onLine: (l) => shown.push(l.i), onDone: () => { ends += 1; } });
  player.play();
  time.advance(1000);
  assert.deepEqual(shown, [0, 1]);
  player.setSpeed(2);
  time.advance(500);
  assert.deepEqual(shown, [0, 1, 2]);
  player.setSpeed(0);
  time.advance(5000);
  assert.deepEqual(shown, [0, 1, 2, 3]);
  player.skip();
  player.setSpeed(3);
  time.advance(5000);
  assert.equal(ends, 1);
});

test('player: skip shows every line; stop shows no more', () => {
  const time = fakeTime();
  const shown = [];
  let ends = 0;
  const make = () => createPlayer({ lines: [0, 1000, 1000].map((gap) => ({ gap })), timers: time.timers, onLine: (_, i) => shown.push(i), onDone: () => { ends += 1; } });
  const a = make();
  a.play();
  a.skip();
  assert.deepEqual(shown, [0, 1, 2]);
  assert.equal(ends, 1);
  const b = make();
  b.play();
  b.stop();
  time.advance(9000);
  assert.equal(shown.length, 3);
  assert.equal(ends, 1);
});
