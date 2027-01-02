// The film shows what belongs to this player, and nothing else.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aftermath, doorTo } from '../../js/aftermath.js';
import { GIFTS } from '../../js/gift.js';
import { LEVELS } from '../../js/levels.js';

const round = (n, choice, { device = 'phone', ...more } = {}) => ({
  device, level: LEVELS[n - 1], gift: null, early: null, events: [{ type: 'start', t: 0 }, { type: 'step', step: 'x', choice, t: 9 }], ...more,
});
const away = (n, more) => ({ ...round(n, undefined, more), events: [{ type: 'start', t: 0 }, { type: 'scam', t: 9 }] });
const ids = (rounds) => aftermath(rounds).map((x) => x.id);

test('who gave nothing and got no file sees no film', () => {
  assert.deepEqual(aftermath([1, 2, 3, 4, 5].map((n) => away(n))), []);
  assert.deepEqual(aftermath([round(5, 'safe')]), []);
  assert.deepEqual(aftermath([]), []);
  assert.equal(doorTo([]), 'See the scammer’s side');
});

test('a file brings the scenes of its device, also when the player got away later', () => {
  const phone = [away(1, { early: 'sent' })];
  assert.deepEqual(ids(phone), ['file', 'install', 'allow', 'phone', 'sum']);
  assert.match(doorTo(aftermath(phone)), /what you downloaded/);
  assert.deepEqual(ids([away(1, { early: 'sent', device: 'laptop' })]), ['file', 'setup', 'collect', 'computer', 'sum']);
  // The second time in one visit the file is not sent again, but it is still there.
  assert.deepEqual(ids([away(1, { early: 'already' })]), ids(phone));
});

test('the command is the way in, until the player asks for a program', () => {
  const ran = round(1, undefined, { device: 'laptop', early: 'sent', gift: 'sent' });
  assert.deepEqual(ids([ran]), ['file', 'command', 'collect', 'computer', 'sum']);
  // A fast tap jumps over the photos: then there is a command, and no file before it.
  assert.deepEqual(ids([{ ...ran, early: null, gift: null }]), ['command', 'collect', 'computer', 'sum']);
  assert.deepEqual(ids([ran, round(2, 'now', { device: 'laptop', gift: 'sent' })]), ['file', 'setup', 'collect', 'computer', 'sum']);
});

test('each file is there once, under its true name', () => {
  const [file] = aftermath([round(1, undefined, { early: 'sent', gift: 'sent' }), round(2, 'now', { gift: 'sent' })]);
  assert.deepEqual(file.files.map((f) => [f.name, f.real]), [[GIFTS.surprise.name, 'ai-student-pass.apk'], [GIFTS.appPhone.name, 'api-key-generator.apk']]);
  assert.match(file.lead, /^These 2 files/);
  assert.match(file.sub, /funny pictures/);
});

test('every road of levels 2 to 4 has its own scene and something to do about it', () => {
  const roads = { login: [2, 'signin'], chat: [3, 'sendLink'], locked: [3, 'sendMail'], forged: [4, 'sendId'] };
  for (const [id, [n, choice]] of Object.entries(roads)) assert.deepEqual(ids([round(n, choice)]), [id, 'sum'], choice);
  assert.deepEqual(['sendId', 'sendSelfie', 'sendNumber'].map((c) => ids([round(4, c)])[0]), ['forged', 'forged', 'forged']);
  const given = LEVELS.slice(1, 4).flatMap((level) => Object.keys(level.versions.phone.endings).map((c) => round(level.number, c, { gift: 'sent' })));
  for (const one of given) {
    const sum = aftermath([one]).at(-1);
    assert.ok(sum.have.length > 0, one.events.at(-1).choice);
    for (const x of sum.have) assert.ok(x.have && x.undo);
  }
  const all = aftermath([round(1, undefined, { early: 'sent', gift: 'sent' }), round(3, 'sendLink')]);
  assert.equal(doorTo(all), 'See what happened with your information, and what you downloaded');
  assert.equal(doorTo(aftermath([round(3, 'sendLink')])), 'See what happened with your information');
});

test('the last scene says that it was a game, and never promises a loan from one photo', () => {
  const scenes = aftermath([round(4, 'sendId')]);
  assert.match(scenes.at(-1).sub, /Nothing was installed, and nothing left this page/);
  assert.match(scenes[0].sub, /not a loan yet/);
});
