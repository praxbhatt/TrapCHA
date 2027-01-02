// Level 1, for the eye only: a small figure that shows where to tick, and the way from
// here to the AI. The figure looks after the mouse, jumps onto the box and presses it
// down. When the player has scrolled away, it calls from the lower edge of the screen.
// It never ticks anything itself, and no step or trick depends on it.

import { h, icon, reducedMotion, s } from '../dom.js?v=4f5816a65a';
import { AIS, signOf } from './ais.js?v=4f5816a65a';

// The same order as the levels. The last stop is what the player came for.
const WAY = [['face', 'Human'], ['key', 'Key'], ['chat', 'Confirm'], ['card', 'Student']];
const LOOK = 2.6; // how far the eyes move, in the units of the drawing

export function createPip() {
  const pupils = s('g', { class: 'pip__look' }, [15.5, 30.5].map((cx) => s('circle', { cx, cy: 26, r: 3.1, fill: '#141416' })));
  const el = s('svg', { viewBox: '0 0 46 54', width: 46, height: 54, class: 'pip' },
    s('g', { class: 'pip__legs' }, s('path', { d: 'M16 44 V52' }), s('path', { d: 'M30 44 V52' })),
    s('g', { class: 'pip__arms' }, s('path', { d: 'M6 32 L1.5 38' }), s('path', { d: 'M40 32 L44.5 38' })),
    s('path', { class: 'pip__stalk', d: 'M23 11 C23 7 25 6 27 5' }), s('circle', { class: 'pip__bud', cx: 28, cy: 5, r: 4.2 }),
    s('rect', { class: 'pip__skin', x: 4, y: 10, width: 38, height: 37, rx: 17 }),
    s('g', { class: 'pip__eyes' }, [15.5, 30.5].map((cx) => s('ellipse', { cx, cy: 26, rx: 6.6, ry: 7.4, fill: '#fff' })), pupils),
    s('path', { class: 'pip__mouth', d: 'M19 37.5 Q23 41 27 37.5' }));
  return {
    el,
    lookAt(x, y) {
      const box = el.getBoundingClientRect();
      const dx = x - box.left - box.width / 2;
      const dy = y - box.top - box.height / 2;
      const far = Math.hypot(dx, dy) || 1;
      pupils.style.transform = `translate(${((dx / far) * LOOK).toFixed(2)}px, ${((dy / far) * LOOK).toFixed(2)}px)`;
    },
  };
}

/** At the Run box, which opens in the far corner of a big screen: the figure sits on top and says what is next. */
export function createPointer() {
  const say = h('span', { class: 'pointer__say' }, '');
  return { el: h('span', { class: 'pointer', 'aria-hidden': 'true' }, say, createPip().el), say };
}

/** card, box: the human check and its tick box. onCall: bring the card back into view. */
export function createGuide({ card, box, onCall }) {
  const pip = createPip();
  const caller = createPip();
  const lane = h('span', { class: 'lane', 'aria-hidden': 'true' },
    h('span', { class: 'lane__say' }, 'Tick it!'),
    h('span', { class: 'lane__run' }, h('span', { class: 'lane__leap' }, pip.el)));
  box.append(lane);

  const way = h('div', { class: 'trail' },
    h('p', { class: 'trail__say' }, h('b', {}, 'Step 1 of 5.'), ' Your AI opens at the last one.'),
    h('ol', {}, WAY.map(([sign, name], i) => h('li', { class: i === 0 ? 'is-now' : null }, h('i', {}, icon(sign, 18)), name)),
      h('li', { class: 'trail__end' }, h('i', {}, AIS.map((ai) => signOf(ai, 36)), h('em', {}, icon('lock', 14))), 'Your AI')));

  const call = h('button', { type: 'button', class: 'call', hidden: true, onclick: onCall }, caller.el, h('span', {}, 'Step 1 is still open'), icon('send', 18));

  let over = false; // the level has moved on, so nobody calls any more
  const seen = new IntersectionObserver(([x]) => { call.hidden = over || x.isIntersecting; }, { threshold: 0.15 });
  seen.observe(card);

  const look = (e) => {
    if (!box.isConnected) removeEventListener('pointermove', look);
    else (call.hidden ? pip : caller).lookAt(e.clientX, e.clientY);
  };
  if (!reducedMotion()) addEventListener('pointermove', look, { passive: true });

  return {
    way,
    call,
    /** waiting: nobody has ticked yet. checking: the tick has just been made. */
    update({ waiting, checking, ended }) {
      card.classList.toggle('is-guided', waiting);
      card.classList.toggle('is-cheered', checking);
      lane.hidden = !waiting && !checking;
      way.hidden = !waiting && !checking;
      over = ended;
      if (ended) call.hidden = true;
    },
  };
}
