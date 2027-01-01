// Safety rules that must never be broken, checked on the real files.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { copyDemoText } from '../../js/clipboard.js';
import { GIFT_URL } from '../../js/gift.js';
import { DEMO_TEXT, LESSON } from '../../js/config.js';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const site = ['index.html', ...['js', 'css'].flatMap((d) => readdirSync(new URL(d, root)).map((f) => `${d}/${f}`))];

test('the copied text is the harmless demo text', () => assert.equal(DEMO_TEXT, 'TRAPCHA-DEMO-TEXT'));

test('the lesson is word for word', () =>
  assert.equal(LESSON, 'A real CAPTCHA finishes inside the page. If it asks you to paste, run, install or allow something, it is a scam.'));

test('the site has no network calls, clipboard reads, storage, HTML injection or permission requests', () => {
  const banned = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|readText|clipboardData|clipboard\.read|innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function|requestPermission|getUserMedia|requestFullscreen|beforeunload|pushState|localStorage|document\.cookie|\bdownload=/;
  for (const file of site) assert.doesNotMatch(read(file), banned, file);
});

test('no real company is named on the trap screens', () => {
  for (const file of ['js/trap.js', 'js/levels.js', 'index.html']) {
    assert.doesNotMatch(read(file), /google|cloudflare|microsoft|windows|recaptcha|turnstile|apple|android/i, file);
  }
});

test('every file the site loads is its own, by relative path', () => {
  const html = read('index.html');
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) assert.doesNotMatch(url, /^(?:\/|[a-z]+:)/i, url);
  for (const file of site.filter((f) => f.endsWith('.css'))) {
    for (const [, url] of read(file).matchAll(/url\(([^)]+)\)/g)) assert.match(url, /^\.\.\//);
  }
});

test('the only file ever sent is one plain JPEG picture', () => {
  for (const file of site.filter((f) => f.endsWith('.js') && !/gift|room/.test(f))) assert.doesNotMatch(read(file), /\.download\b|download:/, file);
  assert.match(GIFT_URL, /^img\/[a-z-]+\.jpg$/);
  const bytes = readFileSync(new URL(GIFT_URL, root));
  assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff], 'starts like a JPEG');
  assert.deepEqual([...bytes.subarray(-2)], [0xff, 0xd9], 'and nothing is hidden after its end');
  assert.ok(bytes.length < 500_000);
});

test('the security policy is strict', () => {
  const policy = read('index.html').match(/Content-Security-Policy" content="([^"]+)"/)[1];
  for (const part of ["default-src 'none'", "script-src 'self'", "connect-src 'none'", "form-action 'none'", "base-uri 'none'"]) assert.ok(policy.includes(part), part);
  assert.doesNotMatch(policy, /unsafe|https?:|\*/);
});

test('copying: works, is refused, hangs, throws, or does not exist', async () => {
  const copied = [];
  const good = { writeText: async (text) => { copied.push(text); } };
  assert.equal(await copyDemoText({ clipboard: good, waitMs: 20 }), 'written');
  assert.deepEqual(copied, [DEMO_TEXT]);
  const cases = [
    undefined,
    {},
    { writeText: () => Promise.reject(new Error('denied')) },
    { writeText: () => new Promise(() => {}) },
    { writeText: () => { throw new Error('blocked'); } },
  ];
  for (const clipboard of cases) assert.equal(await copyDemoText({ clipboard, waitMs: 20 }), 'simulated');
});
