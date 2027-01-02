// Six small scenes, one for each made-up AI: what it does, as a moving drawing of ours.
// All movement is in css/alive.css. Without it (reduced motion, the replay) the scenes
// are still pictures.

import { s } from '../dom.js?v=06fa1a9dd1';

const g = (cls, ...children) => s('g', { class: cls }, ...children);
const box = (x, y, width, height, rx, attrs) => s('rect', { x, y, width, height, rx, ...attrs });
const dot = (cx, cy, r, attrs) => s('circle', { cx, cy, r, ...attrs });
const line = (d, attrs) => s('path', { d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...attrs });

// A box in a box in a box: recursion, explained without a word.
const nest = (n) => g('sc-nest', box(80 - 7 * n, 45 - 7 * n, 14 * n, 14 * n, 2.4 * n, { fill: n % 2 ? '#14532d' : '#d9f2e1' }), ...(n > 1 ? [nest(n - 1)] : []));

const DRAW = {
  askwell: () => [box(0, 0, 160, 90, 0, { fill: '#d9f2e1' }), nest(5)],

  // Code writes itself. One line is wrong, and then it is not.
  nightpatch: () => [
    box(0, 0, 160, 90, 0, { fill: '#2b2686' }),
    ...[[18, 17, 62, '#ffd76a'], [28, 32, 84, '#b9b5ff'], [28, 47, 66, '#ff8a8a'], [18, 62, 40, '#ffd76a']]
      .map(([x, y, w, fill], i) => box(x, y, w, 7, 3.5, { fill, class: `sc-code sc-code--${i}` })),
    g('sc-ok', dot(128, 50, 13, { fill: '#7bf0a6' }), line('M122 50.5 L126.5 55 L134.5 46', { stroke: '#0f3d24', 'stroke-width': 3.4 })),
  ],

  // A black hole with its ring.
  farside: () => [
    box(0, 0, 160, 90, 0, { fill: '#111114' }),
    ...[[18, 18], [38, 70], [60, 12], [112, 76], [133, 20], [147, 58]].map(([x, y], i) => dot(x, y, 1.4, { fill: '#fff', class: `sc-star sc-star--${i}` })),
    s('ellipse', { cx: 80, cy: 45, rx: 46, ry: 13, fill: 'none', stroke: '#ff8a3d', 'stroke-width': 5, opacity: 0.45 }),
    s('g', { transform: 'translate(80 45) scale(1 .28)' }, g('sc-disk', ...Array.from({ length: 14 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 14;
      return dot((46 * Math.cos(a)).toFixed(1), (46 * Math.sin(a)).toFixed(1), i % 3 ? 3 : 5.5, { fill: i % 3 ? '#ffd0a8' : '#fff' });
    }))),
    dot(80, 41, 19, { fill: '#000', stroke: '#ffb27a', 'stroke-width': 2 }),
    line('M36 49 C48 60 112 60 124 49', { stroke: '#ffb27a', 'stroke-width': 4.5 }),
  ],

  // A whale eats page after page.
  baleen: () => [
    box(0, 0, 160, 90, 0, { fill: '#0b6f86' }),
    line('M-20 78 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0', { stroke: '#3c9db2', 'stroke-width': 3, class: 'sc-wave' }),
    ...[0, 1, 2].map((i) => g(`sc-page sc-page--${i}`, box(8, 38, 19, 25, 2, { fill: '#fff' }), line('M12 45 H23 M12 50 H23 M12 55 H19', { stroke: '#9fb9c0', 'stroke-width': 2 }))),
    g('sc-whale', s('g', { transform: 'translate(78 4) scale(1.62)' },
      s('path', { d: 'M6.5 27 C6.5 19.5 13 16.5 20 16.5 C28.5 16.5 32 22 35 24.6 C36.6 26 38.2 25.4 38.6 23.4 C36 22.6 34.4 20.4 34.8 17.6 C37.4 17.4 39.2 18.4 40 20 C40.8 18.4 42.4 17.4 44 17.6 C44.4 20.6 43 22.8 41.2 23.6 C41.6 31 35 36.5 24.5 36.5 C13 36.5 6.5 33 6.5 27 Z', fill: '#fff' }),
      line('M7.6 29.6 C13 31.4 19 31 24 28.6', { stroke: '#0b6f86', 'stroke-width': 1.8 }), dot(14.6, 25, 1.7, { fill: '#0b6f86' }),
      line('M18 13.4 V9.6 M18 10.4 C17.4 7.6 14.6 6.8 12.6 8.4 M18 10.4 C18.6 7.6 21.4 6.8 23.4 8.4', { stroke: '#9fe3ee', 'stroke-width': 2.2, class: 'sc-spout' }))),
  ],

  // A poster paints itself: sky, sun, hills.
  twinlight: () => [
    box(0, 0, 160, 90, 0, { fill: '#fde8ee' }),
    box(45, 9, 70, 72, 5, { fill: '#fff' }),
    s('svg', { x: 50, y: 14, width: 60, height: 62, viewBox: '0 0 60 62' },
      box(0, 0, 60, 62, 0, { fill: '#ffd0b0', class: 'sc-sky' }),
      dot(30, 30, 12, { fill: '#ff6a3d', class: 'sc-sun' }),
      s('path', { d: 'M-4 62 V46 C8 34 18 36 28 44 C40 52 50 42 64 40 V62 Z', fill: '#c2255c', class: 'sc-hill' }),
      s('path', { d: 'M-4 62 V54 C12 46 26 54 38 53 C50 52 56 48 64 50 V62 Z', fill: '#7a1740', class: 'sc-hill sc-hill--near' })),
  ],

  // The week fills itself, and the wind carries it.
  galewise: () => [
    box(0, 0, 160, 90, 0, { fill: '#bfe3ff' }),
    box(24, 10, 112, 70, 8, { fill: '#fff' }),
    ...Array.from({ length: 15 }, (_, i) => box(32 + (i % 5) * 20, 18 + Math.floor(i / 5) * 19, 16, 15, 4, { fill: i % 4 === 1 ? '#ff8a3d' : i % 3 ? '#5aa9ec' : '#12406b', class: `sc-day sc-day--${i}` })),
    line('M-6 40 H60 a9 9 0 1 0 -9 -11 M10 58 H112 a9 9 0 1 1 -9 11', { stroke: '#12406b', 'stroke-width': 3.4, class: 'sc-wind' }),
  ],
};

/** The scene of one AI. whole: show all of it, also where the place is wide. */
export const sceneOf = (id, whole = false) => s('svg', { viewBox: '0 0 160 90', preserveAspectRatio: `xMidYMid ${whole ? 'meet' : 'slice'}`, class: `sc sc--${id}`, 'aria-hidden': 'true', focusable: 'false' }, ...DRAW[id]());
