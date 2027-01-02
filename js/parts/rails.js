// The ornament in the empty sides of a wide page, and behind a narrow one: fine gold lines
// that weave through each other, as on a certificate or a banknote. Two layers of waves
// slide past each other, and the pattern between them never stands still.

import { h, s } from '../dom.js?v=face2b09ea';

const PERIOD = 480; // after this many pixels the pattern repeats, so the loop has no seam
const HEIGHT = 2880;
const WIDTH = 220;
const LINES = 15;

/** One layer: many waves with the same rhythm, each a little further along. */
function weave(name, phase, swing) {
  const wave = (n) => {
    const shift = (n / LINES) * Math.PI;
    const x = (y) => {
      const a = (y / PERIOD) * 2 * Math.PI;
      return WIDTH / 2 + swing * Math.sin(a + shift + phase) * (0.62 + 0.38 * Math.cos(2 * a + shift)) + 9 * Math.sin(3 * a - shift);
    };
    let d = '';
    for (let y = 0; y <= HEIGHT; y += 12) d += `${y ? 'L' : 'M'}${x(y).toFixed(1)} ${y}`;
    return s('path', { d });
  };
  return s('svg', { class: `weave weave--${name}`, width: WIDTH, height: HEIGHT, viewBox: `0 0 ${WIDTH} ${HEIGHT}`, focusable: 'false' }, ...Array.from({ length: LINES }, (_, n) => wave(n)));
}

const rail = (side) => {
  const up = weave('up', 0, 92);
  // The first layer once more, in light gold, seen only through a window that runs down the
  // side: so the lines themselves seem to shine. The window moves down and its content
  // moves up by the same amount, so that the lines stay where they are.
  return h('div', { class: `rail rail--${side}` }, up, weave('down', Math.PI / 2, 74),
    h('div', { class: 'rail__light' }, h('div', {}, up.cloneNode(true))));
};

export const rails = () => h('div', { class: 'rails', 'aria-hidden': 'true' }, rail('left'), rail('right'));
