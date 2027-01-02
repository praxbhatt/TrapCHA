// Level 5, for the eye only: snow, and the chosen AI as a small figure that hops along.
// The figure is ours: the sign of the AI, with legs, a woolly hat and a scarf.

import { h, s } from '../dom.js?v=06fa1a9dd1';
import { signOf } from './ais.js?v=06fa1a9dd1';

const FLAKES = 34;

export function snowfall() {
  const some = (from, to) => from + Math.random() * (to - from);
  return h('div', { class: 'snow', 'aria-hidden': 'true' }, Array.from({ length: FLAKES }, () => {
    const flake = h('i', {});
    const size = some(4, 11);
    flake.style.left = `${some(0, 100)}%`;
    flake.style.width = `${size}px`;
    flake.style.height = `${size}px`;
    flake.style.opacity = String(some(0.45, 1));
    flake.style.animationDuration = `${some(7, 15)}s, ${some(2.4, 5)}s`;
    flake.style.animationDelay = `${some(-15, 0)}s, ${some(-5, 0)}s`;
    return flake;
  }));
}

export function createPal() {
  const face = h('span', { class: 'pal__face' });
  const hat = s('svg', { viewBox: '0 0 40 24', width: 34, height: 20, class: 'pal__hat' },
    s('path', { d: 'M6 19 C6 7 13 4 20 4 C27 4 34 7 34 19 Z', fill: '#c2255c' }),
    s('rect', { x: 3, y: 16, width: 34, height: 7, rx: 3.5, fill: '#fff', stroke: '#e3c6d1' }),
    s('g', { class: 'pal__eyes' }, s('circle', { cx: 14, cy: 19.5, r: 2.3, fill: '#141416' }), s('circle', { cx: 26, cy: 19.5, r: 2.3, fill: '#141416' })),
    s('circle', { cx: 20, cy: 4.5, r: 4, fill: '#fff', stroke: '#e3c6d1' }));
  const body = h('span', { class: 'pal__body' }, face, hat, h('i', { class: 'pal__scarf' }), h('i', { class: 'pal__leg' }), h('i', { class: 'pal__leg' }));
  const pal = h('span', { class: 'pal' }, body);
  // A tap makes it jump. It is a toy, so nothing else depends on it.
  pal.addEventListener('click', () => {
    body.classList.remove('is-jumping');
    void body.offsetWidth;
    body.classList.add('is-jumping');
  });
  return { el: h('div', { class: 'pal__path', 'aria-hidden': 'true' }, pal), wear: (ai) => face.replaceChildren(signOf(ai, 34)) };
}
