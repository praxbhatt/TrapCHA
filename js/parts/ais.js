// The six AIs of the offer. All of them are made up, and so are their signs: img/ai-*.svg.
// No sign copies the one of a real AI. Each is a drawing of ours of a thing: a knot, a
// prompt by night, a planet, a whale, two flames, the wind.

import { h } from '../dom.js?v=da75a6ef54';

export const AIS = Object.freeze([
  { id: 'askwell', name: 'Askwell' },
  { id: 'nightpatch', name: 'Nightpatch' },
  { id: 'farside', name: 'Farside' },
  { id: 'baleen', name: 'Baleen' },
  { id: 'twinlight', name: 'Twinlight' },
  { id: 'galewise', name: 'Galewise' },
].map(Object.freeze));

export const signOf = (ai, size) => h('img', { class: 'sign', src: `img/ai-${ai.id}.svg`, alt: '', width: size, height: size });

/** All six in a row. */
export const signRow = (size) => h('ul', { class: 'signs', 'aria-label': 'Six AIs in one pass' },
  AIS.map((ai) => h('li', {}, signOf(ai, size), h('span', {}, ai.name))));
