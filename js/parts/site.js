// What levels 3 and 4 share: the page of the offer, as a real site has it.

import { h, icon } from '../dom.js?v=01ac5fd2a7';

export const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// The way to the AI. Levels 3 and 4 show the same four steps, and level 5 is the last one.
const WAY = ['Key', 'Confirm', 'Student', 'Your AI'];

/**
 * Everything around the card: progress, plan, footer, and the AI behind its lock.
 * now: the place in WAY, from 0
 */
export function sitePage(now, card) {
  const about = h('p', { class: 'act__about' }, '');
  const page = h('div', { class: 'act' },
    h('ol', { class: 'act__steps', 'aria-label': `Step ${now + 1} of ${WAY.length}` },
      WAY.map((name, i) => h('li', { class: i < now ? 'is-done' : i === now ? 'is-now' : null }, h('i', {}, i < now ? icon('tick', 14) : i === WAY.length - 1 ? icon('lock', 14) : String(i + 1)), name))),
    h('div', { class: 'act__plan' },
      h('h2', {}, 'AI Student Pass'), h('p', {}, '12 months, all premium features'),
      h('p', { class: 'offer__price' }, h('s', {}, '₹1,999 a month'), ' ', h('b', {}, '₹0')),
      h('p', {}, 'No card needed. Cancel any time.')),
    card, about,
    // What the player came for, in sight but out of reach.
    h('div', { class: 'act__ai', 'aria-hidden': 'true' },
      h('div', { class: 'act__chat' }, h('i', {}), h('i', {}), h('i', {})),
      h('p', { class: 'act__lock' }, icon('lock', 20), h('b', {}, 'Your AI is locked'))),
    h('p', { class: 'act__foot', 'aria-hidden': 'true' }, ['Terms', 'Privacy', 'Help', '© 2027 AI Student Pass'].map((x) => h('span', {}, x))));
  return {
    page,
    /** What every website can see about a device. */
    sayAbout(text) {
      put(about, `Request from: ${text}`);
      about.hidden = !text;
    },
  };
}
