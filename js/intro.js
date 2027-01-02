// The start page shows what the whole game is about: one page, seen from two sides. The line
// between them swings by itself, and the player can pull it. Only a picture: no step, no data.

import { h, icon, reducedMotion } from './dom.js?v=aba73112f0';

const SWING = { from: 24, to: 80, everyMs: 7600, restMs: 1400 }; // per cent of the width
const LOG = [['00:03', 'They ticked my box.'], ['00:19', 'They did what I asked.'], ['00:47', 'They waited in my queue.'], ['01:12', 'They gave me their number.'], ['01:13', 'They have not noticed.']];

export function createIntro() {
  const seen = h('div', { class: 'split__page' },
    h('p', { class: 'split__brand' }, h('img', { src: 'img/mark.svg', alt: '', width: 30, height: 30 }), 'AI Student Pass'),
    h('p', { class: 'split__title' }, 'Premium AI, free for 12 months'),
    h('p', { class: 'split__price' }, h('s', {}, '₹1,999 a month'), h('b', {}, '₹0')),
    h('p', { class: 'split__check' }, h('i', {}, icon('tick', 22)), 'I am not a robot'),
    h('span', { class: 'split__label split__label--you' }, 'What you see'));
  const behind = h('div', { class: 'split__room' },
    h('p', { class: 'split__brand' }, h('i', { class: 'split__live' }), 'Victim: you'),
    h('ul', { class: 'split__log' }, LOG.map(([time, text]) => h('li', {}, h('span', {}, time), text))),
    h('span', { class: 'split__label split__label--them' }, 'What they see'));
  const el = h('div', { class: 'split' }, seen, behind,
    h('div', { class: 'split__line' }, h('i', {}, icon('pull', 22))));

  let at = SWING.to; // where the line stands now
  let down = false; // a finger or a mouse button holds it
  let restsUntil = 0; // after a pull it waits a moment before it swings on
  let rested = 0;
  let last = null;
  const cut = (part) => {
    at = part;
    el.style.setProperty('--cut', `${part.toFixed(2)}%`);
  };
  const pull = (e) => {
    const box = el.getBoundingClientRect();
    cut(Math.min(96, Math.max(4, ((e.clientX - box.left) / box.width) * 100)));
    restsUntil = performance.now() + SWING.restMs;
  };
  el.addEventListener('pointerdown', (e) => {
    down = true;
    el.setPointerCapture(e.pointerId);
    pull(e);
  });
  // A mouse that only lies there does not count: browsers report it when a page opens.
  el.addEventListener('pointermove', (e) => { if (down || (e.pointerType === 'mouse' && (e.movementX || e.movementY))) pull(e); });
  for (const type of ['pointerup', 'pointercancel']) el.addEventListener(type, () => { down = false; });
  const swing = (t) => {
    if (last !== null && !el.isConnected) return;
    rested += last === null ? 0 : Math.min(64, t - last);
    last = t;
    if (!down && t > restsUntil) {
      const goal = SWING.from + (SWING.to - SWING.from) * (0.5 + 0.5 * Math.cos((rested / SWING.everyMs) * 2 * Math.PI));
      cut(at + (goal - at) * 0.07);
    }
    requestAnimationFrame(swing);
  };
  if (reducedMotion()) cut(56);
  else requestAnimationFrame(swing);
  return el;
}
