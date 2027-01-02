// Joins the screens: start -> trap -> flip -> film -> control room.

import { wakeSound } from './alerts.js?v=4f5816a65a';
import { RULES, SIGNALS, TIMINGS } from './config.js?v=4f5816a65a';
import { copyDemoText } from './clipboard.js?v=4f5816a65a';
import { h, icon, reducedMotion } from './dom.js?v=4f5816a65a';
import { sendGift } from './gift.js?v=4f5816a65a';
import { endingOf, LEVELS, nextLevel, shuffleTiles } from './levels.js?v=4f5816a65a';
import { aftermath, doorTo } from './aftermath.js?v=4f5816a65a';
import { createFilm } from './film.js?v=4f5816a65a';
import { createIntro } from './intro.js?v=4f5816a65a';
import { canChoose, createViewChoice, isDesktopView, openAsDesktop } from './view.js?v=4f5816a65a';
import { createRoom } from './room.js?v=4f5816a65a';
import { createRound, currentStep, isAsking } from './round.js?v=4f5816a65a';
import { createSensor } from './sensor.js?v=4f5816a65a';
import { createTrapView } from './trap.js?v=4f5816a65a';

const app = document.getElementById('app');
const startScreen = document.getElementById('start');
const timers = { set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id) };
const now = () => performance.now();

let cleanup = () => {};

// Fields the player filled in on the way. The scammer shows them once, in level 5. They are
// never read, and they are emptied when the scammer's side opens or the page is left.
let held = [];
const letGo = () => {
  held.flatMap((x) => x.fields).forEach((el) => { el.value = ''; });
  held = [];
};
addEventListener('pagehide', letGo);

// A small screen, or a phone held sideways, gets the phone version.
const pickDevice = () =>
  !isDesktopView() && matchMedia('(max-width: 819px), (pointer: coarse) and (max-height: 500px)').matches ? 'phone' : 'laptop';

function show(el, side) {
  app.replaceChildren(el);
  document.documentElement.dataset.side = side;
  scrollTo(0, 0);
}

// What every website can see without asking. Shown on the page, never sent.
function aboutDevice(device) {
  let language = '';
  try {
    language = new Intl.DisplayNames(['en'], { type: 'language' }).of(navigator.language);
  } catch {
    // An old browser or an odd language tag: leave it out.
  }
  const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return [device === 'phone' || isDesktopView() ? 'Your phone' : 'Your computer', language, time].filter(Boolean).join(' · ');
}

// Eight digits, new every time. The mail in level 3 uses the first six.
const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 90000000 + 10000000);

// The levels follow each other without a break, as one visit to one page.
// The scammer's side opens once, after the last level.
function playStory(level) {
  wakeSound();
  letGo();
  playRound(level, null, []);
}

/**
 * after   how the level before ended, so that the story can go on from there
 * road    the button that ended it: each road has its own way into the next level
 * played  the finished rounds of this story
 */
function playRound(level, after, played, road = null) {
  cleanup();
  const device = pickDevice();
  const version = level.versions[device];

  let over = false;
  let copying = false;
  let early = null; // 'sent' | 'already', once the right photos have brought the file
  let frame = 0;
  const startedAt = now();

  const view = createTrapView({
    device, level, door: doorTo(aftermath(played)), loot: played.filter((p) => p.gave).map((p) => p.loot), timings: TIMINGS, onStep: takeStep, onPick: (open) => sensor.setPicking(open),
  });
  // The way out is the one that every page has: close it.
  const close = h('button', { type: 'button', class: 'trap__close', 'aria-label': 'Close this page', onclick: () => view.closeInfo() || round.callScam() }, icon('close', 24));
  const said = h('p', { class: 'sr-only', role: 'status' });
  const screen = h('main', { class: `trap trap--${device}`, 'data-look': level.look },
    h('h1', { class: 'sr-only' }, `Level ${level.number}: ${level.name}. Is this page real?`),
    view.el, close, said);

  const sensor = createSensor({
    doc: document, timings: TIMINGS, now, timers,
    onSignal: (signal, data) => round.signal(signal, data),
  });

  const round = createRound({
    version, shuffle: () => shuffleTiles(Math.random), after, about: aboutDevice(device), given: played.map((p) => p.gave).filter(Boolean), road, code: newCode(), rules: RULES, timings: TIMINGS, now, timers,
    onChange(state, event) {
      view.update(state);
      view.tick(state, event.t);
      if (state.outcome) finish();
      else if (state.busy) sensor.suspend();
      else if (event.type === 'step' || event.type === 'ready') sensor.stepReady(isAsking(state));
    },
  });

  async function takeStep(id, data = {}) {
    if (over || copying || currentStep(round.state)?.id !== id || round.state.busy) return;
    if (view.refuses(id, data.choice)) return;
    const fastMs = sensor.stepTaken();
    const take = (extra) => {
      // The step comes first, then the scammer notices how quick it was.
      if (round.step(id, extra) && fastMs !== null) round.signal(SIGNALS.FAST, { ms: fastMs });
      // The photos are right: the file comes with this very tap, which is when browsers allow it.
      if (id === 'images' && version.onImages && !round.state.retry) early = sendGift(version.onImages);
    };
    if (id !== 'copy') {
      take({ ...data, ...view.answer(id) });
      return;
    }
    // This runs straight from the player's tap, which is when browsers allow it.
    copying = true;
    const clipboard = await copyDemoText({ clipboard: navigator.clipboard, waitMs: TIMINGS.clipboardWaitMs });
    copying = false;
    take({ clipboard });
  }

  // Windows keeps Win + R for itself: a website never sees the R. But it does
  // see the Windows key, and that is enough to open the Run box drawn here.
  const onKey = (e) => {
    if (e.key === 'Meta' && !e.repeat && currentStep(round.state)?.id === 'open_run') takeStep('open_run', { key: true });
  };
  document.addEventListener('keydown', onKey);

  const paint = () => {
    view.tick(round.state, now() - startedAt);
    frame = requestAnimationFrame(paint);
  };
  const stop = () => {
    over = true;
    cancelAnimationFrame(frame);
    sensor.stop();
    document.removeEventListener('keydown', onKey);
    round.dispose();
  };

  function finish() {
    if (over) return;
    stop();
    const size = { width: view.el.offsetWidth, height: view.el.offsetHeight };
    close.setAttribute('aria-disabled', 'true');
    const trapped = round.state.outcome === 'trapped';
    const ending = trapped ? endingOf(version, round.state.choice) : null;
    const picture = ending?.gift;
    const gift = picture && picture === version.onImages && early ? early : picture ? sendGift(picture) : null;
    const loot = trapped ? view.loot(round.state.choice) : [];
    held.push(...loot);
    const rounds = [...played, {
      loot, device, level, events: round.events, size, gift, early, gave: ending?.gave, startedAt, offset: startedAt - (played[0]?.startedAt ?? startedAt),
    }];
    const following = nextLevel(level);
    if (!trapped) {
      screen.classList.add('is-closed');
      said.textContent = 'Page closed.';
    }
    const goOn = () => (following ? playRound(following, round.state.outcome, rounds, trapped ? round.state.choice : null) : openOtherSide(rounds, screen));
    // Some traps go on for a moment: the player sees what the scammer does now.
    const stopEnding = trapped ? view.playEnding(round.state.choice, { timers, onDone: goOn, state: round.state }) : null;
    if (stopEnding) {
      cleanup = stopEnding;
      return;
    }
    const id = timers.set(goOn, trapped ? TIMINGS.endHoldMs : TIMINGS.calledHoldMs);
    cleanup = () => timers.clear(id);
  }

  cleanup = stop;
  view.update(round.state);
  show(screen, 'player');
  sensor.start();
  // Some levels ask for the unsafe thing from the first moment.
  sensor.stepReady(isAsking(round.state));
  frame = requestAnimationFrame(paint);
  view.el.querySelector('.is-next').focus({ preventScroll: true });
}

// The other side of the page: first the film about what the player gave away, then the
// control room. Who gave nothing sees no film.
async function openOtherSide(rounds, from) {
  letGo();
  const scenes = aftermath(rounds);
  if (scenes.length === 0) {
    await turnTo(createTheRoom(rounds), from);
    return;
  }
  await turnTo(createFilm({
    scenes, timers, now, sceneMs: TIMINGS.filmSceneMs,
    onDone() {
      cleanup();
      const room = createTheRoom(rounds);
      cleanup = room.dispose;
      show(room.el, 'scammer');
      room.play();
    },
  }), from);
}

const createTheRoom = (rounds) => createRoom({ rounds, timings: TIMINGS, timers, onAgain: () => playStory(LEVELS[0]) });

async function turnTo(side, from) {
  let gone = false;
  cleanup = () => {
    gone = true;
    side.dispose();
  };
  await flip(from, () => show(side.el, 'scammer'), side.el);
  if (!gone) side.play();
}

// The flip: the page turns edge-on, the other side takes its place, and it turns open.
async function flip(from, swap, to) {
  const half = TIMINGS.flipMs / 2;
  const turn = async (el, frames, easing) => {
    if (typeof el.animate !== 'function') return;
    const animation = el.animate(frames, { duration: half, easing, fill: 'both' });
    // The timeout is a safety net: a hidden tab may never finish an animation.
    await Promise.race([animation.finished.catch(() => {}), new Promise((r) => setTimeout(r, half + 250))]);
    animation.cancel();
  };
  if (reducedMotion()) {
    swap();
    return;
  }
  document.documentElement.classList.add('is-flipping');
  await turn(from, [
    { transform: 'perspective(1400px) rotateY(0deg) scale(1)' },
    { transform: 'perspective(1400px) rotateY(-90deg) scale(.82)' },
  ], 'cubic-bezier(.6,0,.9,.5)');
  swap();
  await turn(to, [
    { transform: 'perspective(1400px) rotateY(90deg) scale(.82)' },
    { transform: 'perspective(1400px) rotateY(0deg) scale(1)' },
  ], 'cubic-bezier(.1,.5,.3,1)');
  document.documentElement.classList.remove('is-flipping');
}

// If our own code breaks, the player gets a way out, not a dead page.
// Errors from browser add-ons and from the browser itself also arrive here.
// They do not stop the game, so they are left alone.
const ownCode = new URL('.', import.meta.url).href;

function showProblem(error, where) {
  if (!String(where).includes(ownCode)) return;
  cleanup();
  const place = String(where).match(/([\w-]+\.js)[^:]*:(\d+)/);
  show(h('main', { class: 'problem' },
    h('h1', {}, 'Something went wrong in the game.'),
    h('p', {}, 'Nothing happened to your device. Reload the page to start again.'),
    h('button', { type: 'button', class: 'btn btn--main', onclick: () => location.reload() }, 'Reload'),
    h('p', { class: 'problem__code' }, `For the developer: ${error?.message ?? error}${place ? ` (${place[1]}, line ${place[2]})` : ''}`)), 'player');
}
addEventListener('error', (e) => showProblem(e.error ?? e.message, `${e.filename}:${e.lineno}`));
addEventListener('unhandledrejection', (e) => showProblem(e.reason, e.reason?.stack));

const startButton = document.getElementById('start-button');
startScreen.querySelector('.start__art').append(createIntro());

// Fetch the nine photos while the player reads the start screen.
new Image().src = 'img/tiles.jpg';

// ?level=3 starts the story there, for testing. #level-3 works too. Anything else
// starts at the beginning. Only the digit is used. The ?level form is the safer one:
// it is a new address, so the browser cannot answer with an old copy of the page.
const firstLevel = () => {
  const asked = new URLSearchParams(location.search).get('level')?.match(/^\d/)?.[0] ?? location.hash.match(/^#level-?(\d)/i)?.[1];
  return LEVELS.find((l) => String(l.number) === asked) ?? LEVELS[0];
};
const showFirstLevel = () => {
  const level = firstLevel();
  startButton.textContent = level === LEVELS[0] ? 'Start' : `Start at level ${level.number}`;
};
addEventListener('hashchange', showFirstLevel);
showFirstLevel();
const choice = createViewChoice({
  onPick: async (kind) => {
    wakeSound(); // needs the tap itself, and the page may take a moment to be drawn anew
    if (kind === 'desktop') await openAsDesktop();
    playStory(firstLevel());
  },
});
startScreen.append(choice.el);
startButton.addEventListener('click', () => (canChoose() ? choice.open() : playStory(firstLevel())));
// Shows which version is open, so that an old copy from the cache is easy to spot.
document.getElementById('version').textContent = `Version ${new URL(import.meta.url).searchParams.get('v') ?? 'preview'}`;
startButton.disabled = false;
startScreen.classList.add('is-ready');
