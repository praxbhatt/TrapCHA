// The film shows what belongs to this player, in the order it happened, and nothing else.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { direct, PERMISSIONS, TAKEN } from '../../js/director.js';
import { GIFTS } from '../../js/gift.js';
import { LEVELS } from '../../js/levels.js';

const ROADS = { // the steps before the last button
  '1phone': [['tick'], ['images'], ['share'], ['copylink', 'copy'], ['pastelink']], '1laptop': [['tick'], ['images'], ['copy'], ['open_run'], ['paste'], ['run']],
  now: [['open'], ['queue', 'now']], signin: [['open'], ['queue', 'wait'], ['login', 'signin']],
  sendLink: [['contact', 'phone'], ['open', 'open'], ['link', 'sendLink']], sendMail: [['contact', 'mail'], ['code', 'sendMail']],
  sendId: [['prove', 'sendId']], sendSelfie: [['prove', 'sendSelfie']], sendNumber: [['prove', 'type'], ['typed', 'sendNumber']], safe: [['ask', 'safe']],
};
const round = (n, road, { device = 'phone', ...more } = {}) => ({
  device, level: LEVELS[n - 1], gift: null, early: null,
  events: [{ type: 'start', code: '48210735', about: 'Your phone', t: 0 }, ...ROADS[n === 1 ? `1${device}` : road].flatMap(([step, choice]) => [{ type: 'step', step, choice, picked: [] }, { type: 'ready' }]).slice(0, -1)],
  ...more,
});
const away = (n, more) => ({ ...round(n, 'safe', more), events: [{ type: 'start', t: 0 }, { type: 'scam', t: 9 }] });
const cues = (rounds, kind) => direct(rounds).flatMap((x) => x.cues).filter((x) => x.do === kind);
const sum = (rounds) => direct(rounds).at(-1).sum.map((x) => x.gave);
const file = { early: 'sent', gift: 'sent' };

test('who gave nothing sees no film, also when a file came that nobody opened', () => {
  assert.deepEqual(direct([]), []);
  assert.deepEqual(direct([1, 2, 3, 4, 5].map((n) => away(n, { early: n === 1 ? 'sent' : null }))), []);
});

test('on a phone the file opens every permission, one after the other', () => {
  const rounds = [round(1, '', file), away(2)];
  assert.deepEqual(cues(rounds, 'arrive').map((x) => [x.file.name, x.file.real]), [[GIFTS.surprise.name, 'ai-student-pass.apk']]);
  assert.deepEqual(cues(rounds, 'permit').map((x) => x.id), PERMISSIONS);
  assert.equal(cues(rounds, 'take').length, 0);
  assert.deepEqual(sum(rounds), ['A copied link', 'One file and one Allow']);
});

test('on a laptop the pasted text is the way in, and it asks for nothing', () => {
  const rounds = [round(1, '', { ...file, device: 'laptop' }), round(2, 'now', { device: 'laptop', gift: 'sent' })];
  assert.deepEqual(cues(rounds, 'take').map((x) => x.id), TAKEN);
  assert.equal(cues(rounds, 'flash').length, 1);
  for (const kind of ['permit', 'install', 'setup']) assert.equal(cues(rounds, kind).length, 0, kind);
});

test('the device is opened once, by the app that was asked for, if there is one', () => {
  const rounds = [round(1, '', file), round(2, 'now', { gift: 'sent' })];
  assert.deepEqual(cues(rounds, 'install').map((x) => x.app), ['api-key-generator.apk']);
  assert.equal(cues(rounds, 'arrive').length, 2);
  // The second time in one visit a file is not sent again, but it is still there.
  assert.equal(cues([round(1, '', { early: 'already', gift: 'already' })], 'arrive').length, 1);
});

test('every road has its shot, its line at the end, and something to do about it', () => {
  const roads = [[2, 'now', 'One file and one Allow'], [2, 'signin', 'Your email and password'], [3, 'sendLink', 'Your number and a code'], [3, 'sendMail', 'Your email and a code'], [4, 'sendId', 'Your photo ID'], [4, 'sendSelfie', 'Your face'], [4, 'sendNumber', 'Your ID number'], [5, 'safe', 'Your question']];
  for (const [n, road, gave] of roads) {
    const rounds = [round(n, road, n === 2 ? { gift: 'sent' } : {})];
    assert.ok(sum(rounds).includes(gave), road);
    for (const x of direct(rounds).at(-1).sum) assert.ok(x.did && x.undo);
  }
});

test('the page is played again from its own events: each shot starts before the tap, and the tap moves it on', () => {
  const rounds = [round(1, '', file), round(2, 'signin', { gift: 'sent' }), round(3, 'sendLink'), round(4, 'sendSelfie'), round(5, 'safe')];
  const shots = direct(rounds).slice(0, -1);
  assert.deepEqual(shots.map((x) => x.round), [...shots.map((x) => x.round)].sort(), 'in the order it was lived');
  for (const shot of shots) {
    const { events } = rounds[shot.round];
    const tapAt = shot.cues.findIndex((x) => x.do === 'tap');
    if (tapAt === -1) continue;
    const aim = shot.cues.slice(0, tapAt).findLast((x) => x.do === 'aim');
    const pressed = events[shot.from];
    assert.deepEqual([aim.step, aim.choice], [pressed.step, pressed.choice]);
    assert.equal(shot.cues.slice(tapAt).find((x) => x.do === 'to').n, shot.from + 1);
  }
});

test('a page that was closed is shown as what it is: nothing to get', () => {
  const shots = direct([away(1), round(5, 'safe')]);
  assert.equal(shots[0].cues.filter((x) => x.do === 'close').length, 1);
  assert.deepEqual(sum([away(1), round(5, 'safe')]), ['Your question']);
});

test('one photo is never called a loan', () => {
  assert.ok(cues([round(4, 'sendSelfie')], 'cap').some((x) => /Not a loan yet/.test(x.text)));
});
