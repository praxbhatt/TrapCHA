// Safety rules that must never be broken, checked on the real files.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { copyDemoText } from '../../js/clipboard.js';
import { GIFTS } from '../../js/gift.js';
import { DEMO_TEXT, LESSON } from '../../js/config.js';

const root = new URL('../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const site = ['index.html', ...['js', 'js/parts', 'js/vision', 'css'].flatMap((d) => readdirSync(new URL(d, root)).filter((f) => f.includes('.')).map((f) => `${d}/${f}`))];

test('the copied text is the harmless demo text', () => assert.equal(DEMO_TEXT, 'TRAPPOLA-DEMO-TEXT'));

test('the lesson is word for word', () =>
  assert.equal(LESSON, 'A real CAPTCHA finishes inside the page. If it asks you to paste, run, install or allow something, it is a scam.'));

test('the site has no network calls, clipboard reads, storage, HTML injection or permission requests', () => {
  const banned = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|readText|clipboardData|clipboard\.read|innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function|requestPermission|getUserMedia|requestFullscreen|beforeunload|pushState|localStorage|document\.cookie|\bdownload=/;
  for (const file of site) assert.doesNotMatch(read(file), banned, file);
});

test('no real company is named on the trap screens', () => {
  for (const file of ['js/trap.js', 'js/parts/check.js', 'js/parts/post.js', 'js/parts/queue.js', 'js/parts/activate.js', 'js/parts/prove.js', 'js/parts/site.js', 'js/parts/ai.js', 'js/parts/ais.js', 'js/parts/landing.js', 'js/film.js', 'js/parts/rig.js', 'js/parts/info.js', 'js/levels.js', 'index.html']) {
    // Links to the sources are only shown on the result screen.
    assert.doesNotMatch(read(file).replace(/^\s*href: .*$/gm, ''), /google|cloudflare|microsoft|windows|recaptcha|turnstile|apple|android|whatsapp|telegram|facebook|openai|chatgpt|codex|gemini|grok|deepseek|mistral|copilot|perplexity/i, file);
  }
});

test('what is typed into a field is never read; fields can only be filled by us or emptied', () => {
  const code = site.filter((f) => f.endsWith('.js')).map(read).join('\n');
  const fields = [...code.matchAll(/h\('(?:input|textarea|select)', \{([^}]*)\}/g)].map((m) => m[1]);
  assert.equal(fields.length, 11, 'the simulated Run box, two login fields, the country, the phone number, the email, two codes, the photo field (used twice), an ID number and the question for the AI');
  assert.equal(fields.filter((f) => /readonly: true/.test(f)).length, 1);
  assert.ok(fields.every((f) => !/name:/.test(f)));
  assert.doesNotMatch(code, /\.value\b(?!\s*=[^=])/);
  // The browser may say whether a field fits its pattern, and how long a text is, and nothing more.
  assert.equal([...code.matchAll(/validity|validationMessage/g)].length, [...code.matchAll(/\.validity\.valid\b/g)].length);
  // The country, not the number, is looked up, to know what a number of that country looks like.
  assert.equal([...code.matchAll(/selectedIndex/g)].length, [...code.matchAll(/\bcountry\.selectedIndex\b/g)].length);
  assert.doesNotMatch(code, /FileReader|createObjectURL|arrayBuffer|selectedOptions|FormData|valueAsNumber|h\('form'|addEventListener\('(before)?input'|getSelection/);
});

test('a photo is looked at in one place only, and nothing but one word comes out', () => {
  const holds = (pattern) => site.filter((f) => f.endsWith('.js') && pattern.test(read(f)));
  assert.deepEqual(holds(/\.files\b/), ['js/parts/prove.js'], 'only the student check takes a file');
  assert.deepEqual(holds(/createImageBitmap|getImageData/), ['js/vision/photo.js'], 'only the photo check opens it');
  assert.doesNotMatch(read('js/parts/prove.js'), /file\.name|lastModified|webkitRelativePath/, 'its name and date do not matter');
  for (const file of site.filter((f) => f.startsWith('js/vision/'))) assert.doesNotMatch(read(file), /toDataURL|toBlob|convertToBlob|append\(|replaceChildren|console\./, file);
});

test('every file the site loads is its own, by relative path', () => {
  const html = read('index.html');
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) assert.doesNotMatch(url, /^(?:\/|[a-z]+:)/i, url);
  for (const file of site.filter((f) => f.endsWith('.css'))) {
    for (const [, url] of read(file).matchAll(/url\(([^)]+)\)/g)) assert.match(url, /^\.\.\//);
  }
});

test('the only files ever sent are plain JPEG pictures, and their names end that way', () => {
  for (const file of site.filter((f) => f.endsWith('.js') && !/gift|room/.test(f))) assert.doesNotMatch(read(file), /\.download\b|download:/, file);
  for (const gift of Object.values(GIFTS)) {
    assert.match(gift.url, /^img\/[a-z-]+\.jpg$/);
    assert.match(gift.name, /\.jpg$/);
    const bytes = readFileSync(new URL(gift.url, root));
    assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff], 'starts like a JPEG');
    assert.deepEqual([...bytes.subarray(-2)], [0xff, 0xd9], 'and nothing is hidden after its end');
    assert.ok(bytes.length < 500_000);
  }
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
