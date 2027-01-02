// The start page is one screen, seen from two sides: the offer, and what it is. A line runs
// over the whole page. It swings by itself, and the player can pull it. Only a picture: no
// step, no data.

import { h, icon, reducedMotion } from './dom.js?v=abc4dc5fb8';
import { AIS, signOf } from './parts/ais.js?v=abc4dc5fb8';

const SWING = { from: 20, to: 86, everyMs: 8200, restMs: 1400 }; // from and to: per cent of the width
const LOG = [['00:03', 'They ticked my box.'], ['00:19', 'They did what I asked.'], ['00:47', 'They waited in my queue.'], ['01:12', 'They gave me their number.'], ['01:13', 'They have not noticed.']];

const sign = (id) => signOf(AIS.find((ai) => ai.id === id), 26);
// Both sides are built alike, so that every thing has its other face in the same place.
const side = (look, { brand, word, line, first, second, label }) => h('div', { class: `side side--${look}` },
  h('p', { class: 'side__brand' }, brand),
  h('p', { class: 'side__word' }, word),
  h('p', { class: 'side__line' }, line),
  h('div', { class: 'side__panel side__panel--back' }, first),
  h('div', { class: 'side__panel side__panel--front' }, second),
  h('span', { class: 'side__label' }, label));

export function createIntro() {
  const offer = side('offer', {
    brand: [h('img', { src: 'img/mark.svg', alt: '', width: 30, height: 30 }), 'AI Student Pass'],
    word: 'It’s free.',
    line: 'Six premium AIs. 12 months. ₹0.',
    first: [h('div', { class: 'shot' }, h('span', { class: 'ph tile--8' })), h('p', { class: 'bar' }, sign('twinlight'), 'Twinlight')],
    second: [h('p', { class: 'bar' }, sign('askwell'), 'Askwell'), h('p', { class: 'app__me' }, 'Is it really free?'), h('p', { class: 'side__answer' }, 'Yes, for every student. Just one quick check, and your year starts today.'),
      h('p', { class: 'side__check' }, h('i', {}, icon('tick', 20)), 'I am not a robot')],
    label: 'What you see',
  });
  const trap = side('trap', {
    brand: [h('i', { class: 'side__live' }), 'Victim: you'],
    word: 'It’s a trap.',
    line: 'Five steps. How far will you go?',
    first: [h('p', { class: 'bar' }, 'Trust I have built'), h('div', { class: 'side__trust' }, Array.from({ length: 5 }, () => h('i', {})))],
    second: [h('p', { class: 'bar' }, 'My notes'), h('ul', { class: 'side__log' }, LOG.map(([time, text]) => h('li', {}, h('span', {}, time), text)))],
    label: 'What they see',
  });
  const el = h('div', { class: 'split' }, offer, trap, h('div', { class: 'split__line' }, h('i', {}, icon('pull', 22))));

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
    cut(Math.min(98, Math.max(2, ((e.clientX - box.left) / box.width) * 100)));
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
