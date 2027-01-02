// Six short films, one for each made-up AI, in the boxes below the offer. Each does what its
// box says: answers, repairs code, explains, reads, paints, plans. They are drawings of ours,
// with no video file and no AI behind them. All movement is in css/clips.css, in one loop of
// nine seconds. Without it (reduced motion) every film is a still picture of its best moment.

import { s } from '../dom.js?v=18ffa5afac';

const g = (cls, ...children) => s('g', { class: cls }, ...children);
const box = (x, y, width, height, rx, attrs) => s('rect', { x, y, width, height, rx, ...attrs });
const dot = (cx, cy, r, attrs) => s('circle', { cx, cy, r, ...attrs });
const line = (d, attrs) => s('path', { d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...attrs });
const text = (x, y, size, fill, words, attrs) => s('text', { x, y, 'font-size': size, fill, ...attrs }, words);
const bubble = (words, size) => words.length * size * 0.5 + 24; // wide enough for the words

// Three questions, and no two of a kind.
const TALK = [
  ['Why is the sky blue?', ['Air scatters blue', 'light the most.']],
  ['What is 12 × 15?', ['180. Easy one.']],
  ['Tea or coffee?', ['Tea. It is a long', 'night.']],
];
// Column, row, words, colour. The film ends with the evening off.
const WEEK = [[0, 0, 'Maths', '#12406b'], [1, 0, 'Lab', '#12406b'], [0, 1, 'Physics', '#2f80c9'], [1, 1, 'Notes', '#2f80c9'], [0, 2, 'Sleep', '#6b5bd6'], [1, 2, 'Movie', '#ff6a3d']];

const DRAW = {
  askwell: () => [
    box(0, 0, 240, 160, 0, { fill: '#d9f2e1' }),
    ...TALK.map(([ask, answer], i) => {
      const w = bubble(ask, 16);
      return g(`cl-turn cl-turn--${i}`,
        g('cl-ask', box(228 - w, 16, w, 36, 14, { fill: '#14532d' }), text(240 - w, 39.5, 16, '#fff', ask)),
        g('cl-dots', box(12, 66, 62, 34, 14, { fill: '#fff' }), ...[30, 43, 56].map((x) => dot(x, 83, 4, { fill: '#7fb894' }))),
        g('cl-answer', box(12, 66, bubble(answer[0], 18), 20 + answer.length * 24, 14, { fill: '#fff' }), ...answer.map((words, n) => text(24, 90 + n * 24, 18, '#14532d', words, { 'font-weight': 600 }))));
    }),
  ],

  // The bug is real: "mark" does not exist, "marks" does. 8 + 9 is 17.
  nightpatch: () => [
    box(0, 0, 240, 160, 0, { fill: '#17153f' }), box(0, 0, 240, 24, 0, { fill: '#2b2686' }), ...['#ff8a8a', '#ffd76a', '#7bf0a6'].map((fill, i) => dot(15 + i * 14, 12, 4, { fill })),
    g('cl-code',
      text(14, 50, 15, '#ffd76a', 'def total(marks):', { class: 'cl-type cl-type--0' }),
      text(32, 73, 15, '#fff', 'return sum(mark)', { class: 'cl-type cl-type--1' }),
      line('M131 79 q3 -4 6 0 t6 0 t6 0 t6 0 t6 0 t6 0', { stroke: '#ff6b6b', 'stroke-width': 2.4, class: 'cl-wrong' }),
      g('cl-fixed', box(26, 58, 168, 22, 5, { fill: '#1f6b48' }), text(32, 73, 15, '#c9ffdd', 'return sum(marks)')),
      text(14, 96, 15, '#b9b5ff', 'total([8, 9])', { class: 'cl-type cl-type--2' })),
    g('cl-error', box(14, 112, 166, 34, 9, { fill: '#5a1f1a' }), text(26, 134, 15, '#ffb3a8', 'NameError: mark')),
    g('cl-good', box(14, 112, 84, 34, 9, { fill: '#7bf0a6' }), text(26, 135, 18, '#0f3d24', '17', { 'font-weight': 700 }), line('M66 129 L72 135 L84 122', { stroke: '#0f3d24', 'stroke-width': 4 })),
  ],

  // First as the book says it, then as a friend would.
  farside: () => [
    box(0, 0, 240, 160, 0, { fill: '#0d0d12' }),
    ...[[18, 22], [52, 12], [96, 30], [150, 14], [205, 26], [226, 60], [12, 66]].map(([x, y], i) => dot(x, y, 1.6, { fill: '#fff', class: `sc-star sc-star--${i}` })),
    g('cl-hard', text(120, 62, 15, '#8a8a94', 'Black holes', { 'text-anchor': 'middle' }), text(120, 98, 32, '#fff', 'r = 2GM / c²', { 'text-anchor': 'middle', 'font-weight': 600 }), text(212, 60, 30, '#ff8a3d', '?', { 'font-weight': 700 })),
    g('cl-easy',
      g('cl-sheet', ...[0, 1, 2].map((i) => line(`M8 ${52 + i * 13} H64 C96 ${52 + i * 13} 104 ${104 + i * 5} 120 ${104 + i * 5} C136 ${104 + i * 5} 144 ${52 + i * 13} 176 ${52 + i * 13} H232`, { stroke: ['#5b6bff', '#8f9aff', '#c3c9ff'][i], 'stroke-width': 2.4 }))),
      dot(120, 90, 17, { fill: '#000', stroke: '#ff8a3d', 'stroke-width': 3.4, class: 'cl-heavy' }),
      dot(30, 45, 6, { fill: '#fff', class: 'cl-light' }),
      text(120, 145, 16, '#fff', 'So heavy, light falls in.', { 'text-anchor': 'middle', 'font-weight': 600, class: 'cl-say' })),
  ],

  // Forty pages go in, three points come out.
  baleen: () => [
    box(0, 0, 240, 160, 0, { fill: '#0b6f86' }),
    line('M-40 148 q12 -8 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0 t24 0', { stroke: '#3c9db2', 'stroke-width': 4, class: 'cl-wave' }),
    g('cl-stack', ...[8, 4, 0].map((d) => box(16 + d, 40 - d, 52, 68, 4, { fill: d ? '#cfe3e8' : '#fff' })), text(24, 70, 22, '#0b6f86', '40', { 'font-weight': 700 }), text(24, 88, 14, '#0b6f86', 'pages')),
    ...[0, 1, 2, 3].map((i) => g(`cl-page cl-page--${i}`, box(24, 52, 36, 46, 3, { fill: '#fff' }), line('M31 64 H53 M31 73 H53 M31 82 H46', { stroke: '#9fb9c0', 'stroke-width': 3 }))),
    g('cl-whale', s('g', { transform: 'translate(112 14) scale(2.7)' },
      s('path', { d: 'M6.5 27 C6.5 19.5 13 16.5 20 16.5 C28.5 16.5 32 22 35 24.6 C36.6 26 38.2 25.4 38.6 23.4 C36 22.6 34.4 20.4 34.8 17.6 C37.4 17.4 39.2 18.4 40 20 C40.8 18.4 42.4 17.4 44 17.6 C44.4 20.6 43 22.8 41.2 23.6 C41.6 31 35 36.5 24.5 36.5 C13 36.5 6.5 33 6.5 27 Z', fill: '#fff' }),
      line('M7.6 29.6 C13 31.4 19 31 24 28.6', { stroke: '#0b6f86', 'stroke-width': 1.6 }), dot(14.6, 25, 1.6, { fill: '#0b6f86' }),
      line('M18 13.4 V9.6 M18 10.4 C17.4 7.6 14.6 6.8 12.6 8.4 M18 10.4 C18.6 7.6 21.4 6.8 23.4 8.4', { stroke: '#9fe3ee', 'stroke-width': 1.9, class: 'sc-spout' }))),
    g('cl-short', box(10, 30, 106, 96, 10, { fill: '#fff' }), text(20, 52, 16, '#0b6f86', 'In short', { 'font-weight': 700 }),
      ...[0, 1, 2].map((i) => g(`cl-point cl-point--${i}`, dot(26, 69 + i * 20, 7, { fill: '#0b6f86' }), line(`M23 ${69 + i * 20} l2.4 2.6 l4.4 -5`, { stroke: '#fff', 'stroke-width': 2 }), box(39, 65 + i * 20, [66, 52, 60][i], 8, 4, { fill: '#9fcdd8' })))),
  ],

  // From words to a picture, and from the picture to a film.
  twinlight: () => [
    box(0, 0, 240, 160, 0, { fill: '#fde8ee' }),
    s('svg', { x: 40, y: 10, width: 160, height: 102, viewBox: '0 0 160 102' },
      box(0, 0, 160, 102, 0, { fill: '#e9cfd8' }),
      g('cl-night', box(0, 0, 160, 102, 0, { fill: '#1d1a4d' }), g('cl-sky', ...[[20, 20], [44, 44], [70, 14], [98, 36], [132, 18], [150, 50], [180, 26], [204, 44], [230, 14]].map(([x, y]) => dot(x, y, 1.7, { fill: '#fff' })))),
      g('cl-moon', dot(80, 152, 84, { fill: '#ffd98a' }), ...[[46, 84, 6], [112, 88, 8], [84, 95, 4]].map(([x, y, r]) => dot(x, y, r, { fill: '#eebf62' }))),
      g('cl-cat', line('M93 62 C106 62 108 48 101 42', { stroke: '#ff6a3d', 'stroke-width': 5 }), s('ellipse', { cx: 81, cy: 61, rx: 14, ry: 10, fill: '#ff6a3d' }), s('path', { d: 'M58 50 L57 36 L65 41 H71 L79 36 L78 50 C78 58 58 58 58 50 Z', fill: '#ff6a3d' }), dot(64, 48, 1.8, { fill: '#141416' }), dot(72, 48, 1.8, { fill: '#141416' }))),
    box(40, 10, 160, 102, 6, { fill: 'none', stroke: '#fff', 'stroke-width': 5 }),
    g('cl-play', dot(120, 61, 18, { fill: '#fff' }), s('path', { d: 'M114 51 L130 61 L114 71 Z', fill: '#a3204f' })),
    box(40, 117, 160, 5, 2.5, { fill: '#f3bccd' }), box(40, 117, 160, 5, 2.5, { fill: '#a3204f', class: 'cl-bar' }),
    box(40, 128, 160, 26, 13, { fill: '#fff' }), text(54, 146, 15, '#7a1740', 'a cat on the moon', { class: 'cl-prompt' }),
  ],

  // The wind brings order.
  galewise: () => [
    box(0, 0, 240, 160, 0, { fill: '#bfe3ff' }),
    line('M-6 60 H44 a11 11 0 1 0 -11 -13 M4 84 H62 M-6 106 H40 a11 11 0 1 1 -11 13', { stroke: '#fff', 'stroke-width': 5, class: 'cl-wind' }),
    box(70, 10, 162, 140, 12, { fill: '#fff' }), text(82, 32, 15, '#12406b', 'Mon', { 'font-weight': 700 }), text(156, 32, 15, '#12406b', 'Tue', { 'font-weight': 700 }),
    ...WEEK.map(([col, row, words, fill], i) => [box(80 + col * 74, 42 + row * 34, 68, 28, 8, { fill: '#eef3f8' }), g(`cl-task cl-task--${i}`, box(80 + col * 74, 42 + row * 34, 68, 28, 8, { fill }), text(114 + col * 74, 61 + row * 34, 15, '#fff', words, { 'text-anchor': 'middle', 'font-weight': 600 }))]).flat(),
  ],
};

export const clipOf = (id) => s('svg', { viewBox: '0 0 240 160', preserveAspectRatio: 'xMidYMid slice', class: `clip clip--${id}`, 'aria-hidden': 'true', focusable: 'false' }, ...DRAW[id]());
