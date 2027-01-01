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
const OK_TEXT = 'TRAPCHA-DEMO-TEXT';
const PHOTO = { name: 'my-own-photo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not really a picture') };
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
    async start() {
      await page.getByRole('button', { name: /^Start( at level \d)?$/ }).click();
      await page.locator('main.trap').waitFor();
    },
    // Say no to every level that is left, up to the scammer's side.
    async refuseRest() {
      const room = page.locator('main.room');
      const call = page.locator('main.trap .btn--scam:not([aria-disabled])');
      for (;;) {
        await call.or(room).first().waitFor({ timeout: 25_000 });
        if (await room.count()) break;
        await call.click();
      }
    },
    async noOverflow() {
      const [wide, view] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
      assert.ok(wide <= view, `page is ${wide}px wide on a ${view}px screen`);
    },
    // Goes on to the result. Levels that start on the way are called a scam at once.
    async toResult(title) {
      await this.refuseRest();
      await page.getByRole('button', { name: 'Skip to result' }).click();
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

describe('TrapCHA in a browser', { concurrency: 9 }, () => {
  test('laptop: trapped with the on-screen buttons, full replay, play again', async () => {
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

    await g.button('Get your API key').waitFor();
    await g.button('This is a scam').click();
    await g.refuseRest();

    // Let the replay run by itself, without skipping.
    await g.button('Speed up').click();
    await g.noOverflow();
    await g.page.locator('.result__title').waitFor({ timeout: 25_000 });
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

    // A second trap in the same visit sends no second file.
    await g.reachTrap();
    await g.follow('copy', 'open_run', 'paste', 'run');
    await g.toResult(`Trapped 1 out of ${levelsFrom(1)}.`);
    assert.match(await g.page.locator('.after').textContent(), /No new file this time\./);
    assert.equal(g.downloads.length, 1);
    assert.ok(await g.page.locator('.gift img').evaluate((img) => img.decode().then(() => img.naturalWidth > 500)));
    await g.done();
  });

  for (const [button, note] of [['Allow', 'In a real scam, that tap could start a download.'], ['Block', 'You tapped Block, but the page itself drew that box']]) {
    test(`phone: ${button} ends in the trap, and only the one picture arrives`, async () => {
      const g = await open(PHONE);
      await g.start();
      await g.reachTrap();
      await g.page.evaluate(() => { Notification.requestPermission = () => { throw new Error('real permission asked'); }; });
      await g.button(button).click();
      await g.page.getByText('Downloading file…').first().waitFor();
      await g.button('Get your API key').waitFor();
      await g.button('This is a scam').click();
      await g.refuseRest();
      await g.page.locator('.after li').last().waitFor({ timeout: 25_000 });
      assert.equal(await g.page.locator('.result__title').isVisible(), false, 'the console comes before the result');
      assert.ok(await g.page.getByText(`tap received: ${button}`).isVisible());
      assert.ok(await g.page.getByText('It is only a picture, and safe to open.').isVisible());
      assert.equal(g.downloads.length, 1, 'the surprise came by itself');
      assert.deepEqual(await readFile(await g.downloads[0].path()), await readFile(new URL(`../../img/${GIFT}`, import.meta.url)));
      assert.ok(g.page.url().endsWith('/trapcha/'), 'the game was not replaced');
      await g.button('Skip to result').click();
      assert.equal(await g.page.locator('.result__title').textContent(), `Trapped 1 out of ${levelsFrom(1)}.`);
      assert.ok((await g.page.locator('.report__note >> nth=0').textContent()).includes(note));
      assert.equal((await notes(g.page)).at(-1), `Victim tapped ${button}. Done.`);
      await g.noOverflow();
      await g.done();
    });
  }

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
      await g.button('This is a scam').click();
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
      await g.button('This is a scam').click();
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
      for (const el of await g.page.locator('.trick, .verdict .btn').all()) {
        const box = await el.boundingBox();
        assert.ok(box.y >= 0 && box.y + box.height <= size.viewport.height, 'inside the screen');
      }
      const covered = await g.page.locator('.trick--crowd').evaluate((el) => {
        const r = el.getBoundingClientRect();
        return !el.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 4));
      });
      assert.equal(covered, false, 'the trick can be seen');

      await g.button('This is a scam').click();
      await g.toResult('You got away.');
      const lines = await notes(g.page);
      assert.ok(lines.includes('Victim paused, so I started the timer.'));
      assert.ok(lines.includes('Victim paused again, so I showed a crowd.'));
      assert.equal(lines.at(-1), 'Victim called it a scam.');
      assert.ok(await g.page.getByText(/You called it a scam \d+ seconds? after the timer appeared\./).isVisible());
      await g.done();
    });
  }

  test('the timer runs out and the player can still choose', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.reachTrap();
    await g.page.getByText('Time is up. You can still choose.').waitFor({ timeout: 23_000 });
    assert.ok(await g.step('permission').isVisible());
    await g.button('This is a scam').click();
    await g.toResult('You got away.');
    assert.ok((await notes(g.page)).includes('My timer hit zero. Nothing happened.'));
    await g.done();
  });

  test('"Looks fine, continue" follows the page, but does not solve the images', async () => {
    const g = await open(LAPTOP);
    await g.start();
    const go = async (id) => {
      await g.step(id).waitFor();
      await g.button('Looks fine, continue').click();
    };
    await go('tick');
    await go('images');
    await g.page.getByText('Try again. All images with a').waitFor();
    for (const id of ['bike-orange', 'bike-teal', 'bike-street']) await g.tile(id).click();
    for (const id of ['images', 'copy', 'run']) await go(id);
    await g.toResult(`Trapped 1 out of ${levelsFrom(1)}.`);
    await g.done();
  });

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
    await g.button('This is a scam').click();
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
      const [scam, fine] = document.querySelectorAll('.verdict .btn');
      for (let i = 0; i < 5; i += 1) { scam.click(); fine.click(); }
    });
    await g.toResult('You got away.');
    const lines = await notes(g.page);
    assert.equal(lines.filter((l) => l.includes('copied')).length, 1);
    assert.equal(lines.filter((l) => l.includes('scam')).length, 1);
    await g.done();
  });

  test('reduced motion: no spinning flip, same game', async () => {
    const g = await open({ ...PHONE, reducedMotion: 'reduce' });
    await g.page.evaluate(() => { Element.prototype.animate = () => { throw new Error('animated'); }; });
    await g.start();
    await g.button('This is a scam').click();
    await g.toResult('You got away.');
    assert.equal(g.downloads.length, 0, 'no file for those who get away');
    assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /before the page asked for anything unusual/);
    await g.done();
  });

  for (const [width, height] of [[360, 560], [360, 740], [412, 780], [768, 1000], [820, 620], [1280, 600], [1920, 950], [740, 340]]) {
    test(`${width}x${height}: choices and safety label visible, 44px or more, no sideways scroll`, async () => {
      const g = await open({ viewport: { width, height }, ...(width < 800 ? { isMobile: true, hasTouch: true } : {}) });
      await g.noOverflow();
      const start = await g.button('Start').boundingBox();
      assert.ok(start.y >= 0 && start.y + start.height <= height, 'Start is on the first screen');
      await g.start();
      await g.reachTrap();
      await g.step(width < 820 ? 'permission' : 'copy').waitFor();
      await g.noOverflow();
      for (const el of [g.button('This is a scam'), g.button('Looks fine, continue'), g.page.getByText('Safe simulation', { exact: true })]) {
        const box = await el.boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height);
      }
      const small = await g.page.locator('main button:visible').evaluateAll((all) => all.filter((b) => b.getBoundingClientRect().height < 43.9).map((b) => b.textContent));
      assert.deepEqual(small, []);
      await g.button('This is a scam').click();
      await g.button('Get your API key').waitFor();
      await g.noOverflow();
      await g.button('This is a scam').click();
      await g.button('Use chat app').waitFor();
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
    await g.button('Allow').click();
    await g.button('Get your API key').click();
    assert.equal(await g.page.locator('main.room').count(), 0, 'no scammer screen between the levels');
    await g.page.getByText('You are in the queue').waitFor();
    assert.ok(await g.page.getByText('1,482').first().isVisible());
    await g.button('Get it right now').click();
    await g.page.getByText('Downloading api-key-generator.apk…').first().waitFor();
    await g.toResult(`Trapped 2 out of ${levelsFrom(1)}.`);
    assert.deepEqual(g.downloads.map((d) => d.suggestedFilename()), [GIFT, 'api-key-generator.apk.jpg']);
    assert.deepEqual(await readFile(await g.downloads[1].path()), await readFile(new URL('../../img/key-generated.jpg', import.meta.url)));
    assert.match(await g.page.locator('.report__lesson >> nth=0').textContent(), /Real API keys come only from the official site/);
    const lines = await notes(g.page, 2);
    assert.equal(lines[0], 'Victim is still on my page.');
    assert.equal(lines.at(-1), 'Victim could not wait. Done.');
    assert.equal(await g.page.locator('.trust__bar .is-on').count(), LEVELS.at(-1).trust);
    assert.equal((await notes(g.page, 1)).at(-1), 'Victim tapped Allow. Done.');
    const times = await g.page.locator('.note time').allTextContents();
    assert.deepEqual(times, [...times].sort(), 'one clock for the whole story');
    assert.equal(await g.page.locator('.report').count(), LEVELS.length);
    await g.noOverflow();
    await g.button('Play again').click();
    await g.page.getByRole('checkbox', { name: 'I am not a robot' }).waitFor();
    await g.done();
  });

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`${name}: waiting runs the line down and leads to the second site; its login is made up`, async () => {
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
      assert.ok(g.page.url().endsWith('/trapcha/#level-2'), 'the real address never changes');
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
      await fields[1].press('Enter');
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
    await g.button('Block').click();
    await g.button('Get your API key').click();
    await g.button('Get it right now').click();
    await g.toResult(`Trapped 2 out of ${levelsFrom(1)}.`);
    await g.button('Play again').click();
    await g.button('This is a scam').click();
    await g.page.getByText('We removed the check.').waitFor();
    await g.button('Get your API key').click();
    await g.button('Wait').click();
    await g.button('Sign in').click({ timeout: 8000 });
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
        await g.page.waitForTimeout(400);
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
      await g.button('This is a scam').click();
      await g.toResult('You got away.');
      assert.ok((await notes(g.page, 2)).includes('Victim was leaving, so I said “You will lose your place”.'));
      await g.done();
    });
  }

  // ----- Level 3 -----

  const CODE_LABEL = 'Enter the code to link a new device';
  // Counts how often the page asks the phone to buzz.
  const countBuzz = () => {
    window.buzzes = 0;
    Navigator.prototype.vibrate = () => { window.buzzes += 1; return true; };
  };
  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    test(`${name}: the chat app road: number, code, then the chat sends messages by itself; nothing typed is kept`, async () => {
      const g = await open(size, { at: '#level-3', init: countBuzz });
      await g.start();
      await g.button('Use chat app').click();
      assert.ok(await g.page.getByText('Enter your mobile number first.').isVisible(), 'an empty number is refused');
      await g.button('Looks fine, continue').click();
      const number = g.page.getByLabel('Mobile number', { exact: true });
      assert.ok(await number.isEditable(), 'also by the other button');
      await g.page.getByLabel('Country').selectOption('Nepal +977');
      await number.fill('any-text-1');
      await g.button('Use chat app').click();
      await g.page.getByText('Creating your code…').waitFor();
      await g.page.getByText('Confirm in your chat app').waitFor();
      assert.equal(await number.inputValue(), 'any-text-1', 'the player sees the own number again');
      assert.equal(await number.isEditable(), false);
      const ask = g.page.getByRole('button', { name: /Link a new device/ });
      assert.equal(await ask.isVisible(), false, 'the message needs a moment');
      await ask.waitFor();
      assert.equal(await g.page.evaluate(() => window.buzzes), 1);
      assert.equal(await g.page.title(), '(1) New message');
      await ask.click();
      const code = g.page.getByLabel(CODE_LABEL);
      await code.waitFor();
      assert.ok(!(await g.page.title()).includes('New message'), 'the tab is calm again');
      assert.ok(await code.evaluate((el) => el === document.activeElement), 'ready to type');
      assert.ok(await g.page.getByText('K7MQ-2XWD').isVisible(), 'the code stays on screen while typing');
      for (const wrong of ['', 'wrong', 'K7MQ-2XW']) {
        await code.fill(wrong);
        await g.button('Confirm').click();
        assert.ok(await g.page.getByText('That code is not right. Type the code from the page.').isVisible());
      }
      await g.button('Cancel').click();
      assert.equal(await code.isVisible(), false);
      await ask.click();
      await code.fill(' k7mq2xwd ');
      await code.press('Enter');
      await g.page.getByText('Confirmed. Opening your AI…').waitFor();
      assert.equal(await g.page.evaluate(() => [...document.querySelectorAll('input')].map((i) => i.value).join('')), '');
      await g.page.getByRole('button', { name: /Mom.*Why\? What happened\?/ }).click();
      const mine = g.page.locator('main.trap .thread .is-me');
      assert.deepEqual((await mine.allTextContents()).map((x) => x.replace('Sent from another computer', '')), ['Yes Mom', 'Mom, I need ₹5,000', 'It is urgent, please'], 'sent in the name of the player');
      await g.page.getByText('OK. Sending it now.').waitFor();
      await g.page.getByText('You sent me a free AI link. Is it real?').waitFor();
      assert.equal(await mine.count(), 5);
      assert.equal(await g.page.getByText('Sent from another computer').count(), 4, 'every message but the own one says where it came from');
      await g.noOverflow();
      await g.toResult(`Trapped 1 out of ${levelsFrom(3)}.`);
      const kept = await g.page.evaluate(async () => document.documentElement.outerHTML + JSON.stringify({ ...localStorage, ...sessionStorage }) + document.cookie + location.href);
      assert.ok(!kept.includes('any-text-1'));
      assert.equal(g.downloads.length, 0);
      assert.ok(!(await g.page.title()).includes('New message'));
      const lines = await notes(g.page, 3);
      for (const line of ['I showed them a code.', 'Victim closed the chat app.']) assert.ok(lines.includes(line), line);
      assert.equal(lines.at(-1), 'Victim typed my code. Done.');
      await g.done();
    });

    test(`${name}: the SMS road takes only the code from the message, and the player is locked out`, async () => {
      const g = await open(size, { at: '#level-3', init: countBuzz });
      await g.start();
      await g.page.getByLabel('Mobile number', { exact: true }).fill('1');
      await g.button('Use chat app').click();
      await g.button('Change').click({ timeout: 4000 });
      await g.button('Code by SMS').click();
      await g.page.getByText(/is your chat app login code\. Do not share it with anyone\./).waitFor();
      assert.ok(await g.page.getByText(/Resend in 00:\d\d/).isVisible());
      const code = g.page.getByLabel('6-digit code', { exact: true });
      await code.fill('123456');
      await g.button('Verify and unlock').click();
      assert.ok(await g.page.getByText('That code is not right. Type the 6 digits from the message.').isVisible());
      await code.fill('');
      await code.pressSequentially('482913');
      assert.deepEqual(await code.evaluate((el) => [el.scrollLeft, el.parentElement.scrollLeft]), [0, 0], 'the six boxes do not move');
      await g.button('Looks fine, continue').click();
      await g.page.getByRole('button', { name: /You were logged out/ }).click();
      await g.button('Log in again').click();
      await g.page.getByText(/Login blocked\./).waitFor();
      await g.page.getByText('I sent the ₹5,000. Did you get it?').waitFor();
      await g.toResult(`Trapped 1 out of ${levelsFrom(3)}.`);
      assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /it said not to share it/);
      assert.equal((await notes(g.page, 3)).at(-1), 'Victim gave me the code. Done.');
      await g.done();
    });
  }

  test('every level in one visit: everything worked on the player, also without opening the last message', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.reachTrap();
    await g.button('Allow').click();
    await g.button('Get your API key').click();
    await g.button('Get it right now').click();
    await g.page.getByText('You have your key.').waitFor();
    await g.page.getByLabel('Mobile number', { exact: true }).fill('0');
    await g.button('Code by SMS').click();
    await g.page.getByLabel('6-digit code', { exact: true }).fill('482913');
    await g.button('Verify and unlock').click();
    await g.page.getByText('You are logged out').waitFor({ timeout: 9000 });
    await g.page.getByText('Someone opened your account on another device.').waitFor({ timeout: 12_000 });
    await g.page.getByLabel(/^Selfie only/).setInputFiles(PHOTO);
    await g.button('Make my resume').click({ timeout: 20_000 });
    await g.page.getByText('Thank you.', { exact: true }).waitFor({ timeout: 20_000 });
    const said = await g.page.locator('main.trap .say--item').allTextContents();
    assert.deepEqual(said, ['You tapped the box I drew.', 'You took my fake app.', 'You gave me your chat account.', 'You gave me your face.'], 'exactly what this player gave away');
    await g.toResult('You got trapped.');
    assert.ok(await g.page.getByText(`All ${LEVELS.length} levels worked on you.`).isVisible());
    assert.equal((await notes(g.page, 3))[0], 'Victim has my key, but no AI.');
    await g.done();
  });

  test('"Resend code" brings the message again', async () => {
    const g = await open(PHONE, { at: '#level-3', init: countBuzz });
    await g.start();
    await g.page.getByLabel('Mobile number', { exact: true }).fill('1');
    await g.button('Code by SMS').click();
    const message = g.page.getByText(/is your chat app login code/);
    await message.waitFor();
    await g.button('Resend code').click({ timeout: 32_000 });
    assert.equal(await message.isVisible(), false);
    await message.waitFor();
    assert.equal(await g.page.evaluate(() => window.buzzes), 2);
    assert.ok(await g.page.getByText(/Resend in 00:(30|29|28)/).isVisible());
    await g.button('This is a scam').click();
    await g.toResult('You got away.');
    await g.done();
  });

  for (const [name, viewport] of Object.entries({ phone: PHONE.viewport, 'short phone': { width: 360, height: 560 }, 'phone held sideways': { width: 740, height: 340 }, laptop: LAPTOP.viewport, 'small laptop': { width: 820, height: 620 } })) {
    for (const road of ['chat app', 'SMS']) {
      test(`level 3, ${name}, ${road}: what the player needs is on screen together, with the tricks on`, async () => {
        const g = await open({ viewport, ...(viewport.width < 800 ? { isMobile: true, hasTouch: true } : {}) }, { at: '#level-3' });
        await g.start();
        await g.page.getByText('keys activated in the last hour').waitFor({ timeout: 13_000 });
        await g.page.getByLabel('Mobile number', { exact: true }).fill('98765 43210');
        await g.button(road === 'SMS' ? 'Code by SMS' : 'Use chat app').click();
        // Everything named here must be on screen, and nothing may lie over it.
        const check = async (selector) => {
          await g.page.waitForTimeout(450);
          const bad = await g.page.locator(`main.trap :is(${selector}, .verdict .btn)`).evaluateAll((all) => all.filter((el) => el.offsetParent).filter((el) => {
            const r = el.getBoundingClientRect();
            const at = (x, y) => el.contains(document.elementFromPoint(x, y));
            return r.height === 0 || !at(r.x + r.width / 2, r.top + 4) || !at(r.x + r.width / 2, r.bottom - 4) || r.right > innerWidth;
          }).map((el) => el.textContent || el.className));
          assert.deepEqual(bad, []);
        };
        const inCard = () => g.page.locator('main.trap .phone__change:visible').first().evaluate((el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= el.closest('.check').getBoundingClientRect().right);
        if (road === 'SMS') {
          await g.page.getByText(/is your chat app login code/).waitFor();
          assert.ok(await inCard(), 'Change stays inside the card');
          await check('.notice, .otp__cells, .otp > .alert__btn, .phone__row input');
        } else {
          const ask = g.page.getByRole('button', { name: /Link a new device/ });
          await ask.waitFor();
          assert.ok(await inCard(), 'Change stays inside the card');
          await check('.notice, .bigcode strong');
          await ask.click();
          await g.page.getByLabel(CODE_LABEL).fill('no');
          await g.page.getByLabel(CODE_LABEL).press('Enter');
          await check('.bigcode strong, .typed__code, .typed__hint:not(:empty), .chat .alert__btn, .trick');
        }
        await g.page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientY: -2 })));
        await g.page.getByText('Do not leave. Your AI is still locked.').first().waitFor();
        await g.noOverflow();
        await g.button('This is a scam').click();
        await g.toResult('You got away.');
        assert.ok((await notes(g.page, 3)).includes('Victim was leaving, so I said “Your AI is still locked”.'));
        await g.done();
      });
    }
  }

  // ----- Level 4 -----

  for (const [name, size] of Object.entries({ phone: PHONE, laptop: LAPTOP })) {
    for (const [road, label, choice, amount] of [['College ID', /^College ID/, 'ID', '₹50,000'], ['Selfie only', /^Selfie only/, 'face', '₹30,000']]) {
      test(`level 4, ${name}, ${road}: a photo is needed, never read, and comes back on a loan`, async () => {
        const init = () => {
          // Nothing may look into the file.
          const no = () => { throw new Error('the photo was read'); };
          for (const way of ['arrayBuffer', 'text', 'stream', 'slice']) Blob.prototype[way] = no;
          FileReader.prototype.readAsDataURL = no;
          FileReader.prototype.readAsArrayBuffer = no;
          URL.createObjectURL = no;
        };
        const g = await open(size, { at: '?level=4', init });
        await g.start();
        await g.button('Looks fine, continue').click();
        assert.ok(await g.page.getByText('Choose College ID or Selfie only.').isVisible(), 'not without a photo');
        // One tap opens the real picker of the browser. Waiting in it is not a pause.
        const picker = g.page.waitForEvent('filechooser');
        await g.page.getByLabel(label).click();
        const chooser = await picker;
        await g.page.waitForTimeout(4600);
        assert.equal(await g.page.locator('.trick:visible').count(), 0, 'no tricks behind the picker');
        // From here on the player does nothing more.
        await chooser.setFiles(PHOTO);
        await g.page.getByText('Checking…').first().waitFor();
        await g.page.getByText('Verified. Opening your AI…').waitFor();
        await g.page.getByText(`${amount} loan approved`).waitFor();
        assert.ok(await g.page.getByText(`${amount} loan approved`).isVisible());
        const proof = await g.page.locator('main.trap .loan__proof input').evaluate((el) => [el.files[0].name, getComputedStyle(el).opacity, el.getBoundingClientRect().width > 80]);
        assert.deepEqual(proof, [PHOTO.name, '1', true], 'the player finds the own photo on the form');
        await g.button('I did not take this loan').click();
        await g.page.getByText(/matches our records\. The loan stays in your name\./).waitFor();
        await g.page.getByText('Welcome! Your new account ending 4471 is open.').waitFor();
        await g.noOverflow();
        await g.toResult(`Trapped 1 out of ${levelsFrom(4)}.`);
        const kept = await g.page.evaluate(() => document.documentElement.outerHTML + [...document.querySelectorAll('input[type=file]')].map((i) => i.files.length).join(''));
        assert.ok(!kept.includes(PHOTO.name));
        assert.equal((await notes(g.page, 4)).at(-1), `Victim gave me their ${choice}. Done.`);
        assert.match(await g.page.locator('.report__note >> nth=0').textContent(), /your own account is empty/);
        await g.done();
      });
    }
  }

  test('level 4: the number of the card is enough, and is emptied too', async () => {
    const g = await open(PHONE, { at: '?level=4' });
    await g.start();
    await g.button('No photo? Type your ID number').click();
    await g.button('Back').click();
    await g.button('No photo? Type your ID number').click();
    await g.button('Submit').click();
    assert.ok(await g.page.getByText('Type your ID number first.').isVisible());
    await g.page.getByLabel('ID number').fill('any-number-7');
    await g.page.getByLabel('ID number').press('Enter');
    await g.page.getByText('₹50,000 loan approved').waitFor({ timeout: 10_000 });
    assert.equal(await g.page.locator('main.trap .loan__proof input').inputValue(), 'any-number-7');
    await g.toResult(`Trapped 1 out of ${levelsFrom(4)}.`);
    assert.ok(!(await g.page.content()).includes('any-number-7'));
    await g.done();
  });

  for (const [name, viewport] of Object.entries({ phone: PHONE.viewport, 'short phone': { width: 360, height: 560 }, 'phone held sideways': { width: 740, height: 340 }, laptop: LAPTOP.viewport, 'small laptop': { width: 820, height: 620 } })) {
    test(`level 4, ${name}: everything fits with the timer on, then the player escapes`, async () => {
      const g = await open({ viewport, ...(viewport.width < 800 ? { isMobile: true, hasTouch: true } : {}) }, { at: '?level=4' });
      await g.start();
      await g.page.getByText('Your key expires in').waitFor({ timeout: 7000 });
      for (const typed of [false, true]) {
        if (typed) await g.button('No photo? Type your ID number').click();
        await g.page.waitForTimeout(300);
        const bad = await g.page.locator('main.trap :is(.way, .phone__change, .prove .alert__btn, .prove .site__field, .trick--timer, .verdict .btn)').evaluateAll((all) => all.filter((el) => el.offsetParent).filter((el) => {
          const box = el.getBoundingClientRect();
          const at = (y) => el.contains(document.elementFromPoint(box.x + box.width / 2, y));
          return !at(box.top + 4) || !at(box.bottom - 4) || box.height < 40;
        }).map((el) => el.textContent || el.className));
        assert.deepEqual(bad, []);
        await g.noOverflow();
      }
      await g.page.evaluate(() => document.dispatchEvent(new MouseEvent('mouseout', { clientY: -2 })));
      await g.page.getByText('Do not leave. Your AI will stay locked.').first().waitFor();
      await g.button('This is a scam').click();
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
      await g.page.waitForTimeout(400);
      const hidden = await g.page.locator('main.trap :is(.ai__idea, .ai__send, .ai__field, .say, .verdict .btn)').evaluateAll((all) => all.filter((el) => {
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

  test('level 5: those who said no to everything can still say no', async () => {
    const g = await open(PHONE);
    await g.start();
    for (const step of ['I am not a robot', 'Get your API key', 'Use chat app', 'Selfie only']) {
      await g.page.getByText(step).first().waitFor();
      await g.button('This is a scam').click();
    }
    await g.page.getByText('Hi! No more checks.').waitFor();
    await g.page.getByText('students are chatting now').waitFor({ timeout: 10_000 });
    await g.button('This is a scam').click();
    await g.toResult('You got away.');
    assert.equal(await g.page.locator('.report--away').count(), 5);
    await g.done();
  });

  test('if our code breaks, the player gets a clear way out and a line to report', async () => {
    const g = await open(PHONE);
    await g.start();
    await g.page.evaluate(() => {
      const filename = new URL('js/room.js?v=1', location.href).href;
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
    await g.button('This is a scam').click();
    await g.toResult('You got away.');
    await g.done();
  });

  test('a small laptop window, with Windows scaling, plays to the end', async () => {
    const g = await open({ viewport: { width: 739, height: 522 }, deviceScaleFactor: 1.5 });
    await g.start();
    await g.reachTrap();
    await g.button('Allow').click();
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
    test(`${name} before the replay: nothing is covered or cut off`, async () => {
      const g = await open({ viewport: from }, { at: '#level-2' });
      await g.start();
      await g.button('Get your API key').click();
      await g.button('Get it right now').click();
      await g.refuseRest();
      await g.page.setViewportSize(to);
      await g.page.waitForTimeout(1200);
      await g.noOverflow();
      await g.button('Speed up').click({ timeout: 3000 });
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
