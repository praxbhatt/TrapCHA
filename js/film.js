// The film after level 5. Two sides at once: the real page, which runs again from the events
// of the player's own rounds, and the scammer's screen next to it. A camera follows the taps,
// and whatever the player gives flies over to the other side.
//
// What happens is written in js/director.js. The scammer's screen is js/parts/rig.js. The page
// is the same view as in the game (js/trap.js), so the film shows the very screens the player saw.

import { feel } from './alerts.js?v=18ffa5afac';
import { direct, PERMISSIONS } from './director.js?v=18ffa5afac';
import { h, icon, reducedMotion } from './dom.js?v=18ffa5afac';
import { createRig, snow } from './parts/rig.js?v=18ffa5afac';
import { initialState, reduce } from './round.js?v=18ffa5afac';
import { createTrapView } from './trap.js?v=18ffa5afac';

const NAMES = { contacts: 'Contacts', messages: 'Messages', photos: 'Photos', camera: 'Camera', calls: 'Calls', location: 'Location' };
const SIGNS = { file: 'arrow', key: 'key', link: 'link', chat: 'chat', face: 'face', card: 'card', mail: 'mail', lock: 'lock' };
const FIELDS = { mail: 'input[type=email]', password: 'input[type=password]', phone: 'input[type=tel]', code: '.otp__field', id: '.prove .site__field' };
const TITLE_MS = 2300;

/** Returns null when this player gave nothing. onDone runs once. */
export function createFilm({ rounds, timings, timers, now, onDone }) {
  const shots = direct(rounds);
  if (shots.length === 0) return null;
  const still = reducedMotion();

  // --- the two sides ---
  const world = h('div', { class: 'site__world' });
  const over = h('div', { class: 'site__over' });
  const hand = h('div', { class: 'hand', hidden: true });
  const subtitle = h('p', { class: 'film__cap', role: 'status' });
  const where = h('span', {}, 'ai-student-pass.example');
  const glass = h('div', { class: 'site__glass' }, world, over, hand);
  const site = h('section', { class: 'filmsite', 'aria-label': 'Your side: the page, played again' },
    h('p', { class: 'pane__tag' }, h('span', {}, 'You'), h('span', { class: 'pane__addr' }, icon('globe', 15), where)), glass, subtitle);
  const rig = createRig();
  const title = h('h1', { class: 'film__open', tabindex: '-1' }, 'See what happened with your information');
  const opening = h('div', { class: 'film__cold' }, snow(), title);
  const split = h('div', { class: 'film__split' }, site, rig.el);

  // --- the controls ---
  const parts = shots.map(() => h('i', {}, h('b')));
  const round = (name, label, onclick) => h('button', { type: 'button', class: 'film__btn', 'aria-label': label, onclick }, icon(name, 24));
  const back = round('back', 'Back', () => open(at - 1));
  const hold = round('pause', 'Pause', () => (held ? go() : stop()));
  const next = round('next', 'Next', () => (at < shots.length - 1 ? open(at + 1) : leave()));
  const bar = h('div', { class: 'film__bar' },
    h('div', { class: 'film__parts', 'aria-hidden': 'true' }, parts),
    back, hold, next, h('p', { class: 'film__tag' }, 'Simulation. Made-up data.'),
    h('button', { type: 'button', class: 'film__skip', onclick: leave }, 'Skip film'));
  const el = h('main', { class: 'film' }, split, bar, opening);

  let at = -1;
  let queue = []; // the cues of this shot that are still to come
  let id = null;
  let left = 0;
  let since = 0;
  let held = false;
  let gone = false;
  let scene = null; // { i, view, state, n, size }: the round on the page
  let eye = { x: 0, y: 0, k: 1 };
  let target = null;

  // --- the camera ---
  const base = () => {
    const fill = Math.max(glass.clientWidth / scene.size.width, glass.clientHeight / scene.size.height);
    return Math.min(fill, 1.35);
  };
  /** Where an element stands on the page itself, whatever the camera is doing. */
  function placeOf(node) {
    const page = scene.view.el.getBoundingClientRect();
    const k = page.width / scene.size.width || 1;
    const box = node.getBoundingClientRect();
    return { x: (box.left - page.left) / k, y: (box.top - page.top) / k, width: box.width / k, height: box.height / k };
  }
  function look(box, zoom) {
    if (!scene) return;
    const [W, H] = [glass.clientWidth, glass.clientHeight];
    const { width, height } = scene.size;
    const k = base() * zoom;
    const within = (want, room, size) => (size <= room ? (room - size) / 2 : Math.min(0, Math.max(room - size, want)));
    const x = within(W / 2 - (box ? box.x + box.width / 2 : width / 2) * k, W, width * k);
    const y = within(H * 0.42 - (box ? box.y + box.height / 2 : 0) * k, H, height * k);
    eye = { x, y, k };
    world.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
  }
  /** The whole scene, around the card or the window that matters now. */
  function wide() {
    target = null;
    const inSight = ['.alert', '.site', '.tray .notice:not([hidden])', '.ai__chat', '.check'].map((q) => scene.view.el.querySelector(q)).find((x) => x && x.offsetParent !== null);
    look(inSight ? placeOf(inSight) : null, 1);
  }
  const point = (x, y) => {
    hand.hidden = false;
    hand.style.transform = `translate(${x}px, ${y}px)`;
  };
  function lookAt(node, { zoom = 1.16, pointing = true } = {}) {
    if (!node) return;
    target = { node, zoom, pointing };
    // On a long page the button may be below the edge.
    const portal = scene.view.el.querySelector('.portal');
    if (portal?.contains(node)) {
      const place = placeOf(node);
      const low = place.y + place.height - scene.size.height + 90;
      if (low > 0) portal.scrollTop += low;
    }
    const box = placeOf(node);
    look(box, zoom);
    if (pointing) point(eye.x + (box.x + box.width / 2) * eye.k, eye.y + (box.y + box.height / 2) * eye.k);
  }
  function pointOver(node) {
    target = null;
    const [a, b] = [node.getBoundingClientRect(), glass.getBoundingClientRect()];
    point(a.left - b.left + a.width / 2, a.top - b.top + a.height / 2);
  }
  function press() {
    hand.classList.remove('is-down');
    void hand.offsetWidth;
    hand.classList.add('is-down');
    feel('item');
  }

  // --- the page ---
  function load(i, from, filled) {
    if (!scene || scene.i !== i || scene.n > from) {
      const { device, level, size } = rounds[i];
      const view = createTrapView({ device, level, timings, live: false });
      view.el.style.width = `${size.width}px`;
      view.el.style.height = `${size.height}px`;
      scene = { i, view, size, n: 0, state: initialState(level.versions[device]) };
      world.replaceChildren(view.el);
      world.className = `site__world site__world--${device}`;
      hand.className = `hand hand--${device}`;
      hand.hidden = true;
      view.update(scene.state);
    }
    runTo(from);
    filled.forEach(([name, text]) => fill(name, text));
  }
  function runTo(n) {
    const { events } = rounds[scene.i];
    for (; scene.n < Math.min(n, events.length); scene.n += 1) {
      const event = events[scene.n];
      scene.state = reduce(scene.state, event);
      scene.view.update(scene.state);
      scene.view.tick(scene.state, event.t);
    }
    where.textContent = scene.view.el.querySelector('.site:not([hidden]) .site__addr span')?.textContent ?? 'ai-student-pass.example';
  }
  // A page has one field of a kind in sight.
  const fieldOf = (name) => [...scene.view.el.querySelectorAll(FIELDS[name])].find((x) => x.offsetParent !== null);
  function fill(name, text) {
    const field = fieldOf(name);
    if (field) field.value = text;
  }

  // --- what comes up on the player's device, over the page ---
  const put = (...els) => over.replaceChildren(...els);
  const toggles = new Map();
  const DEVICE = {
    arrive: ({ file }) => over.append(h('p', { class: 'dl' }, h('span', {}, icon('arrow', 20)), h('span', {}, h('b', {}, file.name), h('small', {}, 'Download finished')))),
    install: ({ app }) => put(h('div', { class: 'ask' },
      h('p', { class: 'ask__app' }, h('span', {}, icon('key', 28)), h('span', {}, h('b', {}, app), h('small', {}, 'from your downloads'))),
      h('div', { class: 'ask__bar' }, h('i')),
      h('div', { class: 'ask__q' }, h('b', {}, 'One last step'), h('p', {}, 'Allow “Accessibility” to see your key.'), h('span', { class: 'ask__ok' }, 'Allow')))),
    setup: ({ app }) => put(h('div', { class: 'ask ask--setup' }, h('p', { class: 'ask__app' }, h('span', {}, icon('key', 28)), h('span', {}, h('b', {}, app), h('small', {}, 'Preparing your key…'))), h('div', { class: 'ask__bar' }, h('i')))),
    allow() {
      pointOver(over.querySelector('.ask__ok'));
      press();
    },
    permissions() {
      hand.hidden = true;
      toggles.clear();
      put(h('div', { class: 'perms' }, h('h3', {}, 'App permissions'), h('ul', {}, PERMISSIONS.map((x) => {
        const row = h('li', {}, h('span', {}, NAMES[x]), h('i', {}, h('b')));
        toggles.set(x, row);
        return row;
      }))));
    },
    permit(cue) {
      toggles.get(cue.id)?.classList.add('is-on');
      rig.light(cue.id);
      rig.log(`${cue.id}: allowed`, 'hot');
      feel('item');
    },
    bank({ code }) {
      over.append(h('div', { class: 'sms' }, h('b', {}, 'BANK'), h('p', {}, `${code} is your code. Do not share it with anyone.`)));
      rig.bank(code);
      rig.hit();
      feel('message');
    },
    flash: () => put(h('div', { class: 'shell' }, h('p', {}, '> working…'))),
    take({ id: what }) {
      rig.light(what);
      feel('item');
    },
    photo({ choice }) {
      const card = scene.view.el.querySelector('.prove');
      card.querySelector('.scan').dataset.for = choice;
      card.classList.add('is-looking');
      hand.hidden = true;
      over.append(h('i', { class: 'flashlight' }));
    },
    close() {
      const cross = h('span', { class: 'cross' }, icon('close', 24));
      put(cross);
      look(null, 1);
      pointOver(cross);
      press();
      el.classList.add('is-shut');
    },
  };

  const CUES = {
    ...DEVICE,
    cap: ({ text }) => {
      subtitle.textContent = text;
      subtitle.classList.remove('is-new');
      void subtitle.offsetWidth;
      subtitle.classList.add('is-new');
    },
    aim: ({ step, choice }) => lookAt(scene.view.spot(step, choice)),
    look: ({ field }) => lookAt(fieldOf(field)),
    tiles: ({ ids }) => ids.forEach((x) => scene.view.el.querySelector(`[data-tile="${x}"]`)?.click()),
    road: () => scene.view.el.querySelectorAll('[role=tab]')[1]?.click(),
    tap: press,
    to: ({ n }) => {
      runTo(n);
      hand.hidden = true;
      wide();
    },
    send: ({ sign }) => fly(sign, glass.getBoundingClientRect(), rig.spot(), () => rig.hit()),
    back: ({ sign }) => fly(sign, rig.spot(), glass.getBoundingClientRect()),
    rig: ({ show, data }) => rig.show(show, data),
    log: ({ text, tone }) => rig.log(text, tone),
    own: () => {
      owned += 1;
      rig.vault(shotAfter().slice(0, owned), true);
    },
    type: ({ field, text }) => {
      fill(field, text);
      rig.type(text);
    },
    write: ({ text }) => rig.type(text),
    sent: () => {
      rig.sent();
      feel('message');
    },
  };
  let owned = 0;
  // Everything the scammer holds once this shot is over.
  const shotAfter = () => [...shots[at].vault, ...shots[at].cues.filter((x) => x.do === 'own').map((x) => x.sign)];

  function fly(sign, from, goal, landed = () => {}) {
    if (still) return;
    const start = hand.hidden || !target ? { x: from.left + from.width / 2, y: from.top + from.height * 0.45 } : (() => {
      const box = hand.getBoundingClientRect();
      return { x: box.left, y: box.top };
    })();
    const bit = h('i', { class: 'packet' }, icon(SIGNS[sign], 26));
    const zero = el.getBoundingClientRect();
    const end = { x: goal.left + goal.width / 2, y: goal.top + goal.height / 2 };
    for (const [name, value] of [['--x0', start.x - zero.left], ['--y0', start.y - zero.top], ['--x1', end.x - zero.left], ['--y1', end.y - zero.top]]) bit.style.setProperty(name, `${value}px`);
    bit.addEventListener('animationend', () => {
      bit.remove();
      landed();
    });
    el.append(bit);
  }

  // --- running ---
  const clear = () => {
    if (id !== null) timers.clear(id);
    id = null;
  };
  const later = (ms) => {
    left = ms;
    since = now();
    id = timers.set(step, ms);
  };
  function step() {
    id = null;
    const cue = queue.shift();
    if (!cue) {
      open(at + 1);
      return;
    }
    CUES[cue.do](cue);
    later(cue.wait + (queue.length ? 0 : shots[at].hold));
  }
  function go() {
    held = false;
    el.classList.remove('is-held');
    hold.replaceChildren(icon('pause', 24));
    hold.setAttribute('aria-label', 'Pause');
    later(left);
  }
  function stop() {
    held = true;
    left = Math.max(0, left - (now() - since));
    clear();
    el.classList.add('is-held');
    hold.replaceChildren(icon('play', 24));
    hold.setAttribute('aria-label', 'Play');
  }
  function open(i) {
    if (gone || !shots[i]) return;
    clear();
    opening.remove();
    at = i;
    const shot = shots[i];
    const last = i === shots.length - 1;
    parts.forEach((part, n) => part.setAttribute('class', n < i ? 'is-done' : n === i ? 'is-now' : ''));
    el.querySelectorAll('.packet').forEach((x) => x.remove());
    el.classList.remove('is-shut');
    el.classList.toggle('is-last', last);
    back.disabled = i === 0;
    hold.hidden = still;
    bar.hidden = last;
    if (last) {
      el.querySelector('.film__end')?.remove();
      split.hidden = true;
      el.prepend(ending(shot));
      feel('reveal');
      el.querySelector('.film__end h2').focus({ preventScroll: true });
      scrollTo(0, 0);
      return;
    }
    el.querySelector('.film__end')?.remove();
    split.hidden = false;
    owned = shot.vault.length;
    subtitle.textContent = '';
    put();
    hand.hidden = true;
    load(shot.round, shot.from, shot.filled);
    wide();
    rig.vault(shot.vault);
    rig.show(...shot.rig);
    queue = [...shot.cues];
    if (still) {
      // Without movement, each shot is its last picture.
      queue.forEach((cue) => CUES[cue.do](cue));
      queue = [];
    } else if (held) left = 0;
    else later(250);
  }
  function leave() {
    if (gone) return;
    dispose();
    onDone();
  }

  // --- the end: one line for each thing, both sides ---
  function ending({ sum, source }) {
    return h('div', { class: 'film__end' },
      h('header', {}, h('h2', { tabindex: '-1' }, 'What you gave. What I did with it.'),
        h('p', {}, 'In a real scam. This was a game: nothing was installed, and nothing left this page.')),
      h('ol', { class: 'pairs' }, sum.map((x, n) => {
        const li = h('li', {}, h('p', { class: 'pairs__you' }, h('small', {}, 'You gave'), h('b', {}, x.gave)), h('p', { class: 'pairs__me' }, h('small', {}, 'I did'), h('b', {}, x.did)), h('p', { class: 'pairs__undo' }, h('strong', {}, 'What to do: '), x.undo));
        li.style.setProperty('--n', String(n));
        return li;
      })),
      h('p', { class: 'film__help' }, h('b', {}, 'Lost money in India? '), 'Call 1930 at once, the helpline for online fraud.'),
      source ? h('p', { class: 'film__source' }, h('b', {}, 'This is real. '), source.text, ' ', h('a', { href: source.href, target: '_blank', rel: 'noopener noreferrer' }, 'Read their report')) : null,
      h('div', { class: 'film__out' }, h('button', { type: 'button', class: 'btn btn--main', onclick: leave }, 'See my result'), h('button', { type: 'button', class: 'btn', onclick: () => { held = false; open(0); } }, 'Watch again')));
  }

  const resize = new ResizeObserver(() => {
    if (!scene || split.hidden) return;
    if (target) lookAt(target.node, target);
    else wide();
  });
  function dispose() {
    gone = true;
    clear();
    resize.disconnect();
  }

  return {
    el,
    play() {
      resize.observe(glass);
      title.focus({ preventScroll: true });
      if (still) {
        open(0);
        return;
      }
      feel('reveal');
      // The page is there behind the title already, so that the cut is not to black.
      load(shots[0].round, shots[0].from, []);
      wide();
      later(TITLE_MS);
    },
    dispose,
  };
}
