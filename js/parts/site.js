// What levels 3 and 4 share: the page of the offer, as a real site has it.

import { h, icon, reducedMotion } from '../dom.js?v=abc4dc5fb8';
import { AIS, aiCards, paneOf, signOf } from './ais.js?v=abc4dc5fb8';

export const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// The way to the AI. Levels 3 and 4 show the same four steps, and level 5 is the last one.
const WAY = ['Key', 'Confirm', 'Student', 'Your AI'];

// The stage behind the lock: the AIs take turns, and each shows what it can do.
const STAGE = { turnMs: 4600, letterMs: 46, openMs: 3200, sayMs: 2400 };
const SPARKS = 12;

/**
 * Everything around the card: progress, plan, footer, and the AIs behind their locks.
 * now: the place in WAY, from 0. onInfo(id) opens one of the sheets in info.js.
 */
export function sitePage(now, card, { live, onInfo = () => {} }) {
  let open = 0; // how many AIs are open
  let clock = 0;
  let chosen = null; // the player tapped this one
  let fresh = null; // {i, until}: this one has just been opened
  let said = null; // {text, until}: a short answer in place of the count
  const still = !live || reducedMotion();

  const signs = AIS.map((ai, i) => h('li', {}, h('button', { type: 'button', class: 'stage__sign', 'aria-label': ai.name, onclick: () => tap(i) }, signOf(ai, 40))));
  const panes = AIS.map((ai) => paneOf(ai, true));
  const asks = h('span', {}, AIS[0].ask);
  const title = h('p', { class: 'bar' });
  const sparks = h('div', { class: 'sparks', 'aria-hidden': 'true' }, Array.from({ length: SPARKS }, () => h('i', {})));
  const lockText = h('b', {}, '');
  const lock = h('p', { class: 'act__lock' }, icon('lock', 20), icon('tick', 20), lockText);
  const ai = h('div', { class: 'act__ai', role: 'group', 'aria-label': 'Your six AIs' },
    h('ul', { class: 'signs' }, signs),
    h('div', { class: 'app peek', 'aria-hidden': 'true' }, title, h('p', { class: 'peek__ask' }, asks), h('div', { class: 'stage' }, panes, sparks)), lock);
  // Screens with room to spare show all six scenes at once.
  const { el: cardRow, cards, states } = aiCards('act__cards', () => '', 0);
  cardRow.setAttribute('aria-hidden', 'true');
  cards.forEach((el, i) => el.addEventListener('click', () => tap(i)));
  const rows = [signs, panes, cards];

  let shown = -1;
  const say = (text) => { said = { text, until: clock + STAGE.sayMs }; };
  function tap(i) {
    chosen = { i, from: clock };
    if (i < open) say(`${AIS[i].name}: ${AIS[i].does}`);
    else {
      say(`${AIS[i].name} opens ${AIS[i].opens}`);
      for (const el of [signs[i], cards[i]]) {
        el.classList.remove('is-shut');
        void el.offsetWidth;
        el.classList.add('is-shut');
      }
    }
    draw();
  }
  function draw() {
    const turn = Math.floor(clock / STAGE.turnMs) % AIS.length;
    const isFresh = fresh !== null && clock < fresh.until;
    const i = isFresh ? fresh.i : chosen?.i ?? (still ? 0 : turn);
    const ms = chosen && !isFresh ? clock - chosen.from : clock % STAGE.turnMs;
    if (shown !== i) title.replaceChildren(signOf(AIS[i], 26), AIS[i].name);
    shown = i;
    put(asks, still || isFresh ? AIS[i].ask : AIS[i].ask.slice(0, Math.floor(ms / STAGE.letterMs)));
    for (const row of rows) row.forEach((el, n) => el.classList.toggle('is-active', n === i));
    ai.classList.toggle('is-fresh', isFresh);
    const count = open === AIS.length ? 'Your AI is open' : `Locked. ${open} of ${AIS.length} open`;
    put(lockText, isFresh ? `${AIS[i].name} is open` : said && clock < said.until ? said.text : count);
  }

  const about = h('p', { class: 'act__about' }, '');
  const page = h('div', { class: 'act', 'data-step': now },
    h('ol', { class: 'act__steps', 'aria-label': `Step ${now + 1} of ${WAY.length}` },
      WAY.map((name, i) => h('li', { class: i < now ? 'is-done' : i === now ? 'is-now' : null }, h('i', {}, i < now ? icon('tick', 14) : i === WAY.length - 1 ? icon('lock', 14) : String(i + 1)), name))),
    h('div', { class: 'act__plan' },
      h('h2', {}, 'AI Student Pass'), h('p', {}, '12 months, six premium AIs'),
      h('p', { class: 'offer__price' }, h('s', {}, '₹1,999 a month'), ' ', h('b', {}, '₹0')),
      h('p', {}, 'No card needed. Cancel any time.')),
    card, about,
    // What the player came for, in sight but out of reach.
    ai, cardRow,
    h('p', { class: 'act__foot' }, [['terms', 'Terms'], ['privacy', 'Privacy'], ['help', 'Help']].map(([id, name]) => h('button', { type: 'button', onclick: () => onInfo(id) }, name)), h('span', {}, '© 2027 AI Student Pass')));
  return {
    page,
    /** What every website can see about a device. */
    sayAbout(text) {
      put(about, `Request from: ${text}`);
      about.hidden = !text;
    },
    /** With every step one more AI comes alive, so that stopping now would feel like a loss. */
    reach(n) {
      if (n === open) return;
      if (live && open > 0 && n > open) fresh = { i: n - 1, until: clock + STAGE.openMs };
      open = n;
      for (const row of rows) row.forEach((el, i) => el.classList.toggle('is-lit', i < n));
      states.forEach((el, i) => put(el, i < n ? 'Open' : `Opens ${AIS[i].opens}`));
      ai.classList.toggle('is-open', n === AIS.length);
      draw();
    },
    /** t: ms since the start of the level. */
    tick(t) {
      if (!live) return;
      clock = t;
      draw();
    },
  };
}
