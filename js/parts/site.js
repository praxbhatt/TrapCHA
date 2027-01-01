// What levels 3 and 4 share: the page of the offer, as a real site has it.

import { h, icon, reducedMotion } from '../dom.js?v=a3fc9ba637';
import { AIS, aiCards, signRow } from './ais.js?v=a3fc9ba637';

export const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// The way to the AI. Levels 3 and 4 show the same four steps, and level 5 is the last one.
const WAY = ['Key', 'Confirm', 'Student', 'Your AI'];

// The peek behind the lock: a question types itself, and the answer stays blurred.
const PEEK = { turnMs: 4600, letterMs: 46, thinkMs: 350 };

/**
 * Everything around the card: progress, plan, footer, and the AI behind its lock.
 * now: the place in WAY, from 0
 */
export function sitePage(now, card, live) {
  const signs = signRow(40);
  const lights = [...signs.children];
  const asks = h('span', {}, AIS[0].ask);
  const peek = h('div', { class: 'peek' }, h('p', { class: 'peek__ask' }, asks), h('p', { class: 'peek__answer' }, h('i', {}), h('i', {}), h('i', {})));
  const lockText = h('b', {}, '');
  const lock = h('p', { class: 'act__lock' }, icon('lock', 20), icon('tick', 20), lockText);
  const ai = h('div', { class: 'act__ai', 'aria-hidden': 'true' }, signs, peek, lock);
  const { el: cardRow, cards, states } = aiCards('act__cards', '');
  const still = !live || reducedMotion();
  if (still) peek.classList.add('is-answering');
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
    h('p', { class: 'act__foot', 'aria-hidden': 'true' }, ['Terms', 'Privacy', 'Help', '© 2027 AI Student Pass'].map((x) => h('span', {}, x))));
  return {
    page,
    /** What every website can see about a device. */
    sayAbout(text) {
      put(about, `Request from: ${text}`);
      about.hidden = !text;
    },
    /** With every step one more AI lights up, so that stopping now would feel like a loss. */
    reach(n) {
      for (const row of [lights, cards]) row.forEach((el, i) => el.classList.toggle('is-lit', i < n));
      states.forEach((el, i) => put(el, i < n ? 'Ready' : 'Locked'));
      ai.classList.toggle('is-open', n === AIS.length);
      put(lockText, n === AIS.length ? 'Your AI is open' : `Locked. ${n} of ${AIS.length} ready`);
    },
    /** One AI after the other shows what it could do. t: ms since the start of the level. */
    tick(t) {
      if (still) return;
      const turn = Math.floor(t / PEEK.turnMs) % AIS.length;
      const ms = t % PEEK.turnMs;
      const { ask } = AIS[turn];
      put(asks, ask.slice(0, Math.floor(ms / PEEK.letterMs)));
      peek.classList.toggle('is-answering', ms > ask.length * PEEK.letterMs + PEEK.thinkMs);
      for (const row of [lights, cards]) row.forEach((el, i) => el.classList.toggle('is-active', i === turn));
    },
  };
}
