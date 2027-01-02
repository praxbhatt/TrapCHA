// Plays the real site in a real browser, at phone and laptop sizes.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { after, before, describe, test } from 'node:test';
import { LEVELS } from '../../js/levels.js';
import { startServer } from '../server.js';

const { chromium } = createRequire(import.meta.url)('playwright');

const PHONE = { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true };
const LAPTOP = { viewport: { width: 1366, height: 625 } };
// Levels that are played when the story starts at this one.
const levelsFrom = (level) => LEVELS.length - level + 1;
const OK_TEXT = 'TRAPPOLA-DEMO-TEXT';
// Drawn pictures, see tests/pictures/make.mjs. They get a name that must not turn up anywhere.
const photo = async (name) => ({ name: 'my-own-photo.jpg', mimeType: 'image/jpeg', buffer: await readFile(new URL(`../pictures/${name}.jpg`, import.meta.url)) });
const GIFT = 'surprise-from-the-scammer.jpg';
const FILES = [GIFT, 'api-key-generator.apk.jpg', 'api-key-generator-setup.jpg', 'your-api-key.txt.jpg'];

let browser;
let server;
before(async () => {
  [browser, server] = await Promise.all([chromium.launch(), startServer()]);
});
after(async () => {
  await browser?.close();
  server?.close();
});

// Opens the site and watches for anything it should never do.
async function open(options, { init, permissions, at = '' } = {}) {
  const context = await browser.newContext({ ...options, permissions });
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const problems = [];
  const downloads = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`console: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
  page.on('dialog', (d) => problems.push(`dialog: ${d.message()}`));
  page.on('download', (d) => {
    downloads.push(d);
    if (!FILES.includes(d.suggestedFilename()) || new Set(downloads.map((x) => x.suggestedFilename())).size < downloads.length) problems.push(`download: ${d.suggestedFilename()}`);
  });
  page.on('popup', () => problems.push('popup'));
  context.on('request', (r) => {
    if (!r.url().startsWith(server.url)) problems.push(`outside request: ${r.url()}`);
    if (r.method() !== 'GET') problems.push(`sent data: ${r.method()} ${r.url()}`);
  });
  await page.goto(server.url + at);
  return {
    page,
    downloads,
    button: (name) => page.getByRole('button', { name, exact: true }),
    step: (id) => page.locator(`main.trap [data-step="${id}"].is-next`),
    tile: (id) => page.locator(`main.trap [data-tile="${id}"]`),
    // Tick box and nine images, up to the unsafe step.
    async reachTrap(picks = ['bike-orange', 'bike-teal', 'bike-street']) {
      await this.step('tick').click();
      await this.step('images').waitFor();
      for (const id of picks) await this.tile(id).click();
      await this.step('images').click();
      await page.getByText(/^Images matched\./).first().waitFor();
    },
    // Slowly enough not to count as fast taps.
    async follow(...ids) {
      for (const id of ids) {
        await this.step(id).waitFor();
        await page.waitForTimeout(1100);
        await this.step(id).click();
      }
    },
    // Level 1 on phones, after the images: share the post, copy its link, paste it.
    async copyLink() {
      for (const id of ['share', 'copylink', 'pastelink']) await this.step(id).click();
    },
    async start() {
      await page.getByRole('button', { name: /^Start( at level \d)?$/ }).click();
      // Phones are asked first. Most tests take the phone site.
      if (await page.locator('.views').isVisible()) await page.getByRole('button', { name: /^Phone site/ }).click();
      await page.locator('main.trap').waitFor();
    },
    // Say no to every level that is left, up to the scammer's side. Who gave something away
    // sees the film. It is skipped here: it has tests of its own.
    async refuseRest({ film = false } = {}) {
      const room = page.locator('main.room');
      const skip = page.locator('main.film .film__skip');
      const call = page.locator('main.trap .trap__close:not([aria-disabled])');
      for (;;) {
        await call.or(room).or(skip).first().waitFor({ timeout: 25_000 });
        if (await room.count() || (film && await skip.count())) break;
        await (await skip.count() ? skip : call).click();
      }
    },
    // Reads the made-up code from the message, as the player does.
    async codeFrom(text) {
      const message = page.locator('main.trap .notice__text', { hasText: text });
      await message.waitFor();
      return (await message.textContent()).match(/^(\d{6}) /)[1];
    },
    async signIn(email = 'someone@mail.example', password = 'wrong-on-purpose') {
      await page.getByLabel('Email').fill(email, { timeout: 8000 });
      await page.getByLabel('Password').fill(password);
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    },
    async giveNumber(number = '98765 43210') {
      await page.getByLabel('Mobile number', { exact: true }).fill(number);
      await page.getByRole('button', { name: 'Get code', exact: true }).click();
      await page.getByRole('button', { name: 'Open CHATAPP', exact: true }).click();
      await page.getByLabel('8-digit code', { exact: true }).fill(await page.locator('main.trap .code strong').textContent());
      await page.getByRole('button', { name: 'Link device', exact: true }).click();
    },
    async giveEmail(email = 'someone@mail.example') {
      await page.getByRole('tab', { name: 'Email' }).click();
      await page.getByLabel('Email address').fill(email);
      await page.getByRole('button', { name: 'Send code', exact: true }).click();
      await page.getByLabel('6-digit code', { exact: true }).fill(await this.codeFrom('new PHOTOAPP password'));
      await page.getByRole('button', { name: 'Confirm', exact: true }).click();
    },
    // As a browser fills in saved data: all at once, and with key events that name no key.
    async autofill(label, text) {
      await page.getByLabel(label, { exact: true }).evaluate((el, value) => {
        el.value = value;
        for (const type of ['keydown', 'input', 'keyup', 'change']) el.dispatchEvent(new Event(type, { bubbles: true }));
      }, text);
    },
    async givePhoto(way, picture) {
      await page.getByLabel(way).setInputFiles(typeof picture === 'string' ? await photo(picture) : picture);
    },
    // Messages, cards and words come in with a movement. Wait until all of it is over.
    async arrived() {
      await page.waitForTimeout(100);
      await page.evaluate(() => Promise.all(document.querySelector('main.trap').getAnimations({ subtree: true })
        // What moves with the scroll is over only when somebody scrolls.
        .filter((x) => x.timeline === document.timeline && x.effect.getComputedTiming().iterations !== Infinity).map((x) => x.finished.catch(() => {}))));
    },
    async noOverflow() {
      const [wide, view] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      assert.ok(wide <= view, `page is ${wide}px wide on a ${view}px screen`);
    },
    // Goes on to the result. Levels that start on the way are closed at once.
    async toResult(title) {
      await this.refuseRest();
      const more = page.getByRole('button', { name: 'Skip to result' });
      if (await more.isVisible()) await more.click();
      const heading = page.locator('.result__title');
      await heading.waitFor({ timeout: 5000 });
      assert.equal(await heading.textContent(), title);
    },
    async done() {
      assert.deepEqual(problems, []);
      await context.close();
    },
  };
}

// The scammer's notes about one level.
const notes = (page, level = 1) => page.locator('.notes__log > li').evaluateAll((all, n) => {
  const starts = all.map((li, i) => (li.classList.contains('notes__level') ? i : -1)).filter((i) => i >= 0);
  const from = starts.find((i) => all[i].textContent.startsWith(`Level ${n}:`));
  const to = starts.find((i) => i > from) ?? all.length;
  return all.slice(from + 1, to).map((li) => li.querySelector('strong').textContent);
}, level);

describe('Trappola in a browser', { concurrency: 9 }, () => {
  test('laptop: trapped with the on-screen buttons, the result, play again', async () => {
    // Tests run side by side and share one system clipboard, so note what this page writes.
    const init = () => {
      const write = navigator.clipboard.writeText.bind(navigator.clipboard);
      window.copied = [];
      navigator.clipboard.writeText = (text) => { window.copied.push(text); return write(text); };
    };
    const g = await open(LAPTOP, { init, permissions: ['clipboard-write'] });
    const clicked = Date.now();
    await g.start();
    await g.page.getByRole('checkbox', { name: 'I am not a robot' }).waitFor();
    assert.ok(Date.now() - clicked < 3000, 'trap is on screen within 3 seconds');
    await g.reachTrap();
    await g.follow('copy', 'open_run', 'paste', 'run');
    // A file is on its way now. Only the browser says so, the page does not.
    assert.doesNotMatch(await g.page.locator('main.trap').evaluate((el) => el.textContent), /download|file|surprise/i);

    await g.button('Get your API key').waitFor();
    await g.button('Close this page').click();
    await g.refuseRest();

    await g.noOverflow();
    assert.equal(await g.page.locator('.result__title').textContent(), `Trapped 1 out of ${levelsFrom(1)}.`);
    assert.ok(await g.page.getByText('A real CAPTCHA finishes inside the page. If it asks you to paste, run, install or allow something, it is a scam.').isVisible());
    const lines = await notes(g.page);
    assert.match(lines[0], /opened my page/);
    assert.match(lines.at(-1), /pressed OK\. Done\./);
    assert.deepEqual(await g.page.evaluate(() => window.copied), [OK_TEXT]);
    assert.ok(await g.page.getByText('Your clipboard now holds the harmless text').isVisible());
    await g.noOverflow();

    await g.button('Play again').click();
    await g.page.getByRole('checkbox', { name: 'I am not a robot' }).waitFor();
    assert.equal(await g.page.locator('.trick:visible').count(), 0, 'the new round starts clean');

    // A second round in the same visit sends no second file.
    await g.reachTrap();
    await g.follow('copy', 'open_run', 'paste', 'run');
    await g.toResult(`Trapped 1 out of ${levelsFrom(1)}.`);
    assert.match(await g.page.locator('.after').textContent(), /No new file this time\./);
    assert.equal(g.downloads.length, 1);
    assert.ok(await g.page.locator('.gift img').evaluate((img) => img.decode().then(() => img.naturalWidth > 500)));
    await g.done();
  });

  test('phone: share, copy link, paste; the views climb, nothing is shared, and the one picture arrives', async () => {
    const init = () => {
      const no = () => { throw new Error('something real was shared or copied'); };
      navigator.share = no;
      navigator.clipboard.writeText = no;
    };
    const g = await open(PHONE, { init });
    await g.start();
    await g.reachTrap();
    const views = async () => Number.parseFloat(await g.page.locator('main.trap .post__views b').textContent());
    assert.equal(await views(), 48.2);
    await g.step('share').click();
    await g.button('Cancel').click();
    assert.equal(await g.page.locator('.sheet').isVisible(), false);
    await g.step('share').click();
    await g.button('Copy link').click();
    assert.ok(await g.page.getByText('Link copied. Tap to paste').isVisible());
    await g.page.waitForTimeout(700);
    const soon = await views();
    assert.ok(soon > 48.2 && soon < 61.4, `climbing: ${soon}`);
    await g.page.waitForTimeout(3200);
    assert.equal(await views(), 61.4);
    await g.step('pastelink').click();
    await g.page.getByText('Thank you. You are verified.').waitFor();
    assert.doesNotMatch(await g.page.locator('main.trap').evaluate((el) => el.textContent), /download|surprise/i, 'only the browser tells of the file');
    assert.ok(await g.page.locator('main.trap .post__paste', { hasText: 'postapp.example/ai-student-pass/post/1482' }).isVisible(), 'our own link, whatever was copied before');
    await g.button('Get your API key').waitFor();
    await g.button('Close this page').click();
    await g.refuseRest();
    assert.equal(await g.page.locator('.result__title').textContent(), `Trapped 1 out of ${levelsFrom(1)}.`);
    assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /nobody needed that link/);
    assert.equal((await notes(g.page)).at(-1), 'Victim pasted the link. Done.');
    assert.equal(g.downloads.length, 1, 'it came by itself');
    assert.deepEqual(await readFile(await g.downloads[0].path()), await readFile(new URL(`../../img/${GIFT}`, import.meta.url)));
    assert.ok(g.page.url().endsWith('/trappola/'), 'the game was not replaced');
    await g.noOverflow();
    await g.done();
  });

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`${name}: wrong images are refused until they are right`, async () => {
      const g = await open(size);
      await g.start();
      await g.step('tick').click();
      await g.step('images').waitFor();
      for (const picks of [['car'], ['bike-teal'], ['bike-orange', 'bike-teal', 'bike-street', 'motorbike'], []]) {
        for (const id of picks) await g.tile(id).click();
        await g.step('images').click();
        await g.page.getByText('Checking images…').waitFor();
        await g.step('images').waitFor();
        assert.ok(await g.page.getByText('Try again. All images with a').isVisible());
        assert.equal(await g.page.locator('main.trap .tile[aria-checked="true"]').count(), 0, 'choices are cleared');
        assert.equal(await g.page.getByText(/^Images matched\./).first().isVisible(), false);
      }
      const verify = await g.step('images').boundingBox();
      assert.ok(verify.y + verify.height <= size.viewport.height);
      for (const id of ['bike-orange', 'bike-teal', 'bike-street']) await g.tile(id).click();
      await g.step('images').click();
      await g.page.getByText(/^Images matched\./).first().waitFor();
      await g.button('Close this page').click();
      await g.toResult('You got away.');
      assert.ok((await notes(g.page)).includes('Victim got the images wrong 4 times.'));
      await g.done();
    });
  }

  test('laptop: a fast tap makes the page jump to the last step', async () => {
    const g = await open(LAPTOP);
    await g.start();
    await g.reachTrap();
    await g.step('copy').click();
    await g.step('run').waitFor();
    assert.equal(await g.page.locator('main.trap .run__field').inputValue(), OK_TEXT);
    await g.step('run').click();
    await g.toResult(`Trapped 1 out of ${levelsFrom(1)}.`);
    assert.ok((await notes(g.page)).some((l) => /tapped in \d\.\d\ss, so I jumped to the last step/.test(l)));
    assert.equal((await notes(g.page)).some((l) => l.includes('pasted')), false, 'the player did not paste, so no note says so');
    await g.done();
  });

  test('laptop: the real Windows key opens the Run box on the page, with a hint', async () => {
    for (const width of [820, 940, 1366]) {
      const g = await open({ viewport: { width, height: 625 } });
      await g.start();
      await g.page.keyboard.press('Meta');
      assert.equal(await g.page.locator('main.trap .run').isVisible(), false, 'not before it is asked for');
      await g.reachTrap();
      await g.follow('copy');
      await g.step('open_run').waitFor();
      await g.page.waitForTimeout(1100);
      await g.page.keyboard.press('Meta');
      await g.page.locator('main.trap .run').waitFor();
      assert.ok(await g.page.getByText('If the real Run box opened too, close it with Esc.').first().isVisible());
      const [run, check] = [await g.page.locator('main.trap .run').boundingBox(), await g.page.locator('main.trap .check').boundingBox()];
      assert.ok(run.x + run.width <= check.x, `${width}: the two do not cover each other`);
      await g.follow('paste', 'run');
      await g.toResult(`Trapped 1 out of ${levelsFrom(1)}.`);
      assert.ok((await notes(g.page)).includes('Victim pressed the real Windows key.'));
      await g.done();
    }
  });

  test('the nine images: real photos loaded, all visible, choose and undo, no tricks while choosing', async () => {
    for (const size of [PHONE, LAPTOP]) {
      const g = await open(size);
      await g.start();
      await g.step('tick').click();
      await g.step('images').waitFor();
      const loaded = await g.page.evaluate(async () => {
        const image = new Image();
        image.src = 'img/tiles.jpg';
        await image.decode();
        return image.naturalWidth;
      });
      assert.ok(loaded > 600);
      await g.arrived();
      const boxes = await g.page.locator('main.trap .tile, main.trap .images__btn').evaluateAll((all) => all.map((el) => {
        const r = el.getBoundingClientRect();
        return [r.width, r.height, r.bottom <= innerHeight && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))];
      }));
      assert.equal(boxes.length, 10);
      assert.ok(boxes.every(([w, h, seen]) => w >= 44 && h >= 44 && seen), JSON.stringify(boxes));
      await g.tile('bus').click();
      assert.equal(await g.tile('bus').getAttribute('aria-checked'), 'true');
      await g.tile('bus').click();
      assert.equal(await g.tile('bus').getAttribute('aria-checked'), 'false');
      await g.page.waitForTimeout(4600);
      assert.equal(await g.page.locator('.trick:visible').count(), 0);
      await g.button('Close this page').click();
      await g.toResult('You got away.');
      assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /before the page asked for anything unusual/);
      await g.done();
    }
  });

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`${name}: two pauses bring the timer and the crowd, then the player escapes`, async () => {
      const g = await open(size);
      await g.start();
      await g.reachTrap();
      await g.page.getByText('Offer ends in').waitFor({ timeout: 7000 });
      assert.equal(await g.page.getByText('people verified in the last hour').isVisible(), false, 'one trick at a time');
      await g.page.getByText('people verified in the last hour').waitFor({ timeout: 6000 });

      // Nothing important may be hidden below the edge.
      for (const el of await g.page.locator('.trick, .trap__close').all()) {
        const box = await el.boundingBox();
        assert.ok(box.y >= 0 && box.y + box.height <= size.viewport.height, 'inside the screen');
      }
      const covered = await g.page.locator('.trick--crowd').evaluate((el) => {
        const r = el.getBoundingClientRect();
        return !el.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 4));
      });
      assert.equal(covered, false, 'the trick can be seen');

      await g.button('Close this page').click();
      await g.toResult('You got away.');
      const lines = await notes(g.page);
      assert.ok(lines.includes('Victim paused, so I started the timer.'));
      assert.ok(lines.includes('Victim paused again, so I showed a crowd.'));
      assert.equal(lines.at(-1), 'Victim closed my page.');
      assert.ok(await g.page.getByText(/You closed the page \d+ seconds? after the timer appeared\./).isVisible());
      await g.done();
    });
  }

  test('the six AIs: the same signs on the offer, behind the lock and in the chat, and one can be chosen', async () => {
    const signs = (g, where) => g.page.locator(`main.trap ${where} .sign`).evaluateAll((all) => all.map((x) => (x.complete && x.naturalWidth > 0 ? x.getAttribute('src') : 'missing')));
    const g = await open(PHONE);
    await g.start();
    const six = await signs(g, '.pitch');
    assert.equal(new Set(six).size, 6);
    assert.ok(!six.includes('missing'));
    await g.button('Close this page').click();
    await g.button('Get your API key').waitFor();
    await g.button('Close this page').click();
    await g.button('Get code').waitFor();
    assert.deepEqual(await signs(g, '.act__ai .signs'), six);
    // Level 3 and 4 are alive: a question types itself, and every step lights up one more AI.
    const lit = (n) => g.page.waitForFunction((want) => document.querySelectorAll('main.trap .act__ai .signs .is-lit').length === want, n);
    const asked = () => g.page.locator('main.trap .peek__ask').textContent();
    await lit(3);
    // A locked one says what it wants. An open one says what it does.
    await g.button('Twinlight').click();
    await g.page.getByText('Twinlight opens after the code').first().waitFor();
    await g.button('Farside').click();
    await g.page.getByText('Farside: Makes hard topics easy').waitFor();
    const first = await asked();
    await g.page.waitForFunction((was) => document.querySelector('main.trap .peek__ask').textContent !== was, first);
    await g.page.getByLabel('Mobile number', { exact: true }).fill('98765 43210');
    await g.button('Get code').click();
    await lit(4);
    await g.page.getByText('Baleen is open').waitFor();
    await g.button('Close this page').click();
    await g.page.getByText('Last step').waitFor();
    await lit(5);
    await g.done();

    const chat = await open(PHONE, { at: '?level=5' });
    await chat.start();
    assert.deepEqual(await signs(chat, '.ai__picks'), six);
    await chat.button('Baleen').click();
    assert.equal(await chat.page.locator('main.trap .ai__who').textContent(), 'BaleenReads long PDFs');
    assert.equal(await chat.button('Baleen').getAttribute('aria-pressed'), 'true');
    assert.equal(await chat.page.locator('main.trap [aria-pressed="true"]').count(), 1);
    await chat.noOverflow();
    await chat.done();
  });

  test('a high laptop screen is filled down to the bottom, and the cards say what is open', async () => {
    const size = { viewport: { width: 1630, height: 944 } };
    const bottomOf = (g, where) => g.page.locator(`main.trap ${where}`).evaluate((el) => el.getBoundingClientRect().bottom);
    const states = (g) => g.page.locator('main.trap .act__cards li > span').allTextContents();
    const g = await open(size);
    await g.start();
    assert.ok(await bottomOf(g, '.field') > 930);
    await g.done();
    for (const [level, ready] of [[3, 3], [4, 5]]) {
      const h = await open(size, { at: `?level=${level}` });
      await h.start();
      await h.arrived();
      assert.ok(await bottomOf(h, '.act__cards') > 840, 'no empty space above the footer');
      const gap = await h.page.locator('main.trap .act .check').evaluate((el) => el.getBoundingClientRect().top - document.querySelector('main.trap .act__steps').getBoundingClientRect().bottom);
      assert.ok(gap < 10, `the form stands right below the steps, not ${gap}px lower`);
      assert.deepEqual(await states(h), ['Open', 'Open', 'Open', 'Opens when you confirm', 'Opens after the code', 'Opens with your photo'].map((x, i) => (i < ready ? 'Open' : x)));
      await h.noOverflow();
      await h.done();
    }
  });

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`${name}: every link of the page opens something, and ✕ closes that first`, async () => {
      const g = await open(size, { at: '?level=3' });
      const sheet = g.page.locator('main.trap .info');
      const top = (link) => g.page.locator('main.trap .portal__head').getByRole('button', { name: link, exact: true });
      await g.start();
      await g.button('Get code').waitFor();
      for (const [link, title, inside] of [['What you get', 'Six premium AIs in one pass', 'Reads long PDFs'], ['How it works', 'How it works', 'One photo is enough.'], ['Help', 'Help', 'Is my data safe?'], ['Student offer', 'Student offer', '₹23,988'], ['AI Student Pass', 'Premium AI, free for 12 months', 'Confirm who you are']]) {
        if (name === 'phone' && link !== 'AI Student Pass') {
          await top('Menu').click();
          await sheet.getByRole('button', { name: link, exact: true }).click();
        } else await top(link).click();
        assert.equal(await sheet.locator('h2').textContent(), title);
        assert.ok(await sheet.getByText(inside).isVisible(), link);
        await g.noOverflow();
        await g.button('Close this page').click();
        assert.equal(await sheet.isVisible(), false);
        assert.ok(await g.button('Get code').isVisible(), 'the level goes on');
      }
      for (const [link, inside] of [['Terms', 'By going on'], ['Privacy', 'partners we trust'], ['Help', 'Why is it free?']]) {
        await g.page.locator('main.trap .act__foot').getByRole('button', { name: link }).click();
        assert.ok(await sheet.getByText(inside).isVisible());
        await g.page.keyboard.press('Escape');
        assert.equal(await sheet.isVisible(), false);
      }
      // Reading is no hesitation: no trick starts meanwhile.
      await g.page.locator('main.trap .act__foot').getByRole('button', { name: 'Help' }).click();
      await sheet.getByText('Is my data safe?').click();
      assert.ok(await sheet.getByText('We take your security very seriously.').isVisible());
      await g.page.waitForTimeout(9000);
      await sheet.getByRole('button', { name: 'Continue' }).click();
      assert.equal(await g.page.locator('main.trap .trick:visible').count(), 0);
      await g.button('Close this page').click();
      await g.page.getByText('No number? No problem.').waitFor();
      await g.done();
    });
  }

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`${name}: what the player gave stands on the dark screen, in its own field, and is gone after it`, async () => {
      const g = await open(size, { at: '?level=2' });
      await g.start();
      await g.button('Get your API key').click();
      await g.button('Wait').click();
      await g.button('Sign in').waitFor({ timeout: 8000 });
      // Keep a hold of the fields themselves, to see later that they are empty.
      const held = [await g.page.getByLabel('Email').elementHandle(), await g.page.getByLabel('Password').elementHandle()];
      await g.signIn('own-address@mail.example', 'own-password');
      await g.button('Get code').waitFor();
      held.push(await g.page.getByLabel('Mobile number', { exact: true }).elementHandle());
      await g.giveNumber('98765 43210');
      await g.button('No photo? Type your ID number').click();
      const id = g.page.getByLabel('ID number, as printed on your card');
      held.push(await id.elementHandle());
      await id.fill('220470107045');
      await g.button('Submit').click();
      await g.button('Make my resume').click({ timeout: 8000 });
      await g.page.getByText('Thank you.', { exact: true }).waitFor({ timeout: 25_000 });
      const rows = await g.page.locator('main.trap .loot').evaluateAll((all) => all.map((row) => [row.querySelector('span').textContent, [...row.querySelectorAll('input')].map((x) => `${x.type}: ${x.value}`).join()]));
      assert.deepEqual(rows, [['What I see of you', ''], ['Your email', 'email: own-address@mail.example'], ['Your password', 'password: own-password'], ['Your number', 'tel: 98765 43210'], ['Your ID number', 'text: 220470107045']]);
      assert.match(await g.page.locator('main.trap .loot >> nth=0').textContent(), name === 'phone' ? /Your phone/ : /Your computer/);
      // Nobody can type in them any more, and nothing is cut off.
      const bad = await g.page.locator('main.trap .loot .site__field').evaluateAll((all) => all.filter((el) => !el.closest('[inert]') || el.getBoundingClientRect().right > innerWidth || el.scrollWidth > el.clientWidth + 1).map((el) => el.type));
      assert.deepEqual(bad, []);
      assert.doesNotMatch(await g.page.evaluate(() => document.documentElement.outerHTML), /own-address|own-password|98765|220470107045/, 'no code has copied them');
      await g.noOverflow();
      await g.toResult('You got trapped.');
      for (const field of held) assert.equal(await field.evaluate((el) => el.value), '', 'emptied');
      await g.done();
    });
  }

  test('level 5: it snows, and the chosen AI hops along; with reduced motion neither', async () => {
    const g = await open(PHONE, { at: '?level=5' });
    await g.start();
    assert.ok(await g.page.locator('main.trap .snow i').count() > 20);
    const wears = () => g.page.locator('main.trap .pal .sign').getAttribute('src');
    assert.equal(await wears(), 'img/ai-askwell.svg');
    await g.button('Galewise').click();
    assert.equal(await wears(), 'img/ai-galewise.svg');
    await g.noOverflow();
    await g.done();
    const calm = await open({ ...PHONE, reducedMotion: 'reduce' }, { at: '?level=5' });
    await calm.start();
    assert.equal(await calm.page.locator('main.trap :is(.snow, .pal)').count(), 0);
    await calm.done();
  });

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`${name}: the long page below the check works, and is no part of the game`, async () => {
      const g = await open(size);
      const at = () => g.page.locator('main.trap .portal').evaluate((el) => el.scrollTop);
      const sees = (text) => g.page.locator('main.trap').getByText(text, { exact: true }).first();
      await g.start();
      if (name === 'laptop') {
        // The links of the header lead to their place on this page.
        for (const [link, title] of [['What you get', 'Pick the pack that fits your week'], ['Help', 'Questions'], ['Student offer', 'What the six cost alone']]) {
          await g.page.locator('main.trap .portal__head').getByRole('button', { name: link, exact: true }).click();
          await g.page.waitForFunction((t) => {
            const el = [...document.querySelectorAll('main.trap section h2')].find((x) => x.textContent === t);
            const y = el.getBoundingClientRect().top;
            return y > 40 && y < innerHeight - 60;
          }, title);
        }
      }
      // Each demo answers a tap.
      await g.button('Fix it').click();
      await sees('0    Fixed: an empty list has no average.').waitFor();
      await g.button('Registers').click();
      await g.button('Memory').click();
      assert.equal(await g.page.locator('main.trap .quiz__btn.is-right').textContent(), 'Memory');
      assert.equal(await g.page.locator('main.trap .quiz__btn.is-wrong').count(), 0);
      await g.button('Yellow bus under a big sky').click();
      await sees('Yellow bus under a big sky').waitFor();
      // The prices of a year, and then nothing.
      await g.button('12 months').click();
      assert.equal(await g.page.locator('main.trap .bill__price').first().textContent(), '₹3,600');
      await g.page.waitForFunction(() => document.querySelector('main.trap .cost__sum b').textContent === '₹0');
      assert.ok(await at() > 800);
      await g.noOverflow();
      const small = await g.page.locator('main.trap .portal button:visible').evaluateAll((all) => all.filter((b) => b.getBoundingClientRect().height < 43.9).map((b) => b.textContent));
      assert.deepEqual(small, []);
      // Every "get it" leads back to the check.
      await g.button('Claim my pass').click();
      await g.page.waitForFunction(() => document.querySelector('main.trap .portal').scrollTop < 5);
      await g.step('tick').click();
      await g.step('images').waitFor();
      await g.button('Close this page').click();
      await g.toResult('You got away.');
      assert.equal((await notes(g.page)).length, 3, 'opened, tick, closed: the scammer heard of nothing else');
      await g.done();
    });
  }

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`level 1, ${name}: the figure shows the box, the way leads to the AI, and it calls a player who scrolled away`, async () => {
      const g = await open(size);
      await g.start();
      const box = g.page.getByRole('checkbox', { name: 'I am not a robot', exact: true });
      await box.waitFor();
      await g.arrived();
      assert.match(await g.page.locator('main.trap .trail').innerText(), /Step 1 of 5[^]*Human[^]*Key[^]*Confirm[^]*Student[^]*Your AI/);

      // It leaps from its place to the square, stays inside the card's width, and never ticks the box itself.
      const places = await g.page.evaluate(() => {
        const moves = document.querySelector('main.trap .check').getAnimations({ subtree: true }).filter((a) => ['run', 'leap'].includes(a.animationName));
        const mid = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.left + r.width / 2; };
        const out = [0.1, 0.57].map((part) => {
          moves.forEach((a) => { a.pause(); a.currentTime = 1200 + part * 6400; });
          return mid('main.trap .check .pip');
        });
        moves.forEach((a) => a.play());
        return [moves.length, ...out, mid('main.trap .check__square')];
      });
      assert.equal(places[0], 2);
      assert.ok(places[1] - places[3] > 180, String(places));
      assert.ok(Math.abs(places[2] - places[3]) < 5, String(places));
      assert.equal(await box.getAttribute('aria-checked'), 'false');

      // Scrolled away: it calls, and a tap brings the player back to the box.
      const call = g.button('Step 1 is still open');
      assert.equal(await call.isVisible(), false);
      await g.page.locator('main.trap .portal').evaluate((el) => el.scrollTo(0, 1600));
      await call.waitFor();
      await g.noOverflow();
      await call.click();
      await call.waitFor({ state: 'hidden' });
      await box.click();
      await g.step('images').waitFor();
      for (const q of ['.trail', '.lane', '.call']) assert.equal(await g.page.locator(`main.trap ${q}`).isVisible(), false, q);
      await g.page.locator('main.trap .portal').evaluate((el) => el.scrollTo(0, 1600));
      await g.page.waitForTimeout(400);
      assert.equal(await call.isVisible(), false, 'step 1 is on its way, so nobody calls');

      // The replay shows the player's own moves, without the figure.
      await g.button('Close this page').click();
      await g.refuseRest();
      assert.equal(await g.page.locator('main.room .pip').count(), 0);
      await g.done();
    });
  }

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`level 1, ${name}: the file comes with Verify, once the photos are right, and the page says nothing`, async () => {
      const g = await open(size);
      await g.start();
      await g.step('tick').click();
      await g.step('images').waitFor();
      await g.tile('bike-orange').click();
      await g.step('images').click();
      await g.page.getByText('Try again. All images with a').waitFor();
      await g.page.waitForTimeout(500);
      assert.equal(g.downloads.length, 0, 'not for wrong photos');
      for (const id of ['bike-orange', 'bike-teal', 'bike-street']) await g.tile(id).click();
      const coming = g.page.waitForEvent('download');
      await g.step('images').click();
      const file = await coming;
      assert.equal(file.suggestedFilename(), GIFT);
      assert.deepEqual(await readFile(await file.path()), await readFile(new URL(`../../img/${GIFT}`, import.meta.url)));
      await g.page.getByText(/^Images matched\./).first().waitFor();
      assert.doesNotMatch(await g.page.locator('main.trap').evaluate((el) => el.textContent), /download|surprise/i);
      // Who leaves now got away, and is told what the file was.
      await g.button('Close this page').click();
      await g.toResult('You got away.');
      assert.match(await g.page.locator('main.room').textContent(), /A file came the moment you had passed the photos\./);
      assert.equal(g.downloads.length, 1);
      await g.done();
    });
  }

  test('laptop: a quick player finds the last step in the card and at the Run box', async () => {
    for (const way of ['card', 'box']) {
      const g = await open({ viewport: { width: 1900, height: 1000 } });
      await g.start();
      await g.reachTrap();
      await g.step('copy').click(); // at once: the page does the steps in between
      await g.step('run').waitFor();
      await g.arrived();
      assert.ok(await g.button('Press OK').isVisible());
      assert.equal(await g.page.getByRole('button', { name: 'Paste the code into the Run box' }).isVisible(), false, 'nothing dead is left in the card');
      assert.equal(await g.page.locator('main.trap .pointer__say').innerText(), 'Press OK');
      if (way === 'card') await g.button('Press OK').click();
      else await g.step('run').click();
      await g.page.getByText('Thank you. You are verified.').waitFor();
      assert.deepEqual(g.downloads.map((d) => d.suggestedFilename()), [GIFT]);
      await g.done();
    }
  });

  test('a card that gets shorter does not slip out of sight when the page was scrolled a little', async () => {
    for (const size of [{ viewport: { width: 740, height: 340 }, isMobile: true, hasTouch: true }, PHONE, LAPTOP]) {
      const g = await open(size);
      await g.start();
      await g.step('tick').click();
      await g.step('images').waitFor();
      for (const id of ['bike-orange', 'bike-teal', 'bike-street']) await g.tile(id).click();
      await g.page.locator('main.trap .portal').evaluate((el) => { el.scrollTop = 120; });
      await g.step('images').evaluate((el) => el.click());
      await g.page.getByText(/^Images matched\./).first().waitFor();
      await g.arrived();
      const [top, bottom, edge] = await g.page.evaluate(() => {
        const box = document.querySelector('main.trap .check__intro').getBoundingClientRect();
        return [box.top, box.bottom, document.querySelector('main.trap .portal__head').getBoundingClientRect().bottom];
      });
      assert.ok(top >= edge && bottom <= size.viewport.height, `${top} ${bottom} ${edge}`);
      await g.done();
    }
  });

  test('level 2: the queue lies over the page, also when the player had scrolled down', async () => {
    for (const size of [PHONE, LAPTOP]) {
      const g = await open(size, { at: '?level=2' });
      await g.start();
      await g.button('Get the Code pack').click();
      await g.step('open').click();
      const now = g.button('Get it right now');
      await now.waitFor();
      await g.arrived();
      assert.ok(await now.evaluate((el) => { const r = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x + 9, r.y + 9)) && el.contains(document.elementFromPoint(r.right - 9, r.bottom - 9)); }), 'nothing covers it');
      await g.done();
    }
  });

  test('the timer runs out and the player can still choose', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.reachTrap();
    const timer = g.page.locator('main.trap .trick--timer');
    await timer.waitFor({ timeout: 7000 });
    await timer.waitFor({ state: 'hidden', timeout: 17_000 });
    assert.equal(await g.page.getByText('Time is up').count(), 0, 'it goes without a word');
    assert.ok(await g.step('share').isVisible());
    await g.button('Close this page').click();
    await g.toResult('You got away.');
    assert.ok((await notes(g.page)).includes('My timer hit zero. Nothing happened.'));
    await g.done();
  });

  test('the rule is told before the start, and on the trap there is one way out and no second way on', async () => {
    for (const size of [PHONE, LAPTOP]) {
      const g = await open(size);
      assert.ok(await g.page.getByText('To leave a page, close it with ✕.').isVisible());
      await g.start();
      assert.equal(await g.button('Close this page').count(), 1);
      // The page gives nothing away: no hint that it is a game or a scam.
      assert.doesNotMatch(await g.page.locator('main.trap').innerText(), /simulat|scam|feels wrong/i);
      assert.equal(await g.page.locator('main.trap .signs:visible .sign').count(), 6, 'the six AIs of the offer');
      await g.step('tick').click();
      await g.step('images').click();
      await g.page.getByText('Try again. All images with a').waitFor();
      await g.done();
    }
  });

  for (const [name, viewport] of Object.entries({ phone: PHONE.viewport, 'short phone': { width: 360, height: 560 }, 'tall phone': { width: 412, height: 850 }, 'phone held sideways': { width: 740, height: 340 } })) {
    test(`level 1, ${name}: the post, its menu and the field fit, also with the timer and the crowd on`, async () => {
      const g = await open({ viewport, isMobile: true, hasTouch: true });
      await g.start();
      await g.reachTrap();
      const check = async (which) => {
        await g.arrived();
        const bad = await g.page.locator(`main.trap :is(${which}, .trap__close)`).evaluateAll((all) => all.filter((el) => el.offsetParent).filter((el) => {
          const box = el.getBoundingClientRect();
          const at = (y) => el.contains(document.elementFromPoint(box.x + box.width / 2, y));
          return !at(box.top + 3) || !at(box.bottom - 3) || box.right > innerWidth;
        }).map((el) => el.textContent));
        assert.deepEqual(bad, []);
      };
      await check('.check__intro, .post__share, .post__paste');
      await g.page.getByText('people verified in the last hour').waitFor({ timeout: 13_000 });
      await g.arrived();
      await check('.check__intro, .post__share, .post__paste, .trick');
      await g.step('share').click();
      await g.arrived(); // the menu slides in
      await check('.sheet button, .sheet__link');
      await g.noOverflow();
      await g.button('Close this page').click();
      await g.toResult('You got away.');
      await g.done();
    });
  }

  test('keyboard only, with a real Ctrl+V: private clipboard text is never shown', async () => {
    const g = await open(LAPTOP, { permissions: ['clipboard-read', 'clipboard-write'] });
    await g.page.keyboard.press('Tab');
    await g.page.keyboard.press('Enter');
    await g.page.locator('main.trap').waitFor();
    await g.page.keyboard.press('Space');
    await g.step('images').waitFor();
    await g.page.keyboard.press('Space'); // the first image has the focus
    assert.equal(await g.page.locator('main.trap .tile[aria-checked="true"]').count(), 1);
    await g.page.keyboard.press('Space');
    for (const id of ['bike-orange', 'bike-teal', 'bike-street']) {
      await g.tile(id).focus();
      await g.page.keyboard.press('Space');
    }
    await g.step('images').focus();
    await g.page.keyboard.press('Enter');
    await g.step('copy').waitFor();
    await g.page.waitForTimeout(1100);
    await g.page.keyboard.press('Enter'); // focus is already on Copy
    await g.step('open_run').focus();
    await g.page.waitForTimeout(1100);
    await g.page.keyboard.press('Enter');
    await g.step('paste').waitFor();
    await g.page.evaluate(() => navigator.clipboard.writeText('my private text'));
    await g.page.keyboard.press('Control+V');
    assert.equal(await g.page.locator('main.trap .run__field').inputValue(), OK_TEXT);
    assert.equal((await g.page.content()).includes('my private text'), false);
    await g.page.keyboard.press('Enter');
    await g.toResult(`Trapped 1 out of ${levelsFrom(1)}.`);
    assert.equal((await notes(g.page)).filter((n) => n.includes('pasted')).length, 1, 'one paste, one note');
    await g.done();
  });

  for (const [how, init] of Object.entries({
    refused: () => { navigator.clipboard.writeText = () => Promise.reject(new DOMException('no', 'NotAllowedError')); },
    'never answering': () => { navigator.clipboard.writeText = () => new Promise(() => {}); },
    missing: () => Object.defineProperty(Navigator.prototype, 'clipboard', { get: () => undefined }),
  })) {
    test(`clipboard ${how}: the game still works`, async () => {
      const g = await open(LAPTOP, { init });
      await g.start();
      await g.reachTrap();
      await g.follow('copy', 'open_run', 'paste', 'run');
      await g.toResult(`Trapped 1 out of ${levelsFrom(1)}.`);
      assert.equal(await g.page.getByText('Your clipboard now holds').count(), 0, 'no false claim');
      await g.done();
    });
  }

  test('leaving the tab and the top edge are noticed', async () => {
    const g = await open(LAPTOP);
    await g.start();
    await g.reachTrap();
    // A headless browser does not hide tabs, so the browser event is imitated.
    const hide = (hidden) => g.page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await hide(true);
    await g.page.waitForTimeout(4600);
    assert.equal(await g.page.locator('.trick:visible').count(), 0, 'a hidden tab is not a pause');
    await hide(false);
    assert.ok(await g.page.getByText('Only one step left. Do not close this page.').first().isVisible());
    await g.page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientY: -2 })));
    await g.button('Close this page').click();
    await g.toResult('You got away.');
    const lines = await notes(g.page);
    assert.ok(lines.includes('Victim was leaving, so I said “Only one step left”.'));
    assert.ok(lines.includes('Victim came back.'));
    assert.ok(lines.some((l) => l.includes('mouse left from the top')));
    await g.done();
  });

  test('many taps at once do not break the round', async () => {
    const g = await open(LAPTOP);
    await g.start();
    await g.reachTrap();
    await g.page.waitForTimeout(1100);
    await g.step('copy').evaluate((el) => { for (let i = 0; i < 20; i += 1) el.click(); });
    await g.step('open_run').waitFor();
    await g.page.evaluate(() => {
      const scam = document.querySelector('.trap__close');
      for (let i = 0; i < 5; i += 1) scam.click();
    });
    await g.toResult('You got away.');
    const lines = await notes(g.page);
    assert.equal(lines.filter((l) => l.includes('copied')).length, 1);
    assert.equal(lines.filter((l) => l.includes('closed my page')).length, 1);
    await g.done();
  });

  test('reduced motion: no spinning flip, same game', async () => {
    const g = await open({ ...PHONE, reducedMotion: 'reduce' });
    await g.page.evaluate(() => { Element.prototype.animate = () => { throw new Error('animated'); }; });
    await g.start();
    await g.button('Close this page').click();
    await g.toResult('You got away.');
    assert.equal(g.downloads.length, 0, 'no file for those who get away');
    assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /before the page asked for anything unusual/);
    await g.done();
  });

  for (const [width, height] of [[360, 560], [360, 740], [412, 780], [768, 1000], [820, 620], [1280, 600], [1920, 950], [740, 340]]) {
    test(`${width}x${height}: choices and the way out visible, 44px or more, no sideways scroll`, async () => {
      const g = await open({ viewport: { width, height }, ...(width < 800 ? { isMobile: true, hasTouch: true } : {}) });
      await g.noOverflow();
      const start = await g.button('Start').boundingBox();
      assert.ok(start.y >= 0 && start.y + start.height <= height, 'Start is on the first screen');
      await g.start();
      await g.reachTrap();
      await g.step(width < 820 ? 'share' : 'copy').waitFor();
      await g.noOverflow();
      for (const el of [g.button('Close this page')]) {
        const box = await el.boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height);
      }
      const small = await g.page.locator('main button:visible').evaluateAll((all) => all.filter((b) => b.getBoundingClientRect().height < 43.9).map((b) => b.textContent));
      assert.deepEqual(small, []);
      await g.button('Close this page').click();
      await g.button('Get your API key').waitFor();
      await g.noOverflow();
      await g.button('Close this page').click();
      await g.button('Get code').waitFor();
      await g.noOverflow();
      await g.refuseRest();
      await g.page.waitForTimeout(1000);
      await g.noOverflow();
      await g.done();
    });
  }

  // ----- Level 2 -----

  test('phone, the whole story: trapped in level 1, then in level 2 by "right now"', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.reachTrap();
    await g.copyLink();
    await g.button('Get your API key').click();
    assert.equal(await g.page.locator('main.room').count(), 0, 'no scammer screen between the levels');
    await g.page.getByText('You are in the queue').waitFor();
    assert.ok(await g.page.getByText('1,482').first().isVisible());
    await g.button('Get it right now').click();
    await g.page.getByText('One moment. Your link is opening…').waitFor();
    assert.doesNotMatch(await g.page.locator('main.trap').evaluate((el) => el.textContent), /download|\.apk/i);
    await g.toResult(`Trapped 2 out of ${levelsFrom(1)}.`);
    assert.deepEqual(g.downloads.map((d) => d.suggestedFilename()), [GIFT, 'api-key-generator.apk.jpg']);
    assert.deepEqual(await readFile(await g.downloads[1].path()), await readFile(new URL('../../img/key-generated.jpg', import.meta.url)));
    assert.match(await g.page.locator('.report__lesson >> nth=0').textContent(), /Real API keys come only from the official site/);
    const lines = await notes(g.page, 2);
    assert.equal(lines[0], 'Victim is still on my page.');
    assert.equal(lines.at(-1), 'Victim could not wait. Done.');
    assert.equal(await g.page.locator('.trust__bar .is-on').count(), LEVELS.at(-1).trust);
    assert.equal((await notes(g.page, 1)).at(-1), 'Victim pasted the link. Done.');
    const times = await g.page.locator('.note time').allTextContents();
    assert.deepEqual(times, [...times].sort(), 'one clock for the whole story');
    assert.equal(await g.page.locator('.report').count(), LEVELS.length);
    await g.noOverflow();
    await g.button('Play again').click();
    await g.page.getByRole('checkbox', { name: 'I am not a robot' }).waitFor();
    await g.done();
  });

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`${name}: waiting runs the line down and leads to the second site; its login must look right`, async () => {
      const g = await open(size, { at: '#level-2' });
      await g.start();
      await g.button('Get your API key').click();
      await g.button('Wait').click();
      await g.page.getByText('The line is moving fast.').waitFor();
      await g.page.waitForTimeout(2500);
      const place = Number((await g.page.locator('main.trap .line strong').first().textContent()).replace(',', ''));
      assert.ok(place > 1 && place < 1000, `the line moves: ${place}`);
      await g.page.getByText('Your API key is ready').waitFor({ timeout: 5000 });
      assert.ok(await g.page.getByText('free-ai-keys.example').first().isVisible(), 'the new address can be seen');
      assert.ok(g.page.url().endsWith('/trappola/#level-2'), 'the real address never changes');
      const typed = ['someone@mail.example', 'wrong-on-purpose'];
      const fields = [g.page.getByLabel('Email'), g.page.getByLabel('Password')];
      for (const [i, field] of fields.entries()) {
        assert.equal(await field.inputValue(), '', 'nothing is filled in');
        await field.fill(typed[i]);
      }
      await g.button('Go back').click();
      await g.page.getByText('You are in the queue').waitFor();
      await g.button('Wait').click();
      await g.button('Sign in').waitFor({ timeout: 8000 });
      const refused = async (email, password, why) => {
        await fields[0].fill(email);
        await fields[1].fill(password);
        await g.button('Sign in').click();
        assert.ok(await g.page.getByText(why).isVisible(), `"${email}" and "${password}"`);
      };
      for (const wrong of ['', 'abc', 'abc@', 'abc@mail', '@mail.example', 'a b@mail.example', 'a@mail..com']) await refused(wrong, typed[1], 'Enter a valid email address.');
      for (const wrong of ['', '1234567']) await refused(typed[0], wrong, 'The password needs at least 8 characters.');
      await fields[1].fill(typed[1]);
      await fields[0].press('Enter');
      assert.equal(await fields[1].evaluate((el) => el === document.activeElement), true, 'Enter goes on to the password');
      await fields[1].press('Enter');
      await g.page.getByText('You are signed in, and your key is ready.').waitFor();
      const left = await g.page.evaluate(() => [...document.querySelectorAll('input')].map((i) => i.value).join(''));
      assert.equal(left, '', 'the fields are emptied at once');
      await g.toResult(`Trapped 1 out of ${levelsFrom(2)}.`);
      const kept = await g.page.evaluate(async () => document.documentElement.outerHTML + JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie + location.href);
      for (const text of typed) assert.ok(!kept.includes(text), 'nothing typed is kept');
      assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /moved you to another address/);
      assert.deepEqual(g.downloads.map((d) => d.suggestedFilename()), ['your-api-key.txt.jpg']);
      assert.deepEqual(await readFile(await g.downloads[0].path()), await readFile(new URL('../../img/thanks-for-waiting.jpg', import.meta.url)));
      const lines = await notes(g.page, 2);
      for (const line of ['I put them in a line.', 'Victim chose to wait.', 'I moved them to my second site.', 'Victim went back.', 'Victim signed in. Done.']) assert.ok(lines.includes(line), line);
      await g.done();
    });
  }

  test('phone: after all three traps in one visit, all three pictures have arrived', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.reachTrap();
    await g.copyLink();
    await g.button('Get your API key').click();
    await g.button('Get it right now').click();
    await g.toResult(`Trapped 2 out of ${levelsFrom(1)}.`);
    await g.button('Play again').click();
    await g.button('Close this page').click();
    await g.page.getByText('We removed the check.').waitFor();
    await g.button('Get your API key').click();
    await g.button('Wait').click();
    await g.signIn();
    await g.toResult(`Trapped 1 out of ${levelsFrom(1)}.`);
    assert.deepEqual(g.downloads.map((d) => d.suggestedFilename()), [GIFT, 'api-key-generator.apk.jpg', 'your-api-key.txt.jpg']);
    await g.done();
  });

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP, 'short phone': { ...PHONE, viewport: { width: 360, height: 560 } } })) {
    test(`level 2, ${name}: the line and the second site fit with all tricks on, then the player escapes`, async () => {
      const g = await open(size, { at: '#level-2' });
      await g.start();
      await g.button('Get your API key').click();
      await g.page.getByText('students got their key in the last hour').waitFor({ timeout: 13_000 });
      await g.page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientY: -2 })));
      const fits = async (title, selector) => {
        await g.page.getByText(title).waitFor({ timeout: 8000 });
        await g.arrived();
        const bad = await g.page.locator(selector).evaluate((box) => {
          const out = [...box.querySelectorAll('h2, p, dd, button, .trick, .sim')].filter((el) => {
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            return r.height > 0 && (r.top < 0 || !box.contains(hit));
          });
          return out.map((el) => el.textContent);
        });
        assert.deepEqual(bad, [], title);
        for (const el of await g.page.locator(`${selector} button`).all()) assert.ok((await el.boundingBox()).height >= 44);
      };
      await fits('You are in the queue', '.alert:visible');
      assert.ok(await g.page.getByText('Do not leave. You will lose your place.').first().isVisible());
      await g.button('Wait').click();
      await fits('Your API key is ready', '.site:visible');
      await g.noOverflow();
      await g.button('Close this page').click();
      await g.toResult('You got away.');
      assert.ok((await notes(g.page, 2)).includes('Victim was leaving, so I said “You will lose your place”.'));
      await g.done();
    });
  }

  // ----- Level 3 -----

  // Counts how often the page asks the phone to buzz, and how many notes it plays on a computer.
  const countBuzz = () => {
    window.buzzes = 0;
    window.played = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function play(...when) { window.played += 1; return start.apply(this, when); };
    Navigator.prototype.vibrate = () => { window.buzzes += 1; return true; };
  };
  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`level 3, ${name}: number, chat app, code, and straight on to level 4; nothing typed is kept`, async () => {
      const g = await open(size, { at: '?level=3', init: countBuzz });
      await g.start();
      const number = g.page.getByLabel('Mobile number', { exact: true });
      const refused = g.page.getByText(/^Enter a valid /);
      await g.button('Get code').click();
      assert.equal(await refused.textContent(), 'Enter a valid 10-digit Indian mobile number.', 'an empty number is refused');
      await number.pressSequentially('98abc76!5');
      assert.equal(await number.inputValue(), '98765', 'letters do not go in');
      for (const wrong of ['98765', '1234567890', '5876543210', '9999999999', '98765432101', 'abcdefghij']) {
        await number.fill(wrong);
        await g.button('Get code').click();
        assert.ok(await refused.isVisible(), wrong);
        assert.ok(await number.isEditable());
      }
      // Right and wrong numbers of the other countries.
      for (const [country, right, wrong] of [['Nepal +977', '984-1234567', '1841234567'], ['Bangladesh +880', '01712 345678', '01212345678'], ['Sri Lanka +94', '071 234 5678', '0912345678'], ['UAE +971', '050 123 4567', '0401234567'], ['Singapore +65', '9123 4567', '61234567'], ['United Kingdom +44', '07123 456789', '01234567890'], ['United States +1', '(212) 555-0123', '(112) 555-0123'], ['United States +1', '+1 212 555 0123', '+1 112 555 0123'], ['Nepal +977', '+977 984-1234567', '+91 9841234567'], ['India +91', '+919876543210', '+91 9999999999'], ['India +91', '0091 98765 43210', '+91 4876543210'], ['India +91', '098765 43210', '+977 9876543210'], ['India +91', '9198765432', '91 9876543'], ['India +91', '98765 43210', '4876543210']]) {
        await g.page.getByLabel('Country').selectOption(country);
        assert.equal(await refused.isVisible(), false, 'the hint goes away');
        for (const [text, good] of [[right, true], [wrong, false], [right.slice(0, -1), false]]) {
          await number.fill(text);
          assert.equal(await number.evaluate((el) => el.validity.valid), good, `${country}: ${text}`);
        }
      }
      await number.fill('98765 43210');
      await number.press('Enter');
      await g.page.getByText('Getting your code…').waitFor();
      await g.page.getByText('Confirm in CHATAPP').waitFor();
      assert.equal(await number.inputValue(), '98765 43210', 'the player sees the own number again');
      assert.equal(await number.isEditable(), false);
      const message = g.page.getByRole('button', { name: /Link a new device\? Tap to enter the code\./ });
      assert.equal(await message.isVisible(), false, 'the message needs a moment');
      await message.waitFor();
      // A phone buzzes. A computer cannot, so it plays a sound: two notes and two rattles.
      assert.deepEqual(await g.page.evaluate(() => [window.buzzes, window.played]), name === 'phone' ? [1, 0] : [0, 4]);
      assert.equal(await g.page.title(), '(1) New message');
      await g.button('Change').click();
      assert.ok(await number.isEditable());
      assert.ok(!(await g.page.title()).includes('New message'), 'the tab is calm again');
      await g.button('Get code').click();
      await message.click();
      assert.ok(await g.page.getByText('It can then read and send your messages.').isVisible(), 'the app tells the truth');
      await g.button('Cancel').click();
      assert.ok(await message.isVisible(), 'the message is still there');
      await message.click();
      // The player types what the page shows.
      const right = (await g.page.locator('main.trap .code strong').textContent()).trim();
      assert.match(right, /^\d{8}$/);
      const code = g.page.getByLabel('8-digit code', { exact: true });
      for (const wrong of ['', '00000000', right.slice(0, 7), right.slice(0, 7) + ((Number(right[7]) + 1) % 10)]) {
        await code.fill(wrong);
        await g.button('Link device').click();
        assert.ok(await g.page.getByText('Wrong code. Check it on the other device.').isVisible(), wrong);
      }
      await code.fill('');
      await code.pressSequentially(right);
      // The right code goes on without another tap.
      await g.page.getByText('Number confirmed').waitFor();
      const from = Date.now();
      await g.page.getByText('Last step', { exact: true }).waitFor();
      assert.ok(Date.now() - from < 2500, 'nothing opens in between');
      assert.ok(await g.page.getByText('Your number is confirmed.').isVisible(), 'the next level knows the road');
      assert.ok(!(await g.page.title()).includes('New message'));
      const kept = await g.page.evaluate(async () => document.documentElement.outerHTML + [...document.querySelectorAll('input')].map((i) => i.value).join('') + JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie + location.href);
      assert.ok(!kept.includes('98765'));
      await g.toResult(`Trapped 1 out of ${levelsFrom(3)}.`);
      assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /their computer would now be linked to your account/);
      assert.equal((await notes(g.page, 3)).at(-1), 'Victim linked my computer. Done.');
      assert.equal(g.downloads.length, 0);
      await g.noOverflow();
      await g.done();
    });

    test(`level 3, ${name}, the other road: an email and the code from the mailbox`, async () => {
      const g = await open(size, { at: '?level=3', init: countBuzz });
      await g.start();
      await g.page.getByRole('tab', { name: 'Email' }).click();
      const email = g.page.getByLabel('Email address');
      assert.equal(await g.page.getByLabel('Country').isVisible(), false);
      for (const wrong of ['', 'someone', 'someone@mail', '98765 43210']) {
        await email.fill(wrong);
        await g.button('Send code').click();
        assert.ok(await g.page.getByText('Enter a valid email address.').isVisible(), wrong);
      }
      await email.fill('own-address@mail.example');
      await g.button('Send code').click();
      const right = await g.codeFrom('new PHOTOAPP password');
      assert.equal(await email.inputValue(), 'own-address@mail.example');
      // Going back, the other way is still open.
      await g.button('Change').click();
      await g.page.getByRole('tab', { name: 'Mobile number' }).click();
      assert.ok(await g.page.getByLabel('Mobile number', { exact: true }).isVisible());
      await g.page.getByRole('tab', { name: 'Email' }).click();
      await g.button('Send code').click();
      const code = g.page.getByLabel('6-digit code', { exact: true });
      await code.fill('111111');
      await g.button('Confirm').click();
      assert.ok(await g.page.getByText('That code is not right. Type the 6 digits from the mail.').isVisible());
      await code.fill(right);
      await g.button('Confirm').click();
      await g.page.getByText('Email confirmed').waitFor();
      await g.page.getByText('Your email is confirmed.').waitFor();
      assert.ok(!(await g.page.content()).includes('own-address'));
      await g.toResult(`Trapped 1 out of ${levelsFrom(3)}.`);
      assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /lock you out/);
      assert.ok((await notes(g.page, 3)).includes('Victim gave me their email instead.'));
      assert.equal((await notes(g.page, 3)).at(-1), 'Victim gave me the code. Done.');
      await g.done();
    });
  }

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`${name}: saved data filled in by the browser works in every field`, async () => {
      const g = await open(size, { at: '?level=2' });
      await g.start();
      await g.button('Get your API key').click();
      await g.button('Wait').click();
      await g.button('Sign in').waitFor({ timeout: 8000 });
      await g.autofill('Email', 'someone@mail.example');
      await g.autofill('Password', 'a-saved-password');
      await g.button('Sign in').click();
      await g.page.getByText('You are signed in, and your key is ready.').waitFor();
      await g.autofill('Mobile number', '+91 98765 43210');
      await g.button('Get code').click();
      await g.button(/^CHATAPP/).click();
      await g.autofill('8-digit code', '1');
      await g.button('Cancel').click();
      await g.button('Change').click();
      await g.page.getByRole('tab', { name: 'Email' }).click();
      await g.autofill('Email address', 'someone@mail.example');
      await g.button('Send code').click();
      await g.autofill('6-digit code', await g.codeFrom('new PHOTOAPP password'));
      await g.button('No photo? Type your ID number').click();
      await g.autofill('ID number, as printed on your card', '220470107045');
      await g.button('Submit').click();
      await g.page.getByText('Your AI is open').waitFor();
      await g.autofill('Your question', 'a saved text');
      await g.button('Send').click();
      await g.page.getByText('I am not an AI.').waitFor({ timeout: 10_000 });
      await g.done();
    });
  }

  test('the code is a new one in every round', async () => {
    const g = await open(PHONE, { at: '?level=3' });
    const codes = [];
    for (let i = 0; i < 3; i += 1) {
      await g.page.goto(`${server.url}?level=3`);
      await g.start();
      await g.page.getByLabel('Mobile number', { exact: true }).fill('9876543210');
      await g.button('Get code').click();
      codes.push(await g.page.locator('main.trap .code strong').textContent());
    }
    assert.equal(new Set(codes).size, 3, codes.join());
    await g.done();
  });

  // Every level has two roads. Each road must lead to the next level, which knows about it.
  // Four visits are enough to see each pair of neighbouring roads once.
  for (const [n, [key, contact, proof]] of [['now', 'phone', 'id'], ['now', 'mail', 'selfie'], ['wait', 'phone', 'selfie'], ['wait', 'mail', 'id']].entries()) {
    test(`all levels linked, road ${n + 1}: ${key}, ${contact}, ${proof}`, async () => {
      const g = await open(n % 2 ? LAPTOP : PHONE, { at: '?level=2' });
      await g.start();
      await g.button('Get your API key').click();
      if (key === 'now') {
        await g.button('Get it right now').click();
        await g.page.getByText('Your key came with 500 bonus credits.').waitFor();
      } else {
        await g.button('Wait').click();
        await g.signIn();
        await g.page.getByText('You are signed in, and your key is ready.').waitFor();
      }
      await (contact === 'phone' ? g.giveNumber() : g.giveEmail());
      await g.page.getByText(contact === 'phone' ? 'Your number is confirmed.' : 'Your email is confirmed.').waitFor();
      await (proof === 'id' ? g.givePhoto(/^Photo ID/, 'card') : g.givePhoto(/^Selfie only/, 'selfie'));
      await g.page.getByText(proof === 'id' ? 'Hi! Your ID is accepted' : 'Hi! Nice to see you.').waitFor({ timeout: 15_000 });
      await g.button(['Make my resume', 'Help me with my assignment', 'Is this website safe?', 'Make my resume'][n]).click();
      await g.page.getByText('Thank you.', { exact: true }).waitFor({ timeout: 20_000 });
      assert.deepEqual(await g.page.locator('main.trap .say--item').allTextContents(), [
        key === 'now' ? 'You took my fake app.' : 'You gave me your login.',
        contact === 'phone' ? 'You linked my computer to your chat app. I can write to your family as you.' : 'You gave me the code for your photo app. I can lock you out and write as you.',
        proof === 'id' ? 'You gave me your photo ID. I can forge a new one with it.' : 'You gave me your face. I can put it on a forged ID.',
      ]);
      await g.toResult('You got trapped.');
      await g.done();
    });
  }

  test('every level in one visit: everything worked on the player', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.reachTrap();
    await g.copyLink();
    await g.button('Get your API key').click();
    await g.button('Get it right now').click();
    await g.giveNumber();
    await g.page.getByText('Your number is confirmed.').waitFor();
    await g.givePhoto(/^Selfie only/, 'selfie');
    await g.button('Make my resume').click({ timeout: 20_000 });
    await g.page.getByText('Thank you.', { exact: true }).waitFor({ timeout: 20_000 });
    const said = await g.page.locator('main.trap .say--item').allTextContents();
    assert.deepEqual(said, ['You copied the link of my post. Now more students see it.', 'You took my fake app.', 'You linked my computer to your chat app. I can write to your family as you.', 'You gave me your face. I can put it on a forged ID.'], 'exactly what this player gave away');
    await g.toResult('You got trapped.');
    assert.ok(await g.page.getByText(`All ${LEVELS.length} levels worked on you.`).isVisible());
    assert.equal((await notes(g.page, 3))[0], 'Victim has my key, but no AI.');
    await g.done();
  });

  test('the sounds are short, never louder than set, and end in silence', async () => {
    const g = await open(LAPTOP);
    const heard = await g.page.evaluate(async () => {
      const address = [...document.querySelectorAll('script')].find((x) => x.src.includes('js/main.js')).src.replace('main.js', 'alerts.js');
      const { compose } = await import(address);
      const out = {};
      for (const kind of ['message', 'reveal', 'item']) {
        const ctx = new OfflineAudioContext(1, 44100 * 2, 44100);
        compose(ctx, kind, 0);
        const wave = (await ctx.startRendering()).getChannelData(0);
        let peak = 0;
        let last = 0;
        wave.forEach((x, i) => {
          peak = Math.max(peak, Math.abs(x));
          if (Math.abs(x) > 0.004) last = i;
        });
        out[kind] = [peak, last / 44100];
      }
      return out;
    });
    for (const [kind, [peak, seconds]] of Object.entries(heard)) {
      assert.ok(peak > 0.12 && peak <= 0.6, `${kind}: ${peak}`);
      assert.ok(seconds < 1.5, `${kind} ends after ${seconds} s`);
    }
    await g.done();
  });

  for (const [name, size] of Object.entries({ upright: PHONE, sideways: { viewport: { width: 740, height: 340 }, isMobile: true, hasTouch: true } })) {
    test(`a phone held ${name} can open the desktop site, and the game works there`, async () => {
      const g = await open(size);
      const sheet = g.page.getByRole('dialog', { name: 'How do you want to open it?' });
      const desktop = sheet.getByRole('button', { name: /^Desktop site/ });
      await g.button('Start').click();
      await sheet.waitFor();
      await sheet.locator('.views__sheet').evaluate((el) => Promise.all(el.getAnimations().map((x) => x.finished))); // it slides in
      await g.noOverflow();
      for (const el of [desktop, sheet.getByRole('button', { name: /^Phone site/ }), sheet.getByRole('button', { name: 'Back' })]) {
        const box = await el.boundingBox();
        assert.ok(box.height >= 44 && box.y >= 0 && box.y + box.height <= size.viewport.height, JSON.stringify(box));
      }
      await sheet.getByRole('button', { name: 'Back' }).click();
      assert.equal(await sheet.isVisible(), false);
      await g.button('Start').click();
      await desktop.click();
      await g.page.locator('main.trap .scene--laptop').waitFor();
      const [wide, high] = await g.page.evaluate(() => [innerWidth, innerHeight]);
      assert.ok(wide >= 840 && high >= 600, `${wide}x${high}`);
      await g.noOverflow();
      await g.reachTrap();
      await g.follow('copy', 'open_run', 'paste', 'run');
      await g.button('Get your API key').waitFor();
      assert.deepEqual(g.downloads.map((d) => d.suggestedFilename()), [GIFT]);
      // Level 2 and 3 are drawn for a laptop too, and say the truth about the device.
      for (let level = 2; level <= 3; level += 1) {
        await g.button('Close this page').click();
        await g.page.getByRole('heading', { level: 1, name: new RegExp(`^Level ${level}:`) }).waitFor({ state: 'attached' });
        assert.equal(await g.page.locator('main.trap .scene--laptop').count(), 1);
        await g.noOverflow();
      }
      await g.toResult(`Trapped 1 out of ${levelsFrom(1)}.`);
      await g.button('Play again').click();
      assert.equal(await sheet.isVisible(), false, 'asked only once');
      await g.page.locator('main.trap .scene--laptop').waitFor();
      await g.done();
    });
  }

  test('each AI shows in a film what its box says, and the films rest when nobody sees them', async () => {
    const g = await open(LAPTOP);
    await g.start();
    const films = () => g.page.evaluate(() => [...document.querySelectorAll('main.trap .tool')].map((tool) => {
      const moves = tool.querySelector('.clip').getAnimations({ subtree: true });
      return [tool.querySelector('b').textContent, moves.length > 0, moves.some((a) => a.playState === 'running')];
    }));
    await g.button('Close this page').waitFor();
    assert.deepEqual((await films()).map(([name, moves, runs]) => `${name} ${moves} ${runs}`), ['Askwell', 'Nightpatch', 'Farside', 'Baleen', 'Twinlight', 'Galewise'].map((name) => `${name} true false`));
    await g.page.locator('main.trap .tool--nightpatch').evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await g.page.waitForFunction(() => document.querySelector('main.trap .tool--nightpatch').classList.contains('is-seen'));
    assert.equal((await films())[1][2], true);
    await g.noOverflow();
    await g.done();
    // Without movement, every film is a picture that makes sense: the answer, the repaired code, the whole week.
    const calm = await open({ ...PHONE, reducedMotion: 'reduce' });
    await calm.start();
    const look = (q) => calm.page.locator(`main.trap ${q}`).first().evaluate((el) => getComputedStyle(el).opacity);
    for (const q of ['.cl-answer', '.cl-fixed', '.cl-good', '.cl-say', '.cl-short', '.cl-cat', '.cl-task--5']) assert.equal(await look(q), '1', q);
    for (const q of ['.cl-error', '.cl-hard', '.cl-play', '.cl-turn--1']) assert.equal(await look(q), '0', q);
    await calm.done();
  });

  test('a laptop is never asked for a desktop site', async () => {
    const g = await open(LAPTOP);
    await g.button('Start').click();
    await g.page.locator('main.trap .scene--laptop').waitFor();
    await g.done();
  });

  test('the name stands on the start page and in the tab, in one line and inside its box', async () => {
    for (const size of [PHONE, LAPTOP, { viewport: { width: 360, height: 560 }, isMobile: true, hasTouch: true }]) {
      const g = await open(size);
      await g.page.getByRole('heading', { level: 1, name: 'Trappola', exact: true }).waitFor();
      assert.match(await g.page.title(), /^Trappola:/);
      assert.doesNotMatch(await g.page.content(), /trapcha/i);
      await g.page.waitForFunction(() => document.querySelector('.start__text').getAnimations({ subtree: true }).every((a) => a.playState === 'finished'));
      const [trap, pola, box] = await g.page.evaluate(() => ['.start__trap', '.start__pola', '.start__text'].map((q) => document.querySelector(q).getBoundingClientRect().toJSON()));
      assert.equal(trap.top, pola.top);
      assert.ok(Math.abs(trap.right - pola.left) < 1.5, `${trap.right} ${pola.left}`);
      assert.ok(pola.right < box.right, `${pola.right} ${box.right}`);
      await g.done();
    }
  });

  test('the start page: the line between the two sides swings, follows the mouse, and rests with reduced motion', async () => {
    const cut = (g) => g.page.locator('.split').evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue('--cut')));
    const g = await open(LAPTOP);
    const first = await cut(g);
    await g.page.waitForFunction((was) => Math.abs(parseFloat(document.querySelector('.split').style.getPropertyValue('--cut')) - was) > 5, first);
    const box = await g.page.locator('.split').boundingBox();
    await g.page.mouse.move(box.x + box.width * 0.3, box.y + 90);
    await g.page.mouse.move(box.x + box.width * 0.25, box.y + 100);
    assert.ok(Math.abs(await cut(g) - 25) < 1.5, String(await cut(g)));
    await g.noOverflow();
    await g.done();
    // On a phone there is no mouse to hold it: the line swings, and a finger can pull it.
    const phone = await open(PHONE);
    const was = await cut(phone);
    await phone.page.waitForFunction((x) => Math.abs(parseFloat(document.querySelector('.split').style.getPropertyValue('--cut')) - x) > 5, was);
    await phone.done();
    const calm = await open({ ...LAPTOP, reducedMotion: 'reduce' });
    assert.equal(await cut(calm), 56);
    await calm.page.waitForTimeout(500);
    assert.equal(await cut(calm), 56);
    await calm.done();
  });

  test('"Resend code" brings the message again', async () => {
    const g = await open(PHONE, { at: '#level-3', init: countBuzz });
    await g.start();
    await g.page.getByRole('tab', { name: 'Email' }).click();
    await g.page.getByLabel('Email address').fill('someone@mail.example');
    await g.button('Send code').click();
    const message = g.page.getByText(/is your code to set a new PHOTOAPP password/);
    const first = await g.codeFrom('new PHOTOAPP password');
    await g.button('Resend code').click({ timeout: 32_000 });
    assert.equal(await message.isVisible(), false);
    await message.waitFor();
    assert.equal(await g.page.evaluate(() => window.buzzes), 2);
    assert.equal(await g.codeFrom('new PHOTOAPP password'), first, 'the same code still works');
    assert.ok(await g.page.getByText(/Resend in 00:(30|29|28)/).isVisible());
    await g.button('Close this page').click();
    await g.toResult('You got away.');
    await g.done();
  });

  for (const [name, viewport] of Object.entries({ phone: PHONE.viewport, 'short phone': { width: 360, height: 560 }, 'phone held sideways': { width: 740, height: 340 }, laptop: LAPTOP.viewport, 'small laptop': { width: 820, height: 620 } })) {
    test(`level 3, ${name}: message and code, then app and code, are on screen together`, async () => {
      const g = await open({ viewport, ...(viewport.width < 800 ? { isMobile: true, hasTouch: true } : {}) }, { at: '?level=3' });
      await g.start();
      await g.page.getByText('people confirmed in the last hour').waitFor({ timeout: 13_000 });
      await g.page.getByLabel('Mobile number', { exact: true }).fill('98765 43210');
      await g.button('Get code').click();
      const message = g.button(/^CHATAPP/);
      await message.waitFor();
      const allSeen = async () => {
        await g.arrived();
        const bad = await g.page.locator('main.trap :is(.notice, .code, .to-app, .otp__cells, .linker .alert__btn, .phone__row input, .trap__close)').evaluateAll((all) => all.filter((el) => el.offsetParent).filter((el) => {
          const r = el.getBoundingClientRect();
          const at = (y) => el.contains(document.elementFromPoint(r.x + r.width / 2, y));
          return r.height === 0 || !at(r.top + 4) || !at(r.bottom - 4) || r.right > innerWidth;
        }).map((el) => el.textContent || el.className));
        assert.deepEqual(bad, []);
      };
      await allSeen();
      const change = await g.page.locator('main.trap .phone__change:visible').first().evaluate((el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= el.closest('.check').getBoundingClientRect().right);
      assert.ok(change, 'Change stays inside the card');
      await message.click();
      await allSeen();
      const code = g.page.getByLabel('8-digit code', { exact: true });
      await code.pressSequentially('12345678');
      assert.deepEqual(await code.evaluate((el) => [el.scrollLeft, el.parentElement.scrollLeft]), [0, 0], 'the eight boxes do not move');
      await g.page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientY: -2 })));
      await g.page.getByText('Do not leave. Your AI is still locked.').first().waitFor();
      await g.noOverflow();
      await g.button('Close this page').click();
      await g.toResult('You got away.');
      assert.ok((await notes(g.page, 3)).includes('Victim was leaving, so I said “Your AI is still locked”.'));
      await g.done();
    });

    test(`level 3, ${name}, email: mail, code and button are on screen together`, async () => {
      const g = await open({ viewport, ...(viewport.width < 800 ? { isMobile: true, hasTouch: true } : {}) }, { at: '?level=3' });
      await g.start();
      await g.page.getByText('people confirmed in the last hour').waitFor({ timeout: 13_000 });
      await g.page.getByRole('tab', { name: 'Email' }).click();
      await g.page.getByLabel('Email address').fill('someone@mail.example');
      await g.button('Send code').click();
      await g.codeFrom('new PHOTOAPP password');
      await g.arrived();
      const bad = await g.page.locator('main.trap :is(.notice, .otp__cells, .otp > .alert__btn, .phone__row input, .trap__close)').evaluateAll((all) => all.filter((el) => el.offsetParent).filter((el) => {
        const r = el.getBoundingClientRect();
        const at = (y) => el.contains(document.elementFromPoint(r.x + r.width / 2, y));
        return r.height === 0 || !at(r.top + 4) || !at(r.bottom - 4) || r.right > innerWidth;
      }).map((el) => el.textContent || el.className));
      assert.deepEqual(bad, []);
      const code = g.page.getByLabel('6-digit code', { exact: true });
      await code.pressSequentially('12345');
      assert.deepEqual(await code.evaluate((el) => [el.scrollLeft, el.parentElement.scrollLeft]), [0, 0], 'the six boxes do not move');
      await g.noOverflow();
      await g.done();
    });
  }

  // ----- Level 4 -----

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    for (const [road, label, choice, picture, wrong] of [
      ['Photo ID', /^Photo ID/, 'ID', 'card', [['selfie', 'That is a selfie.'], ['wall', 'This does not look like an ID card.'], ['card-without-face', 'We cannot see the photo on the card.']]],
      ['Selfie only', /^Selfie only/, 'face', 'selfie', [['wall', 'We cannot see a face.'], ['card', 'That looks like a card'], ['two-faces', 'There is more than one face.']]],
    ]) {
      test(`level 4, ${name}, ${road}: only the right photo opens the AI, and it stays here`, async () => {
        const init = () => {
          // The photo may become a small grey picture in memory, and nothing else.
          const no = () => { throw new Error('the photo was taken out'); };
          for (const way of ['arrayBuffer', 'text', 'stream', 'slice']) Blob.prototype[way] = no;
          for (const way of ['toDataURL', 'toBlob']) HTMLCanvasElement.prototype[way] = no;
          FileReader.prototype.readAsDataURL = no;
          FileReader.prototype.readAsArrayBuffer = no;
          URL.createObjectURL = no;
        };
        const g = await open(size, { at: '?level=4', init });
        await g.start();
        // One tap opens the real picker of the browser. Waiting in it is not a pause.
        const picker = g.page.waitForEvent('filechooser');
        await g.page.getByLabel(label).click();
        const chooser = await picker;
        await g.page.waitForTimeout(4600);
        assert.equal(await g.page.locator('.trick:visible').count(), 0, 'no tricks behind the picker');
        const broken = { ...await photo('wall'), buffer: Buffer.from('not really a picture') };
        await chooser.setFiles(broken);
        await g.page.getByText('Checking your photo…').waitFor();
        await g.page.getByText('We cannot open this photo.').waitFor();
        for (const [name2, why] of wrong) {
          await g.givePhoto(label, name2);
          await g.page.getByText(why).waitFor({ timeout: 15_000 });
          assert.ok(await g.page.getByText('Last step', { exact: true }).isVisible(), name2);
        }
        await g.noOverflow();
        // From here on the player does nothing more.
        await g.givePhoto(label, picture);
        await g.page.getByText('Verified. Opening your AI…').waitFor({ timeout: 15_000 });
        await g.page.getByText('Your AI is open').waitFor({ timeout: 3000 });
        await g.noOverflow();
        await g.toResult(`Trapped 1 out of ${levelsFrom(4)}.`);
        const kept = await g.page.evaluate(() => document.documentElement.outerHTML + [...document.querySelectorAll('input[type=file]')].map((i) => i.files.length).join(''));
        assert.ok(!kept.includes('my-own-photo'));
        assert.equal((await notes(g.page, 4)).at(-1), `Victim gave me their ${choice}. Done.`);
        assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /your own account is empty/);
        await g.done();
      });
    }
  }

  test('level 4: a card held sideways is fine, and the scam button works during the check', async () => {
    const g = await open(PHONE, { at: '?level=4' });
    await g.start();
    await g.givePhoto(/^Photo ID/, 'card-sideways');
    await g.page.getByText('Your AI is open').waitFor({ timeout: 20_000 });
    await g.page.goto(`${server.url}?level=4`);
    await g.start();
    await g.givePhoto(/^Photo ID/, 'card');
    // Pressed inside the page, in the same moment: the check can be over before a click from here arrives.
    await g.page.waitForFunction(() => {
      if (!document.querySelector('main.trap .is-looking')) return false;
      document.querySelector('main.trap .trap__close').click();
      return true;
    });
    await g.toResult('You got away.');
    await g.done();
  });

  test('level 4: the number of the card is enough, and is emptied too', async () => {
    const g = await open(PHONE, { at: '?level=4' });
    await g.start();
    await g.button('No photo? Type your ID number').click();
    await g.button('Back').click();
    await g.button('No photo? Type your ID number').click();
    for (const wrong of ['', 'abcdef', '12', '#####1', '   7   ']) {
      await g.page.getByLabel('ID number').fill(wrong);
      await g.button('Submit').click();
      assert.ok(await g.page.getByText('Enter the number on your card.').isVisible(), wrong);
    }
    await g.page.getByLabel('ID number').fill('any-number-7');
    await g.page.getByLabel('ID number').press('Enter');
    await g.page.getByText('Your AI is open').waitFor({ timeout: 5000 });
    await g.toResult(`Trapped 1 out of ${levelsFrom(4)}.`);
    assert.ok(!(await g.page.content()).includes('any-number-7'));
    assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /you gave your ID number/);
    await g.done();
  });

  for (const [name, viewport] of Object.entries({ phone: PHONE.viewport, 'short phone': { width: 360, height: 560 }, 'phone held sideways': { width: 740, height: 340 }, laptop: LAPTOP.viewport, 'small laptop': { width: 820, height: 620 } })) {
    test(`level 4, ${name}: everything fits with the crowd on, then the player escapes`, async () => {
      const g = await open({ viewport, ...(viewport.width < 800 ? { isMobile: true, hasTouch: true } : {}) }, { at: '?level=4' });
      await g.start();
      await g.page.getByText('verified in the last hour').waitFor({ timeout: 12_000 });
      assert.equal(await g.page.locator('main.trap .trick--timer').isVisible(), false, 'the timer belongs to levels 1 and 2');
      for (const typed of [false, true]) {
        if (typed) await g.button('No photo? Type your ID number').click();
        await g.arrived();
        const bad = await g.page.locator('main.trap :is(.way, .phone__change, .prove .alert__btn, .prove .site__field, .trick--crowd, .trap__close)').evaluateAll((all) => all.filter((el) => el.offsetParent).filter((el) => {
          const box = el.getBoundingClientRect();
          const at = (y) => el.contains(document.elementFromPoint(box.x + box.width / 2, y));
          return !at(box.top + 4) || !at(box.bottom - 4) || box.height < 40;
        }).map((el) => el.textContent || el.className));
        assert.deepEqual(bad, []);
        await g.noOverflow();
      }
      await g.page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientY: -2 })));
      await g.page.getByText('Do not leave. Your AI will stay locked.').first().waitFor();
      await g.button('Close this page').click();
      await g.toResult('You got away.');
      assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /real student offers do ask for proof/);
      assert.equal(g.downloads.length, 0);
      await g.done();
    });
  }

  // ----- Level 5 -----

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`level 5, ${name}: a typed question gets the last answer, and is never read or kept`, async () => {
      const g = await open(size, { at: '?level=5' });
      await g.start();
      await g.button('Send').click();
      assert.ok(await g.page.getByText('Write a question, or tap one above.').isVisible());
      const field = g.page.getByLabel('Your question');
      await field.press('Space');
      await field.press('Space');
      assert.equal(await field.inputValue(), '', 'a question does not start with spaces');
      await field.fill('a');
      await g.button('Send').click();
      assert.ok(await g.page.getByText('Write a question, or tap one above.').isVisible(), 'one letter is no question');
      const own = 'my-own-question and a long rest, so that it needs more than one line on a phone';
      await field.fill(own);
      await field.press('Enter');
      const sent = await g.page.locator('main.trap .say--me textarea').evaluate((el) => [el.value, el.readOnly, el.scrollHeight - el.clientHeight < 3, el.scrollWidth <= el.clientWidth]);
      assert.deepEqual(sent, [own, true, true, true], 'the player sees the whole question in the chat');
      await g.page.getByText('I am not an AI.').waitFor();
      await g.page.getByText('Thank you.', { exact: true }).waitFor({ timeout: 15_000 });
      await g.noOverflow();
      await g.toResult('You got trapped.');
      const kept = await g.page.evaluate(() => document.documentElement.outerHTML + [...document.querySelectorAll('textarea')].map((i) => i.value).join(''));
      assert.ok(!kept.includes('my-own-question'));
      assert.equal((await notes(g.page, 5)).at(-1), 'Victim wrote to my AI. Done.');
      assert.equal(await g.page.locator('.trust__bar .is-on').count(), 5);
      await g.done();
    });
  }

  for (const [name, viewport] of Object.entries({ phone: PHONE.viewport, 'short phone': { width: 360, height: 560 }, 'phone held sideways': { width: 740, height: 340 }, laptop: LAPTOP.viewport, 'small laptop': { width: 820, height: 620 } })) {
    test(`level 5, ${name}: the doubt goes to the scammer too, and every line can be read`, async () => {
      const g = await open({ viewport, ...(viewport.width < 800 ? { isMobile: true, hasTouch: true } : {}) }, { at: '?level=5' });
      await g.start();
      // Everything comes in one after the other. Measure once it has all arrived.
      await g.arrived();
      const hidden = await g.page.locator('main.trap :is(.ai__idea, .ai__send, .ai__field, .say, .trap__close)').evaluateAll((all) => all.filter((el) => {
        const box = el.getBoundingClientRect();
        return box.height < 40 || !el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
      }).map((el) => el.textContent || el.className));
      assert.deepEqual(hidden, []);
      await g.button('Is this website safe?').click();
      for (const line of ['No.', 'I am not an AI.', 'I am the person who made this page.', 'You have only just arrived', 'Thank you.']) {
        const say = g.page.locator('main.trap .say', { hasText: line }).last();
        await say.waitFor();
        const seen = await say.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(box.x + box.width / 2, box.bottom - 5));
        });
        assert.ok(seen, line);
      }
      await g.toResult('You got trapped.');
      assert.match(await g.page.locator('.report__note').textContent(), /you asked the page itself/);
      await g.done();
    });
  }

  const FILM_SIZES = { phone: PHONE, 'short phone': { ...PHONE, viewport: { width: 360, height: 560 } }, 'phone held sideways': { ...PHONE, viewport: { width: 740, height: 340 } }, laptop: LAPTOP, 'small laptop': { viewport: { width: 820, height: 620 } } };
  for (const [name, size] of Object.entries(FILM_SIZES)) {
    for (const road of ['app, number, ID', 'login, email, ID number']) {
      test(`the film, ${name}, ${road}: both sides of every shot fit, and it ends with both sides of everything`, async () => {
        const g = await open({ ...size, reducedMotion: 'reduce' }, { at: '?level=2' });
        const laptop = name.includes('laptop');
        const app = road.startsWith('app');
        await g.start();
        await g.button('Get your API key').click();
        if (app) await g.button('Get it right now').click();
        else {
          await g.button('Wait').click();
          await g.signIn('own-address@mail.example', 'own-password');
        }
        await (app ? g.giveNumber('98765 43210') : g.giveEmail('own-address@mail.example'));
        if (app) await g.givePhoto(/^Photo ID/, 'card');
        else {
          await g.button('No photo? Type your ID number').click();
          await g.page.getByLabel('ID number, as printed on your card').fill('220470107045');
          await g.button('Submit').click();
        }
        await g.button('Make my resume').click({ timeout: 20_000 });
        // Nobody has to press anything: it cuts in.
        const caption = g.page.locator('.film__cap');
        await caption.waitFor({ timeout: 25_000 });
        const open2 = laptop ? 'Your screen looks normal. Mine does not.' : 'Your bank sends you a code. We both read it.';
        const shots = app
          ? [['So you take my app yourself.', 'sent to them'], [open2, laptop ? 'their computer' : 'their phone'], ['The code on your screen is mine.', 'link a new device'], ['Now I am you. I write to your mother.', 'their chat app'], ['Not a loan yet. But the first paper for one.', 'new identity'], ['There was never an AI. There was me.', 'the “AI”']]
          : [['One password, and I try it everywhere.', 'same email, same password'], ['With it came one more file.', 'sent to them'], [open2, laptop ? 'their computer' : 'their phone'], ['I tap “Forgot password?” on your photo app.', 'forgot password?'], ['New password. Your photos are mine now.', 'their photo app'], ['Not a loan yet. But the first paper for one.', 'new identity'], ['There was never an AI. There was me.', 'the “AI”']];
        for (const [said, mine] of shots) {
          assert.equal(await caption.textContent(), said);
          assert.equal(await g.page.locator('.rig__bar').textContent(), mine, said);
          assert.ok(await g.page.getByText('Simulation. Made-up data.').isVisible());
          assert.equal(await g.page.locator('.filmsite .scene').count(), 1, 'the real page is on the other side');
          const bad = await g.page.locator('main.film :is(.rig__body, .rig__body *, .perms, .ask, .sms, .film__cap)').evaluateAll((all) => all.filter((el) => !el.closest('svg') && el.clientHeight > 0 && !el.matches('.rviews b, .rviews b *, .rcam')
            && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 3)).map((el) => `${el.className || el.tagName} ${el.scrollWidth}/${el.clientWidth} ${el.scrollHeight}/${el.clientHeight}`));
          assert.deepEqual(bad, [], said);
          const next = await g.button('Next').boundingBox();
          assert.ok(next.height >= 44 && next.y + next.height <= size.viewport.height, said);
          await g.noOverflow();
          assert.doesNotMatch(await g.page.evaluate(() => document.documentElement.outerHTML + [...document.querySelectorAll('input')].map((x) => x.value).join()), /98765|own-address|own-password|220470107045/, 'nothing that was typed is shown');
          await g.button('Next').click();
        }
        await g.page.getByRole('heading', { name: 'What you gave. What I did with it.' }).waitFor();
        assert.ok(await g.page.getByText('nothing was installed, and nothing left this page').isVisible());
        assert.equal(await g.page.locator('.pairs li').count(), app ? 4 : 5);
        await g.noOverflow();
        await g.button('Watch again').click();
        assert.equal(await g.page.locator('.rig__bar').textContent(), shots[0][1]);
        await g.button('Next').click();
        await g.button('Back').click();
        assert.equal(await caption.textContent(), shots[0][0], 'back shows the same shot again');
        await g.button('Skip film').click();
        await g.toResult('You got trapped.');
        await g.done();
      });
    }
  }

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`the film, ${name}: it runs by itself, both sides move in the same second, and it can be held`, async () => {
      const g = await open(size);
      await g.start();
      await g.reachTrap();
      if (name === 'phone') await g.copyLink();
      else await g.follow('copy', 'open_run', 'paste', 'run');
      await g.button('Get your API key').waitFor();
      await g.refuseRest({ film: true });
      const caption = g.page.locator('.film__cap');
      const says = (text) => caption.filter({ hasText: text }).waitFor({ timeout: 25_000 });
      await says('This is you, at my human check.');
      await g.page.locator('.filmsite .dl', { hasText: GIFT }).waitFor({ timeout: 8000 });
      await g.button('Pause').click();
      const before = await caption.textContent();
      await g.page.waitForTimeout(2500);
      assert.equal(await caption.textContent(), before, 'on hold');
      await g.button('Play').click();
      if (name === 'phone') {
        await says('nobody is touching your phone');
        // One switch on the phone, one window on the other side: always as many here as there.
        const counts = () => g.page.evaluate(() => [document.querySelectorAll('.perms .is-on').length, document.querySelectorAll('.rtile.is-on').length]);
        for (let i = 0; i < 6; i += 1) {
          const [here, there] = await counts();
          assert.equal(here, there);
          await g.page.waitForTimeout(600);
        }
        await says('Your bank sends you a code.');
        assert.ok(await g.page.locator('.rtile__code', { hasText: '482 107' }).isVisible());
        assert.ok(await g.page.locator('.sms', { hasText: '482 107' }).isVisible());
      } else {
        await says('Your screen looks normal. Mine does not.');
        await g.page.waitForFunction(() => document.querySelectorAll('.rtaken .is-on').length === 4);
      }
      await says('Here you closed the page.');
      await g.page.getByText('NO SIGNAL').waitFor();
      await g.button('See my result').click({ timeout: 40_000 });
      assert.equal(await g.page.locator('.result__title').textContent(), `Trapped 1 out of ${levelsFrom(1)}.`);
      await g.button('Play again').click();
      await g.page.getByRole('checkbox', { name: 'I am not a robot' }).waitFor();
      await g.done();
    });
  }

  test('who gave nothing sees no film, but the notes on how they got away', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.reachTrap();
    await g.refuseRest({ film: true });
    assert.equal(await g.page.locator('main.film').count(), 0);
    await g.button('Speed up').click();
    await g.page.locator('.note', { hasText: 'So I opened it again, with another story.' }).first().waitFor({ timeout: 20_000 });
    await g.toResult('You got away.');
    await g.done();
  });

  test('level 5: those who said no to everything can still say no', async () => {
    const g = await open(PHONE);
    await g.start();
    for (const step of ['I am not a robot', 'We removed the check.', 'Sorry about the queue.', 'No number? No problem.']) {
      await g.page.getByText(step).first().waitFor();
      await g.button('Close this page').click();
    }
    await g.page.getByText('Hi! No more checks.').waitFor();
    await g.page.getByText('students are chatting now').waitFor({ timeout: 10_000 });
    await g.button('Close this page').click();
    await g.toResult('You got away.');
    assert.equal(await g.page.locator('.report--away').count(), 5);
    await g.done();
  });

  test('if our code breaks, the player gets a clear way out and a line to report', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.page.evaluate(() => {
      const filename = new URL('js/room.js', location.href).href;
      dispatchEvent(new ErrorEvent('error', { message: 'test', error: new Error('test'), filename, lineno: 12 }));
    });
    await g.page.getByText('Something went wrong in the game.').waitFor();
    assert.ok(await g.page.getByText('For the developer: test (room.js, line 12)').isVisible());
    await g.button('Reload').click();
    await g.button('Start').waitFor();
    await g.done();
  });

  test('errors from add-ons and from the browser do not stop the game', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.page.evaluate(() => {
      dispatchEvent(new ErrorEvent('error', { message: 'x', filename: 'chrome-extension://abc/inject.js' }));
      dispatchEvent(new ErrorEvent('error', { message: 'ResizeObserver loop completed with undelivered notifications.', filename: location.href }));
      dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { promise: Promise.resolve(), reason: new Error('add-on') }));
      dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { promise: Promise.resolve(), reason: undefined }));
    });
    assert.equal(await g.page.locator('main.problem').count(), 0);
    await g.button('Close this page').click();
    await g.toResult('You got away.');
    await g.done();
  });

  test('a small laptop window, with Windows scaling, plays to the end', async () => {
    const g = await open({ viewport: { width: 739, height: 522 }, deviceScaleFactor: 1.5 });
    await g.start();
    await g.reachTrap();
    await g.copyLink();
    await g.button('Get your API key').click();
    await g.button('Get it right now').click();
    await g.refuseRest();
    await g.page.setViewportSize({ width: 900, height: 600 });
    await g.page.setViewportSize({ width: 620, height: 480 });
    await g.toResult(`Trapped 2 out of ${levelsFrom(1)}.`);
    await g.noOverflow();
    await g.done();
  });

  for (const [name, from, to] of [
    ['a laptop window made narrow', { width: 1100, height: 700 }, { width: 600, height: 640 }],
    ['a phone turned upright', { width: 740, height: 360 }, { width: 360, height: 740 }],
    ['a phone turned sideways', { width: 360, height: 740 }, { width: 740, height: 360 }],
  ]) {
    test(`${name} during the film: nothing is covered or cut off`, async () => {
      const g = await open({ viewport: from }, { at: '#level-2' });
      await g.start();
      await g.button('Get your API key').click();
      await g.button('Get it right now').click();
      await g.refuseRest({ film: true });
      await g.page.waitForTimeout(2600);
      await g.page.setViewportSize(to);
      await g.page.waitForTimeout(1200);
      await g.noOverflow();
      await g.toResult(`Trapped 1 out of ${levelsFrom(2)}.`);
      await g.done();
    });
  }

  test('the address can name the level, in any form a phone makes of it; nonsense starts at the beginning', async () => {
    for (const [at, level] of [['?level=3', 3], ['?level=2', 2], ['#level-3', 3], ['#Level-3', 3], ['#level-3%3E', 3], ['?level=3&x=1#top', 3], ['?level=4', 4], ['?level=5', 5], ['?level=9', 1], ['?level=%3Cb%3E', 1], ['', 1]]) {
      const g = await open(PHONE, { at });
      assert.ok(await g.button(level === 1 ? 'Start' : `Start at level ${level}`).isVisible(), at);
      await g.start();
      assert.ok((await g.page.locator('main h1').textContent()).startsWith(`Level ${level}:`), at);
      await g.done();
    }
  });

  test('all scripts and styles carry the same version stamp', async () => {
    const context = await browser.newContext(PHONE);
    const page = await context.newPage();
    const stamps = new Set();
    page.on('request', (r) => /\.(js|css)(\?|$)/.test(r.url()) && stamps.add(new URL(r.url()).search));
    await page.goto(server.url);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    assert.equal(stamps.size, 1, [...stamps].join(' '));
    assert.match([...stamps][0], /^\?v=[0-9a-f]{10}$/);
    await page.goto(server.url);
    assert.equal(await page.locator('#version').textContent(), `Version ${[...stamps][0].slice(3)}`);
    await context.close();
  });
});
