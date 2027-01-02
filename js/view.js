// Phones may see the page as a laptop does: all of it at once, and smaller. A website cannot
// switch on the browser's own "Desktop site", but it can say how wide it wants to be drawn.
// The phone then shrinks the page to fit, and the player can zoom in with two fingers.

import { h, icon } from './dom.js?v=cb47570e71';

const WIDTH = 840; // the narrowest page that is still laid out for a laptop
const HEIGHT = 620; // and the lowest, for phones held sideways

const meta = document.querySelector('meta[name="viewport"]');
let asDesktop = false;

const draw = () => { meta.content = `width=${Math.max(WIDTH, Math.ceil((HEIGHT * innerWidth) / innerHeight))}`; };

/** Only touch screens follow the wish of the page, and only small ones need to be asked. */
export const canChoose = () => !asDesktop && matchMedia('(pointer: coarse) and (max-width: 819px), (pointer: coarse) and (max-height: 500px)').matches;

export const isDesktopView = () => asDesktop;

/** Resolves when the phone has drawn the page anew. */
export function openAsDesktop() {
  asDesktop = true;
  document.documentElement.classList.add('is-desk');
  draw();
  addEventListener('orientationchange', () => setTimeout(draw, 250));
  return new Promise((resolve) => {
    const from = performance.now();
    const look = () => {
      if (innerWidth >= WIDTH || performance.now() - from > 700) resolve();
      else requestAnimationFrame(look);
    };
    look();
  });
}

// What each way looks like, in small.
const mini = (kind) => h('span', { class: `mini mini--${kind}`, 'aria-hidden': 'true' }, Array.from({ length: 7 }, () => h('i', {})));

/** The question on phones, after a tap on Start. onPick('desktop' | 'phone'). */
export function createViewChoice({ onPick }) {
  const pick = (kind, name, text, badge) => h('button', { type: 'button', class: `views__btn views__btn--${kind}`, 'aria-label': `${name}. ${text}`, onclick: () => { close(); onPick(kind); } },
    mini(kind), h('b', {}, name), h('span', {}, text), badge ? h('em', {}, badge) : null);
  const first = pick('desktop', 'Desktop site', 'The whole page at once.', 'We recommend');
  const el = h('div', { class: 'views', hidden: true, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'views-title' },
    h('div', { class: 'views__sheet' },
      h('button', { type: 'button', class: 'views__close', 'aria-label': 'Back', onclick: () => close() }, icon('close', 22)),
      h('h2', { id: 'views-title' }, 'How do you want to open it?'),
      h('div', { class: 'views__row' }, first, pick('phone', 'Phone site', 'Bigger text, more scrolling.')),
      h('p', {}, 'Desktop site is small on a phone. Turn it sideways, or zoom in with two fingers.')));
  function close() { el.hidden = true; }
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return { el, open() { el.hidden = false; first.focus({ preventScroll: true }); } };
}
