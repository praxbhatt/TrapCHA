// The film after level 5: what would happen with the player's information and device.
// Scene by scene, like a story on a phone. It runs by itself and can be stopped.
// The words and the order come from aftermath.js. Here they are only drawn.
//
// All movement is CSS and ends in the finished picture. So "Pause" can hold it, and with
// reduced motion every scene simply stands there, and the player goes on with "Next".

import { feel } from './alerts.js?v=4f5816a65a';
import { h, icon, reducedMotion, s } from './dom.js?v=4f5816a65a';

// Each child of a list comes a beat later than the one before.
const inTurn = (els, { from = 0, step = 1 } = {}) => els.map((el, i) => {
  el.style.setProperty('--at', String(from + i * step));
  return el;
});
const shows = (el, at) => inTurn([el], { from: at })[0];
const toggleRow = (name, title) => h('li', { class: 'frow frow--switch' }, h('span', { class: 'frow__icon' }, icon(name, 20)), h('b', {}, title), h('span', { class: 'fswitch' }, h('i')));
const tile = (name, title, count, ...children) => h('section', { class: 'ftile' }, h('h3', {}, icon(name, 18), title), ...children, h('p', { class: 'ftile__count' }, count));
const lines = (...texts) => h('ul', {}, texts.map((t) => h('li', {}, t)));
// Four of the nine photos from level 1 stand in for the player's own pictures.
const album = () => h('div', { class: 'falbum' }, [0, 5, 2, 8].map((n) => h('i', { class: `falbum--${n}` })));
const map = () => s('svg', { viewBox: '0 0 120 64', class: 'fmap' },
  s('path', { d: 'M0 20 H120 M0 46 H120 M28 0 V64 M74 0 V64 M0 60 L60 0 M92 0 L120 30' }), s('circle', { cx: 74, cy: 46, r: 11 }), s('circle', { cx: 74, cy: 46, r: 4.5 }));

const SCENES = {
  file: ({ files }) => [
    h('h3', { class: 'fhead' }, icon('arrow', 20), 'Downloads'),
    h('ul', { class: 'flist' }, inTurn(files.map((f) => h('li', { class: 'ffile' },
      h('b', {}, f.name), h('small', {}, 'Here: a funny picture'),
      h('div', { class: 'ffile__real' }, icon('arrow', 20), h('p', {}, 'In a real scam: ', h('b', {}, f.real))))), { from: 1, step: 3 })),
  ],
  install: ({ app }) => [
    h('div', { class: 'fapp' }, h('span', { class: 'fapp__icon' }, icon('key', 30)), h('div', {}, h('b', {}, app), h('small', {}, 'From your downloads'))),
    h('div', { class: 'fbar' }, h('i')),
    shows(h('div', { class: 'fsheet' },
      h('b', {}, 'One last step'),
      h('p', {}, 'Allow “Accessibility” to see your key.'),
      h('span', { class: 'fsheet__btn' }, 'Allow', h('i', { class: 'ftap' }))), 4),
  ],
  allow: () => [
    h('h3', { class: 'fhead' }, icon('lock', 20), 'Permissions'),
    h('ul', { class: 'flist flist--tight' }, inTurn([
      toggleRow('crowd', 'Contacts'), toggleRow('mail', 'Messages'), toggleRow('heart', 'Photos'),
      toggleRow('eye', 'Camera'), toggleRow('chat', 'Calls'), toggleRow('globe', 'Location'),
    ], { from: 2 })),
  ],
  command: () => [h('div', { class: 'fsite' }, h('img', { src: 'img/mark.svg', alt: '', width: 40, height: 40 }), h('b', {}, 'AI Student Pass'), h('p', {}, icon('tick', 20), 'Thank you. You are verified.')), h('div', { class: 'fshell' }, h('p', {}, h('i', {}, '>'), ' working…'))],
  setup: ({ app }) => [h('div', { class: 'fsetup' }, h('b', {}, app), h('p', {}, 'Preparing your key…'), h('div', { class: 'fbar' }, h('i')))],
  collect: () => [
    h('h3', { class: 'fhead' }, icon('arrow', 20), 'Copied, without a word'),
    h('ul', { class: 'flist flist--tight' }, inTurn([['key', 'Saved passwords'], ['lock', 'Open logins'], ['card', 'Documents'], ['eye', 'A picture of your screen']]
      .map(([name, title]) => h('li', { class: 'frow frow--done' }, h('span', { class: 'frow__icon' }, icon(name, 20)), h('b', {}, title), h('span', { class: 'fok' }, 'Copied'))), { from: 2 })),
  ],
  phone: () => [h('div', { class: 'ftiles' }, inTurn([
    tile('crowd', 'Contacts', '214 copied', lines('Mom', 'Dad', 'Riya, hostel')),
    tile('mail', 'Messages', 'I read along', h('p', { class: 'fsms' }, 'BANK: Your code is ', h('mark', {}, '48 21 07'))),
    tile('heart', 'Photos', '1,906 copied', album()),
    tile('globe', 'Location', 'Live', map()),
  ], { from: 1, step: 2 }))],
  computer: () => [h('div', { class: 'ftiles' }, inTurn([
    tile('key', 'Passwords', '37 copied', lines('mail  ••••••••', 'college  ••••••', 'shop  •••••••')),
    tile('lock', 'Open logins', 'No password needed', lines('Mail: logged in', 'Chat: logged in')),
    tile('card', 'Documents', '112 copied', lines('resume.pdf', 'marksheet.pdf', 'id-card-scan.pdf')),
    tile('eye', 'Screen', 'Picture taken', h('div', { class: 'fscreen' }, h('i'), h('i'), h('i'))),
  ], { from: 1, step: 2 }))],
  login: () => [
    h('h3', { class: 'fhead' }, icon('key', 20), 'The same email and password'),
    h('ul', { class: 'flist' }, inTurn([['Your mail', 'Open'], ['Your shop account', 'Open'], ['Your game account', 'Wrong password'], ['Your college login', 'Open']]
      .map(([where, how]) => h('li', { class: `frow ${how === 'Open' ? 'frow--done' : ''}` }, h('b', {}, where), h('span', { class: how === 'Open' ? 'fok' : 'fno' }, how))), { from: 1, step: 2 })),
  ],
  chat: () => [
    h('h3', { class: 'fhead' }, icon('chat', 20), 'CHATAPP, open as you'),
    h('ol', { class: 'fchat' }, inTurn([
      h('li', {}, h('small', {}, 'Mom'), 'Did you eat?'),
      h('li', { class: 'is-me' }, h('small', {}, 'I, as you'), 'Mom, my phone broke. Please send ₹5,000 to this number. It is urgent.'),
      h('li', {}, h('small', {}, 'Mom'), 'Ok. Sending it now.'),
    ], { from: 1, step: 4 })),
  ],
  locked: () => [
    h('h3', { class: 'fhead' }, icon('heart', 20), 'PHOTOAPP, your account'),
    album(),
    h('ul', { class: 'flist' }, inTurn([
      h('li', { class: 'frow frow--done' }, h('b', {}, 'New password'), h('span', { class: 'fok' }, 'Set by me')),
      h('li', { class: 'frow frow--done' }, h('b', {}, 'Your phone'), h('span', { class: 'fok' }, 'Logged out')),
    ], { from: 3, step: 3 })),
  ],
  forged: () => [
    h('div', { class: 'fcard' }, h('span', { class: 'fcard__face' }, icon('face', 44)),
      h('div', {}, h('b', {}, 'IDENTITY CARD'), h('p', {}, 'Name: ', h('em', {}, 'yours')), h('p', {}, 'Address: ', h('em', { class: 'is-mine' }, 'mine'))),
      shows(h('span', { class: 'fcard__stamp' }, 'Forged'), 4)),
    h('ul', { class: 'flist' }, inTurn([
      h('li', { class: 'frow frow--done' }, h('b', {}, 'Loan paper 1: ID'), h('span', { class: 'fok' }, 'Ready')),
      h('li', { class: 'frow' }, h('b', {}, 'Loan paper 2: selfie video'), h('span', { class: 'fno' }, 'Still missing')),
    ], { from: 6, step: 2 })),
  ],
  sum: ({ have, source }) => [
    h('ul', { class: 'fsum' }, inTurn(have.map((x) => h('li', {}, h('b', {}, x.have), h('p', {}, h('strong', {}, 'What to do: '), x.undo))), { from: 1, step: 2 })),
    h('p', { class: 'fhelp' }, h('b', {}, 'Lost money in India? '), 'Call 1930 at once, the helpline for online fraud.'),
    source ? h('p', { class: 'fsource' }, h('b', {}, 'This is real. '), source.text, ' ', h('a', { href: source.href, target: '_blank', rel: 'noopener noreferrer' }, 'Read their report')) : null,
  ],
};

const WHOSE = { phone: 'Your phone', laptop: 'Your computer', desk: 'My screen' };

function draw(scene) {
  const inside = SCENES[scene.id](scene);
  if (!scene.on) return h('div', { class: 'film__end' }, inside);
  return h('div', { class: `dev dev--${scene.on}`, 'data-scene': scene.id },
    h('p', { class: 'dev__bar' }, h('span', {}, WHOSE[scene.on])), h('div', { class: 'dev__body' }, inside));
}

/** onDone runs once: after the last scene, or when the player skips the film. */
export function createFilm({ scenes, timers, now, sceneMs, onDone }) {
  const still = reducedMotion();
  let at = -1;
  let id = null;
  let left = 0;
  let since = 0;
  let over = false;

  const parts = scenes.map(() => h('i', {}, h('b')));
  const stage = h('div', { class: 'film__stage' });
  const lead = h('h2', { class: 'film__lead', tabindex: '-1' });
  const sub = h('p', { class: 'film__sub' });
  const title = h('h1', { class: 'film__title', tabindex: '-1' }, 'If this were real');
  const back = h('button', { type: 'button', class: 'btn btn--ghost', onclick: () => open(at - 1) }, 'Back');
  const hold = h('button', { type: 'button', class: 'btn btn--ghost', hidden: still, onclick: () => (id === null ? go() : stop()) }, 'Pause');
  const next = h('button', { type: 'button', class: 'btn btn--main', onclick: () => (at < scenes.length - 1 ? open(at + 1) : leave()) }, 'Next');
  const el = h('main', { class: 'film room' },
    h('header', { class: 'film__head' },
      h('div', { class: 'film__parts', 'aria-hidden': 'true' }, parts),
      title,
      h('button', { type: 'button', class: 'film__skip', onclick: leave }, 'Skip film'),
      h('p', { class: 'film__tag' }, 'Simulation. All names and numbers are made up.')),
    stage,
    h('div', { class: 'film__text', 'aria-live': 'polite' }, lead, sub),
    h('div', { class: 'film__controls' }, back, hold, next));

  const clear = () => {
    if (id !== null) timers.clear(id);
    id = null;
  };
  function go() {
    // A scene that was opened on hold has shown its finished picture. Now it plays.
    el.classList.remove('is-still');
    since = now();
    id = timers.set(() => open(at + 1), left);
    el.classList.remove('is-held');
    hold.textContent = 'Pause';
  }
  function stop() {
    left = Math.max(0, left - (now() - since));
    clear();
    el.classList.add('is-held');
    hold.textContent = 'Play';
  }
  function open(i) {
    if (over || !scenes[i]) return;
    const held = el.classList.contains('is-held');
    clear();
    at = i;
    const scene = scenes[i];
    const last = i === scenes.length - 1;
    stage.replaceChildren(draw(scene));
    lead.textContent = scene.lead;
    sub.textContent = scene.sub;
    parts.forEach((part, n) => part.setAttribute('class', n < i ? 'is-done' : n === i ? 'is-now' : ''));
    el.classList.toggle('is-last', last);
    el.classList.toggle('is-still', held);
    back.disabled = i === 0;
    hold.hidden = still || last;
    next.textContent = last ? 'Watch how I did it' : 'Next';
    scrollTo(0, 0);
    feel(last || scene.id === 'phone' || scene.id === 'computer' ? 'reveal' : 'item');
    left = sceneMs;
    // The last scene waits for the player. A film on hold stays on hold in the next scene, and
    // shows the finished picture at once, so that nobody looks at an empty screen.
    if (!still && !last && !held) go();
  }
  function leave() {
    if (over) return;
    over = true;
    clear();
    onDone();
  }

  el.style.setProperty('--scene', `${sceneMs}ms`);
  return {
    el,
    play() {
      title.focus({ preventScroll: true });
      open(0);
    },
    dispose() {
      over = true;
      clear();
    },
  };
}
