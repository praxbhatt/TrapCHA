// What levels 3 and 4 share: the page of the offer as a real site has it, the
// messages from outside the page, and the moments after the trap has closed.

import { buzz, unread } from '../alerts.js?v=3f772bcbee';
import { h, icon } from '../dom.js?v=3f772bcbee';

export const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

// The way to the AI. Levels 3 and 4 show the same four steps, and level 5 is the last one.
const WAY = ['Key', 'Number', 'Student', 'Your AI'];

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

/** The inside of a message, as a phone shows it. app: 'chat' | 'sms' */
export const noticeParts = (app, from, text) => [
  h('span', { class: `notice__app notice__app--${app}` }, icon(app === 'sms' ? 'message' : 'chat', 20)),
  h('span', { class: 'notice__body' },
    h('span', { class: 'notice__head' }, h('b', {}, from), h('span', {}, app === 'sms' ? 'Messages · now' : 'Chat app · now')),
    h('span', { class: 'notice__text' }, text))];

/** A message comes in: on the screen, as a buzz, and in the name of the tab. */
export function arrive(el, live) {
  if (!el.hidden) return false;
  el.hidden = false;
  if (live) {
    buzz();
    unread(1);
  }
  return true;
}

/**
 * After the trap: a message comes, the player opens it (or it opens by itself),
 * sees what was done, and gets one more message. Calls onDone once.
 *   scene  {ping?: {app, from, text}, last: {app, from, text}}. Without a ping, the scene
 *          comes by itself after beat.showMs.
 *   open(later)  shows the scene. later(fn, ms) counts from now.
 * Returns a function that stops everything.
 */
export function playAfter({ scene, ping, last, open, beat, timers, onDone, startMs = 0 }) {
  const ids = new Set();
  const later = (fn, ms) => ids.add(timers.set(fn, ms));
  const clear = () => {
    ids.forEach((id) => timers.clear(id));
    ids.clear();
  };
  let opened = false;
  const openScene = () => {
    if (opened) return;
    opened = true;
    clear();
    if (ping) ping.hidden = true;
    unread(0);
    open(later);
    later(() => {
      last.replaceChildren(...noticeParts(scene.last.app, scene.last.from, scene.last.text));
      arrive(last, true);
    }, beat.lastMs);
    later(() => {
      clear();
      unread(0);
      onDone();
    }, beat.endMs);
  };
  const stop = () => {
    clear();
    unread(0);
  };
  if (!scene.ping) {
    later(() => {
      buzz();
      openScene();
    }, startMs + beat.showMs);
    return stop;
  }
  later(() => {
    ping.replaceChildren(...noticeParts(scene.ping.app, scene.ping.from, scene.ping.text));
    arrive(ping, true);
    ping.focus({ preventScroll: true });
  }, startMs + beat.pingMs);
  later(openScene, startMs + beat.pingMs + beat.waitMs);
  ping.addEventListener('click', openScene);
  return stop;
}
