import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TIMINGS } from '../../js/config.js';
import { gradeImages, LEVELS, shuffleTiles, TILES } from '../../js/levels.js';
import { buildFacts, buildReplay, clock, createPlayer } from '../../js/replay.js';
import { initialState, reduce } from '../../js/round.js';
import { fakeTime } from './helpers.js';

const trick = (name, count, t) => [
  { type: 'signal', signal: 'pause', ms: 4000, t },
  { type: 'trick', trick: name, signal: 'pause', count, reason: 'Because.', t },
];
const TRAPPED = [
  { type: 'start', tiles: [], t: 0 },
  { type: 'step', step: 'tick', t: 1000 },
  { type: 'ready', t: 2000 },
  { type: 'step', step: 'images', picked: ['car'], wrong: 1, missed: 3, t: 6000 },
  { type: 'ready', t: 7000 },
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
  const line = buildReplay(TRAPPED, TIMINGS)[3];
  assert.equal(line.clock, '00:11');
  assert.equal(line.text, 'Victim paused, so I started the timer.');
  assert.match(line.why, /Because\./);
});

test('the lines carry every event exactly once, so the replay ends like the round', () => {
  const lines = buildReplay(TRAPPED, TIMINGS);
  assert.deepEqual(lines.flatMap((l) => l.events), TRAPPED);
  const end = lines.flatMap((l) => l.events).reduce(reduce, initialState(LEVELS[0].versions.laptop));
  assert.equal(end.outcome, 'trapped');
});

test('each signal has its own words', () => {
  const texts = buildReplay([...TRAPPED.slice(0, -1),
    { type: 'signal', signal: 'leave', how: 'tab', t: 17_000 },
    { type: 'trick', trick: 'last', signal: 'leave', count: 1, reason: 'Because.', t: 17_000 },
    { type: 'scam', how: 'block', t: 18_000 }], TIMINGS).map((l) => l.text);
  assert.ok(texts.includes('Victim tapped in 0.4\u00a0s, so I jumped to the last step.'));
  assert.ok(texts.includes('Victim was leaving, so I said “Only one step left”.'));
  assert.equal(texts.at(-1), 'Victim tapped Block. I got nothing.');
});

test('the images: the scammer admits that the answer never mattered', () => {
  const say = (picked) => buildReplay([{ type: 'start', t: 0 }, { type: 'step', step: 'images', ...gradeImages(picked), t: 1 }], TIMINGS)[1];
  const right = TILES.filter((x) => x.match).map((x) => x.id);
  assert.equal(say(right).text, 'Victim picked the right images.');
  assert.match(say(right).why, /Any answer would pass/);
  assert.equal(say([]).text, 'Victim picked no image. I said “matched” anyway.');
  assert.equal(say([...right, 'car']).text, 'Victim got 1 image wrong. I said “matched” anyway.');
  assert.equal(say(['car']).text, 'Victim got 4 images wrong. I said “matched” anyway.');
});

test('images: nine, three right, always shuffled completely, unknown picks ignored', () => {
  assert.equal(TILES.length, 9);
  assert.equal(TILES.filter((x) => x.match).length, 3);
  for (let i = 0; i < 200; i += 1) assert.deepEqual(shuffleTiles(Math.random).sort(), TILES.map((x) => x.id).sort());
  assert.deepEqual(gradeImages(['nope', '<b>', 'car']), { picked: ['car'], wrong: 1, missed: 3 });
});

test('the crowd line admits that the number is made up', () => {
  const lines = buildReplay([{ type: 'start', t: 0 }, ...trick('timer', 1, 4000), ...trick('crowd', 2, 8000), { type: 'scam', t: 9000 }], TIMINGS);
  assert.equal(lines[2].text, 'Victim paused again, so I showed a crowd.');
  assert.match(lines[2].why, /made the number up/);
});

test('a very long round still gives a short replay', () => {
  const events = [{ type: 'start', t: 0 }];
  for (let i = 1; i <= 30; i += 1) events.push({ type: 'signal', signal: 'leave', how: 'tab', t: i * 600_000 });
  const lines = buildReplay(events, TIMINGS);
  const total = lines.reduce((sum, l) => sum + l.gap, 0);
  assert.ok(total <= Math.max(TIMINGS.replayMaxTotalMs + 500, 30 * TIMINGS.replayFloorGapMs), String(total));
});

test('facts say what happened, not what the player is like', () => {
  assert.deepEqual(buildFacts(TRAPPED), [
    'Your images were not all correct, but the page said “Images matched”. That was a clue.',
    'You moved ahead 5 seconds after the timer appeared.',
    'You tapped quickly, and the page did the steps in between for you.',
  ]);
  assert.deepEqual(
    buildFacts([{ type: 'start', t: 0 }, ...trick('timer', 1, 4000), { type: 'scam', t: 5000 }]),
    ['You called it a scam 1 second after the timer appeared.'],
  );
  assert.match(buildFacts([{ type: 'start', t: 0 }, { type: 'scam', t: 900 }])[0], /No extra trick/);
  for (const fact of buildFacts(TRAPPED)) assert.doesNotMatch(fact, /weak|careless|easy target/i);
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
